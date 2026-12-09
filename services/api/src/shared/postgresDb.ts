import pg from 'pg';
import mysql from 'mysql2/promise';
import { computePlotVegetationZones } from '@enviwrap/shared-types';
import { db } from './mockDb.js';

const { Pool } = pg;

export type DbDialect = 'MYSQL' | 'POSTGRES';

export interface PostgresTableStat {
  table: string;
  rows: number;
}

export interface PostgresStatus {
  isConnected: boolean;
  dialect: DbDialect;
  engine: string;
  host: string;
  port: number;
  database: string;
  user: string;
  latencyMs: number;
  tablesCount: number;
  totalRecords: number;
  postgisInstalled: boolean;
  version?: string;
  error?: string;
  fallbackActive: boolean;
  lastSyncedAt?: string;
  tableStats?: PostgresTableStat[];
}

const ENTERPRISE_TABLES = [
  'organisations',
  'users',
  'programmes',
  'farmers',
  'farms',
  'plots',
  'plot_boundaries',
  'activities',
  'satellite_observations',
  'soc_samples',
  'calculation_runs',
  'biogas_digesters',
  'biomass_batches',
  'evidence_files',
  'land_test_reports',
  'qaqc_flags',
  'verifications',
  'audit_events'
];

function resolveInitialDatabaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.MYSQL_URL) return process.env.MYSQL_URL;

  const mHost = process.env.MYSQL_HOST || process.env.DB_HOST;
  const mUser = process.env.MYSQL_USER || process.env.DB_USER;
  const mPass = process.env.MYSQL_PASSWORD ?? process.env.DB_PASSWORD ?? '';
  const mDb = process.env.MYSQL_DATABASE || process.env.DB_NAME || 'enviwrap_db';
  const mPort = process.env.MYSQL_PORT || process.env.DB_PORT || '3306';

  if (mHost || mUser) {
    return `mysql://${encodeURIComponent(mUser || 'root')}:${encodeURIComponent(mPass)}@${mHost || '127.0.0.1'}:${mPort}/${mDb}`;
  }

  return 'mysql://root:@127.0.0.1:3306/enviwrap_db';
}

function detectDialect(url: string): DbDialect {
  return url.trim().toLowerCase().startsWith('postgres') ? 'POSTGRES' : 'MYSQL';
}

let activeDatabaseUrl = resolveInitialDatabaseUrl();
let activeDialect: DbDialect = detectDialect(activeDatabaseUrl);

let pgPool: pg.Pool | null = null;
let mysqlPool: mysql.Pool | null = null;
let isConnected = false;
let lastError: string | null = null;
let lastSyncedAt: string | undefined;
let syncTimer: NodeJS.Timeout | null = null;

function parseConnectionMeta(connStr: string) {
  try {
    const u = new URL(connStr);
    return {
      host: u.hostname || '127.0.0.1',
      port: Number(u.port) || (detectDialect(connStr) === 'MYSQL' ? 3306 : 5432),
      database: u.pathname.replace('/', '') || 'enviwrap_db',
      user: decodeURIComponent(u.username || (detectDialect(connStr) === 'MYSQL' ? 'root' : 'postgres')),
      password: decodeURIComponent(u.password || ''),
      ssl: u.searchParams.get('sslmode') === 'require' || u.searchParams.get('ssl') === 'true'
    };
  } catch {
    return {
      host: '127.0.0.1',
      port: 3306,
      database: 'enviwrap_db',
      user: 'root',
      password: '',
      ssl: false
    };
  }
}

export function getPostgresPool(): pg.Pool {
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: activeDatabaseUrl,
      connectionTimeoutMillis: 3000,
      max: 10
    });
    pgPool.on('error', err => {
      console.warn('PostgreSQL Pool background event:', err.message);
      isConnected = false;
      lastError = err.message;
    });
  }
  return pgPool;
}

export function getMysqlPool(): mysql.Pool {
  if (!mysqlPool) {
    const meta = parseConnectionMeta(activeDatabaseUrl);
    mysqlPool = mysql.createPool({
      host: meta.host,
      port: meta.port,
      user: meta.user,
      password: meta.password,
      database: meta.database,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 4000,
      ssl: meta.ssl ? { rejectUnauthorized: false } : undefined
    });
  }
  return mysqlPool;
}

async function ensureDatabaseExistsIfMissing(connStr: string): Promise<void> {
  const dialect = detectDialect(connStr);
  const meta = parseConnectionMeta(connStr);
  if (!meta.database) return;

  if (dialect === 'MYSQL') {
    let conn: mysql.Connection | null = null;
    try {
      conn = await mysql.createConnection({
        host: meta.host,
        port: meta.port,
        user: meta.user,
        password: meta.password,
        connectTimeout: 3500,
        ssl: meta.ssl ? { rejectUnauthorized: false } : undefined
      });
      const safeDb = meta.database.replace(/[^a-zA-Z0-9_]/g, '');
      await conn.query(`CREATE DATABASE IF NOT EXISTS \`${safeDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    } catch {
      // Hostinger managed MySQL pre-provisions DB & denies CREATE DATABASE (safe to ignore)
    } finally {
      if (conn) await conn.end().catch(() => {});
    }
    return;
  }

  if (meta.database === 'postgres') return;
  try {
    const adminUrl = new URL(connStr);
    adminUrl.pathname = '/postgres';
    const adminClient = new pg.Client({
      connectionString: adminUrl.toString(),
      connectionTimeoutMillis: 3000
    });
    try {
      await adminClient.connect();
      const check = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1;', [meta.database]);
      if (check.rows.length === 0) {
        const safeIdent = meta.database.replace(/[^a-zA-Z0-9_]/g, '');
        await adminClient.query(`CREATE DATABASE "${safeIdent}";`);
      }
    } finally {
      await adminClient.end().catch(() => {});
    }
  } catch {}
}

export async function getPostgresTableStats(): Promise<PostgresTableStat[]> {
  const stats: PostgresTableStat[] = [];
  if (activeDialect === 'MYSQL') {
    try {
      const m = getMysqlPool();
      for (const tbl of ENTERPRISE_TABLES) {
        try {
          const [rows]: any = await m.query(`SELECT COUNT(*) AS cnt FROM \`${tbl}\`;`);
          stats.push({ table: tbl, rows: Number(rows?.[0]?.cnt) || 0 });
        } catch {
          stats.push({ table: tbl, rows: 0 });
        }
      }
      return stats;
    } catch {
      return [];
    }
  }

  try {
    const p = getPostgresPool();
    for (const tbl of ENTERPRISE_TABLES) {
      try {
        const res = await p.query(`SELECT COUNT(*)::int AS cnt FROM ${tbl};`);
        stats.push({ table: tbl, rows: res.rows[0]?.cnt || 0 });
      } catch {
        stats.push({ table: tbl, rows: 0 });
      }
    }
    return stats;
  } catch {
    return [];
  }
}

export async function checkPostgresStatus(): Promise<PostgresStatus> {
  const meta = parseConnectionMeta(activeDatabaseUrl);
  const start = Date.now();

  if (activeDialect === 'MYSQL') {
    try {
      const m = getMysqlPool();
      const [verRows]: any = await m.query('SELECT VERSION() AS ver;');
      const [tblRows]: any = await m.query(
        'SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ?;',
        [meta.database]
      );

      isConnected = true;
      lastError = null;

      const tableStats = await getPostgresTableStats();
      const dbRowSum = tableStats.reduce((sum, s) => sum + s.rows, 0);

      return {
        isConnected: true,
        dialect: 'MYSQL',
        engine: 'Hostinger MySQL 8 / MariaDB Enterprise RDBMS (18-Table Live Sync)',
        host: meta.host,
        port: meta.port,
        database: meta.database,
        user: meta.user,
        latencyMs: Date.now() - start,
        tablesCount: Number(tblRows?.[0]?.cnt) || ENTERPRISE_TABLES.length,
        totalRecords:
          dbRowSum > 0
            ? dbRowSum
            : db.plots.length +
              db.farmers.length +
              db.activities.length +
              db.socSamples.length +
              db.biogasDigesters.length +
              db.biomassBatches.length,
        postgisInstalled: false,
        version: `MySQL ${verRows?.[0]?.ver || '8.0'}`,
        fallbackActive: false,
        lastSyncedAt,
        tableStats
      };
    } catch (err: any) {
      isConnected = false;
      lastError = err.message;
      return {
        isConnected: false,
        dialect: 'MYSQL',
        engine: 'Hostinger MySQL / MariaDB RDBMS (Standby / ACID JSON Dual-Mode)',
        host: meta.host,
        port: meta.port,
        database: meta.database,
        user: meta.user,
        latencyMs: Date.now() - start,
        tablesCount: ENTERPRISE_TABLES.length,
        totalRecords:
          db.organisations.length +
          db.users.length +
          db.programmes.length +
          db.farmers.length +
          db.plots.length +
          db.activities.length +
          db.socSamples.length +
          db.biogasDigesters.length +
          db.biomassBatches.length +
          db.evidenceFiles.length,
        postgisInstalled: false,
        error: err.message,
        fallbackActive: true,
        lastSyncedAt
      };
    }
  }

  try {
    const p = getPostgresPool();
    const client = await p.connect();
    const verRes = await client.query('SELECT version();');

    let postgis = false;
    try {
      const gisRes = await client.query("SELECT extname FROM pg_extension WHERE extname = 'postgis';");
      postgis = gisRes.rows.length > 0;
    } catch {
      postgis = false;
    }

    const tablesRes = await client.query(
      "SELECT count(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public';"
    );
    client.release();

    isConnected = true;
    lastError = null;

    const tableStats = await getPostgresTableStats();
    const dbRowSum = tableStats.reduce((sum, s) => sum + s.rows, 0);

    return {
      isConnected: true,
      dialect: 'POSTGRES',
      engine: 'PostgreSQL Enterprise Spatial RDBMS (18-Table Live Sync)',
      host: meta.host,
      port: meta.port,
      database: meta.database,
      user: meta.user,
      latencyMs: Date.now() - start,
      tablesCount: Number(tablesRes.rows[0]?.cnt) || ENTERPRISE_TABLES.length,
      totalRecords:
        dbRowSum > 0
          ? dbRowSum
          : db.plots.length +
            db.farmers.length +
            db.activities.length +
            db.socSamples.length +
            db.biogasDigesters.length +
            db.biomassBatches.length,
      postgisInstalled: postgis,
      version: verRes.rows[0].version.split(' on ')[0],
      fallbackActive: false,
      lastSyncedAt,
      tableStats
    };
  } catch (err: any) {
    isConnected = false;
    lastError = err.message;

    return {
      isConnected: false,
      dialect: 'POSTGRES',
      engine: 'PostgreSQL RDBMS (Standby / ACID JSON Dual-Mode)',
      host: meta.host,
      port: meta.port,
      database: meta.database,
      user: meta.user,
      latencyMs: Date.now() - start,
      tablesCount: ENTERPRISE_TABLES.length,
      totalRecords:
        db.organisations.length +
        db.users.length +
        db.programmes.length +
        db.farmers.length +
        db.plots.length +
        db.activities.length +
        db.socSamples.length +
        db.biogasDigesters.length +
        db.biomassBatches.length +
        db.evidenceFiles.length,
      postgisInstalled: false,
      error: err.message,
      fallbackActive: true,
      lastSyncedAt
    };
  }
}

export async function configurePostgresConnection(newConnectionString: string): Promise<PostgresStatus> {
  if (pgPool) {
    await pgPool.end().catch(() => {});
    pgPool = null;
  }
  if (mysqlPool) {
    await mysqlPool.end().catch(() => {});
    mysqlPool = null;
  }

  activeDatabaseUrl = newConnectionString;
  activeDialect = detectDialect(activeDatabaseUrl);
  await ensureDatabaseExistsIfMissing(activeDatabaseUrl);

  const status = await checkPostgresStatus();
  if (status.isConnected) {
    await initializePostgresDdl();
    await syncEnterpriseStoreToPostgres();
    return await checkPostgresStatus();
  }
  return status;
}

const MYSQL_DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS organisations (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    address TEXT,
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64),
    email VARCHAR(255) NOT NULL UNIQUE,
    first_name VARCHAR(128) NOT NULL,
    last_name VARCHAR(128) NOT NULL,
    phone VARCHAR(32),
    role VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS programmes (
    id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64),
    name VARCHAR(255) NOT NULL,
    vertical VARCHAR(64) NOT NULL,
    start_date VARCHAR(64),
    end_date VARCHAR(64),
    target_metric VARCHAR(128),
    target_value DECIMAL(14, 2) DEFAULT 0,
    current_value DECIMAL(14, 2) DEFAULT 0,
    enrolled_farmers_count INT DEFAULT 0,
    enrolled_area_ha DECIMAL(12, 2) DEFAULT 0,
    status VARCHAR(32) DEFAULT 'ACTIVE',
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS farmers (
    id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64),
    farmer_code VARCHAR(64) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(32),
    village VARCHAR(128),
    district VARCHAR(128),
    state VARCHAR(128) DEFAULT 'Tamil Nadu',
    consent_recorded TINYINT(1) DEFAULT 1,
    active_programmes JSON,
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS farms (
    id VARCHAR(64) PRIMARY KEY,
    farmer_id VARCHAR(64),
    name VARCHAR(255) NOT NULL,
    total_area_ha DECIMAL(12, 4) DEFAULT 0,
    plots_count INT DEFAULT 0,
    cluster_id VARCHAR(64),
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS plots (
    id VARCHAR(64) PRIMARY KEY,
    farm_id VARCHAR(64),
    farmer_id VARCHAR(64),
    farmer_name VARCHAR(255),
    plot_code VARCHAR(64) NOT NULL UNIQUE,
    area_ha DECIMAL(10, 4) NOT NULL,
    excluded_area_ha DECIMAL(10, 4) DEFAULT 0,
    excluded_area_type VARCHAR(128),
    net_eligible_area_ha DECIMAL(10, 4),
    overlap_detected TINYINT(1) DEFAULT 0,
    gps_accuracy_metres DECIMAL(8, 2),
    crop_season VARCHAR(64),
    current_crop VARCHAR(128),
    status VARCHAR(32) DEFAULT 'ACTIVE',
    assigned_officer_id VARCHAR(64),
    boundary_geojson JSON NOT NULL,
    cadastral_json JSON,
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS plot_boundaries (
    id VARCHAR(64) PRIMARY KEY,
    plot_id VARCHAR(64),
    version INT DEFAULT 1,
    is_active TINYINT(1) DEFAULT 1,
    area_ha DECIMAL(10, 4) NOT NULL,
    coordinates_geojson JSON NOT NULL,
    source VARCHAR(64) DEFAULT 'GPS_WALK',
    captured_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS activities (
    id VARCHAR(64) PRIMARY KEY,
    plot_id VARCHAR(64),
    crop_season_id VARCHAR(64),
    activity_type VARCHAR(64) NOT NULL,
    activity_date VARCHAR(64) NOT NULL,
    quantity DECIMAL(12, 2) DEFAULT 0,
    unit VARCHAR(32),
    details JSON,
    review_status VARCHAR(32) DEFAULT 'PENDING',
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS satellite_observations (
    id VARCHAR(64) PRIMARY KEY,
    plot_id VARCHAR(64),
    acquisition_date VARCHAR(64),
    provider VARCHAR(64) DEFAULT 'SENTINEL_2',
    cloud_coverage_pct DECIMAL(6, 2) DEFAULT 0,
    mean_ndvi DECIMAL(6, 3),
    mean_ndmi DECIMAL(6, 3),
    valid_pixel_ratio DECIMAL(6, 3),
    vegetation_zones JSON,
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS soc_samples (
    id VARCHAR(64) PRIMARY KEY,
    plot_id VARCHAR(64),
    sample_code VARCHAR(64) NOT NULL UNIQUE,
    collector_name VARCHAR(128),
    latitude DECIMAL(10, 6),
    longitude DECIMAL(10, 6),
    depth_start_cm DECIMAL(6, 2) DEFAULT 0,
    depth_end_cm DECIMAL(6, 2) DEFAULT 30,
    soc_percentage DECIMAL(6, 3),
    bulk_density_gcm3 DECIMAL(6, 3),
    lab_name VARCHAR(128),
    status VARCHAR(32) DEFAULT 'COLLECTED',
    collected_at VARCHAR(64),
    verified_at VARCHAR(64),
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS calculation_runs (
    id VARCHAR(64) PRIMARY KEY,
    programme_id VARCHAR(64),
    reporting_period VARCHAR(64),
    methodology_version VARCHAR(64),
    factor_source VARCHAR(64),
    baseline_total_tco2e DECIMAL(14, 4),
    project_total_tco2e DECIMAL(14, 4),
    net_reduction_tco2e DECIMAL(14, 4),
    status VARCHAR(32) DEFAULT 'CALCULATED',
    executed_by VARCHAR(128),
    executed_at VARCHAR(64)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS biogas_digesters (
    id VARCHAR(64) PRIMARY KEY,
    facility_name VARCHAR(255) NOT NULL,
    model_type VARCHAR(64),
    capacity_m3 DECIMAL(10, 2),
    commissioning_date VARCHAR(64),
    daily_gas_production_avg_m3 DECIMAL(10, 2) DEFAULT 0,
    current_methane_pct DECIMAL(6, 2) DEFAULT 60,
    status VARCHAR(32) DEFAULT 'OPERATIONAL',
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS biomass_batches (
    id VARCHAR(64) PRIMARY KEY,
    batch_number VARCHAR(64) NOT NULL UNIQUE,
    supplier_name VARCHAR(255),
    feedstock_type VARCHAR(64),
    gross_weight_kg DECIMAL(12, 2),
    tare_weight_kg DECIMAL(12, 2),
    net_weight_kg DECIMAL(12, 2),
    moisture_pct DECIMAL(6, 2),
    ash_pct DECIMAL(6, 2),
    avoided_burning_tco2e DECIMAL(12, 4),
    collection_date VARCHAR(64),
    status VARCHAR(32) DEFAULT 'COLLECTED',
    buyer_name VARCHAR(255)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS evidence_files (
    id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64),
    uploader_id VARCHAR(64),
    plot_id VARCHAR(64),
    plot_code VARCHAR(64),
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_hash VARCHAR(128) NOT NULL,
    mime_type VARCHAR(64) NOT NULL,
    latitude DECIMAL(10, 6),
    longitude DECIMAL(10, 6),
    geofence_status VARCHAR(64),
    geofence_distance_meters DECIMAL(10, 2),
    ai_practice_detected VARCHAR(255),
    ai_confidence_pct DECIMAL(5, 2),
    captured_at VARCHAR(64),
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS land_test_reports (
    id VARCHAR(64) PRIMARY KEY,
    plot_id VARCHAR(64),
    farmer_id VARCHAR(64),
    report_date VARCHAR(64),
    payload JSON NOT NULL,
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS qaqc_flags (
    id VARCHAR(64) PRIMARY KEY,
    plot_id VARCHAR(64),
    rule_number INT NOT NULL,
    severity VARCHAR(24) NOT NULL,
    field_name VARCHAR(64),
    message TEXT NOT NULL,
    resolved TINYINT(1) DEFAULT 0,
    created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS verifications (
    id VARCHAR(64) PRIMARY KEY,
    programme_id VARCHAR(64),
    verifier_name VARCHAR(128),
    reporting_period VARCHAR(64),
    vcu_credits_issued DECIMAL(14, 2) DEFAULT 0,
    status VARCHAR(32) DEFAULT 'PENDING',
    verified_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS audit_events (
    id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64),
    user_id VARCHAR(64),
    user_email VARCHAR(255),
    user_role VARCHAR(64),
    action VARCHAR(64) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    details JSON,
    timestamp VARCHAR(64)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

function toMysqlDatetime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const valid = isNaN(d.getTime()) ? new Date() : d;
  return valid.toISOString().slice(0, 23).replace('T', ' ');
}

export async function initializePostgresDdl(): Promise<boolean> {
  try {
    await ensureDatabaseExistsIfMissing(activeDatabaseUrl);

    if (activeDialect === 'MYSQL') {
      const m = getMysqlPool();
      for (const stmt of MYSQL_DDL_STATEMENTS) {
        await m.query(stmt);
      }
      isConnected = true;
      return true;
    }

    const p = getPostgresPool();
    const client = await p.connect();
    await client.query(`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

      CREATE TABLE IF NOT EXISTS organisations (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(64) NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
        address TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        org_id VARCHAR(64),
        email VARCHAR(255) UNIQUE NOT NULL,
        first_name VARCHAR(128) NOT NULL,
        last_name VARCHAR(128) NOT NULL,
        phone VARCHAR(32),
        role VARCHAR(64) NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS programmes (
        id VARCHAR(64) PRIMARY KEY,
        org_id VARCHAR(64),
        name VARCHAR(255) NOT NULL,
        vertical VARCHAR(64) NOT NULL,
        start_date VARCHAR(64),
        end_date VARCHAR(64),
        target_metric VARCHAR(128),
        target_value NUMERIC(14, 2) DEFAULT 0,
        current_value NUMERIC(14, 2) DEFAULT 0,
        enrolled_farmers_count INTEGER DEFAULT 0,
        enrolled_area_ha NUMERIC(12, 2) DEFAULT 0,
        status VARCHAR(32) DEFAULT 'ACTIVE',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS farmers (
        id VARCHAR(64) PRIMARY KEY,
        org_id VARCHAR(64),
        farmer_code VARCHAR(64) UNIQUE NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        phone VARCHAR(32),
        village VARCHAR(128),
        district VARCHAR(128),
        state VARCHAR(128) DEFAULT 'Tamil Nadu',
        consent_recorded BOOLEAN DEFAULT TRUE,
        active_programmes JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS farms (
        id VARCHAR(64) PRIMARY KEY,
        farmer_id VARCHAR(64),
        name VARCHAR(255) NOT NULL,
        total_area_ha NUMERIC(12, 4) DEFAULT 0,
        plots_count INTEGER DEFAULT 0,
        cluster_id VARCHAR(64),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS plots (
        id VARCHAR(64) PRIMARY KEY,
        farm_id VARCHAR(64),
        farmer_id VARCHAR(64),
        farmer_name VARCHAR(255),
        plot_code VARCHAR(64) UNIQUE NOT NULL,
        area_ha NUMERIC(10, 4) NOT NULL,
        excluded_area_ha NUMERIC(10, 4) DEFAULT 0,
        excluded_area_type VARCHAR(128),
        net_eligible_area_ha NUMERIC(10, 4),
        overlap_detected BOOLEAN DEFAULT FALSE,
        gps_accuracy_metres NUMERIC(8, 2),
        crop_season VARCHAR(64),
        current_crop VARCHAR(128),
        status VARCHAR(32) DEFAULT 'ACTIVE',
        assigned_officer_id VARCHAR(64),
        boundary_geojson JSONB NOT NULL,
        cadastral_json JSONB,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS plot_boundaries (
        id VARCHAR(64) PRIMARY KEY,
        plot_id VARCHAR(64),
        version INTEGER DEFAULT 1,
        is_active BOOLEAN DEFAULT TRUE,
        area_ha NUMERIC(10, 4) NOT NULL,
        coordinates_geojson JSONB NOT NULL,
        source VARCHAR(64) DEFAULT 'GPS_WALK',
        captured_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS activities (
        id VARCHAR(64) PRIMARY KEY,
        plot_id VARCHAR(64),
        crop_season_id VARCHAR(64),
        activity_type VARCHAR(64) NOT NULL,
        activity_date VARCHAR(64) NOT NULL,
        quantity NUMERIC(12, 2) DEFAULT 0,
        unit VARCHAR(32),
        details JSONB DEFAULT '{}'::jsonb,
        review_status VARCHAR(32) DEFAULT 'PENDING',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS satellite_observations (
        id VARCHAR(64) PRIMARY KEY,
        plot_id VARCHAR(64),
        acquisition_date VARCHAR(64),
        provider VARCHAR(64) DEFAULT 'SENTINEL_2',
        cloud_coverage_pct NUMERIC(6, 2) DEFAULT 0,
        mean_ndvi NUMERIC(6, 3),
        mean_ndmi NUMERIC(6, 3),
        valid_pixel_ratio NUMERIC(6, 3),
        vegetation_zones JSONB,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS soc_samples (
        id VARCHAR(64) PRIMARY KEY,
        plot_id VARCHAR(64),
        sample_code VARCHAR(64) UNIQUE NOT NULL,
        collector_name VARCHAR(128),
        latitude NUMERIC(10, 6),
        longitude NUMERIC(10, 6),
        depth_start_cm NUMERIC(6, 2) DEFAULT 0,
        depth_end_cm NUMERIC(6, 2) DEFAULT 30,
        soc_percentage NUMERIC(6, 3),
        bulk_density_gcm3 NUMERIC(6, 3),
        lab_name VARCHAR(128),
        status VARCHAR(32) DEFAULT 'COLLECTED',
        collected_at VARCHAR(64),
        verified_at VARCHAR(64),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS calculation_runs (
        id VARCHAR(64) PRIMARY KEY,
        programme_id VARCHAR(64),
        reporting_period VARCHAR(64),
        methodology_version VARCHAR(64),
        factor_source VARCHAR(64),
        baseline_total_tco2e NUMERIC(14, 4),
        project_total_tco2e NUMERIC(14, 4),
        net_reduction_tco2e NUMERIC(14, 4),
        status VARCHAR(32) DEFAULT 'CALCULATED',
        executed_by VARCHAR(128),
        executed_at VARCHAR(64)
      );
      CREATE TABLE IF NOT EXISTS biogas_digesters (
        id VARCHAR(64) PRIMARY KEY,
        facility_name VARCHAR(255) NOT NULL,
        model_type VARCHAR(64),
        capacity_m3 NUMERIC(10, 2),
        commissioning_date VARCHAR(64),
        daily_gas_production_avg_m3 NUMERIC(10, 2) DEFAULT 0,
        current_methane_pct NUMERIC(6, 2) DEFAULT 60,
        status VARCHAR(32) DEFAULT 'OPERATIONAL',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS biomass_batches (
        id VARCHAR(64) PRIMARY KEY,
        batch_number VARCHAR(64) UNIQUE NOT NULL,
        supplier_name VARCHAR(255),
        feedstock_type VARCHAR(64),
        gross_weight_kg NUMERIC(12, 2),
        tare_weight_kg NUMERIC(12, 2),
        net_weight_kg NUMERIC(12, 2),
        moisture_pct NUMERIC(6, 2),
        ash_pct NUMERIC(6, 2),
        avoided_burning_tco2e NUMERIC(12, 4),
        collection_date VARCHAR(64),
        status VARCHAR(32) DEFAULT 'COLLECTED',
        buyer_name VARCHAR(255)
      );
      CREATE TABLE IF NOT EXISTS evidence_files (
        id VARCHAR(64) PRIMARY KEY,
        org_id VARCHAR(64),
        uploader_id VARCHAR(64),
        plot_id VARCHAR(64),
        plot_code VARCHAR(64),
        file_name VARCHAR(255) NOT NULL,
        file_url TEXT NOT NULL,
        file_hash VARCHAR(128) NOT NULL,
        mime_type VARCHAR(64) NOT NULL,
        latitude NUMERIC(10, 6),
        longitude NUMERIC(10, 6),
        geofence_status VARCHAR(64),
        geofence_distance_meters NUMERIC(10, 2),
        ai_practice_detected VARCHAR(255),
        ai_confidence_pct NUMERIC(5, 2),
        captured_at VARCHAR(64),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS land_test_reports (
        id VARCHAR(64) PRIMARY KEY,
        plot_id VARCHAR(64),
        farmer_id VARCHAR(64),
        report_date VARCHAR(64),
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS qaqc_flags (
        id VARCHAR(64) PRIMARY KEY,
        plot_id VARCHAR(64),
        rule_number INTEGER NOT NULL,
        severity VARCHAR(24) NOT NULL,
        field_name VARCHAR(64),
        message TEXT NOT NULL,
        resolved BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS verifications (
        id VARCHAR(64) PRIMARY KEY,
        programme_id VARCHAR(64),
        verifier_name VARCHAR(128),
        reporting_period VARCHAR(64),
        vcu_credits_issued NUMERIC(14, 2) DEFAULT 0,
        status VARCHAR(32) DEFAULT 'PENDING',
        verified_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS audit_events (
        id VARCHAR(64) PRIMARY KEY,
        org_id VARCHAR(64),
        user_id VARCHAR(64),
        user_email VARCHAR(255),
        user_role VARCHAR(64),
        action VARCHAR(64) NOT NULL,
        entity_type VARCHAR(64) NOT NULL,
        entity_id VARCHAR(64) NOT NULL,
        details JSONB DEFAULT '{}'::jsonb,
        timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    client.release();
    isConnected = true;
    return true;
  } catch (err) {
    console.warn(`${activeDialect} Schema Init skipped (Standby / Config Mode):`, (err as any).message);
    return false;
  }
}

async function syncEnterpriseStoreToMysql(): Promise<{ success: boolean; syncedRecords: number; error?: string }> {
  const m = getMysqlPool();
  const conn = await m.getConnection();
  let count = 0;

  try {
    await conn.beginTransaction();

    for (const org of db.organisations) {
      await conn.query(
        `INSERT INTO organisations (id, name, type, status, address, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name=VALUES(name), type=VALUES(type), status=VALUES(status), address=VALUES(address)`,
        [org.id, org.name, org.type, org.status, org.address || null, toMysqlDatetime(org.createdAt)]
      );
      count++;
    }

    for (const u of db.users) {
      await conn.query(
        `INSERT INTO users (id, org_id, email, first_name, last_name, phone, role, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE org_id=VALUES(org_id), email=VALUES(email), first_name=VALUES(first_name), last_name=VALUES(last_name), role=VALUES(role), status=VALUES(status)`,
        [u.id, u.orgId, u.email, u.firstName, u.lastName, u.phone || null, u.role, u.status, toMysqlDatetime(u.createdAt)]
      );
      count++;
    }

    for (const pr of db.programmes) {
      await conn.query(
        `INSERT INTO programmes (id, org_id, name, vertical, start_date, end_date, target_metric, target_value, current_value, enrolled_farmers_count, enrolled_area_ha, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name=VALUES(name), current_value=VALUES(current_value), enrolled_farmers_count=VALUES(enrolled_farmers_count), enrolled_area_ha=VALUES(enrolled_area_ha), status=VALUES(status)`,
        [pr.id, pr.orgId, pr.name, pr.vertical, pr.startDate, pr.endDate || null, pr.targetMetric, pr.targetValue, pr.currentValue, pr.enrolledFarmersCount, pr.enrolledAreaHa, pr.status]
      );
      count++;
    }

    for (const frm of db.farmers) {
      await conn.query(
        `INSERT INTO farmers (id, org_id, farmer_code, full_name, phone, village, district, state, consent_recorded, active_programmes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), phone=VALUES(phone), village=VALUES(village), district=VALUES(district), consent_recorded=VALUES(consent_recorded), active_programmes=VALUES(active_programmes)`,
        [frm.id, frm.orgId, frm.farmerCode, frm.fullName, frm.phone, frm.village, frm.district, frm.state, frm.consentRecorded ? 1 : 0, JSON.stringify(frm.activeProgrammes || []), toMysqlDatetime(frm.createdAt)]
      );
      count++;
    }

    for (const f of db.farms) {
      await conn.query(
        `INSERT INTO farms (id, farmer_id, name, total_area_ha, plots_count)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE total_area_ha=VALUES(total_area_ha), plots_count=VALUES(plots_count)`,
        [f.id, f.farmerId, f.name, f.totalAreaHa, f.plotsCount]
      );
      count++;
    }

    for (const pl of db.plots) {
      await conn.query(
        `INSERT INTO plots (id, farm_id, farmer_id, farmer_name, plot_code, area_ha, excluded_area_ha, excluded_area_type, net_eligible_area_ha, overlap_detected, gps_accuracy_metres, crop_season, current_crop, status, assigned_officer_id, boundary_geojson, cadastral_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE area_ha=VALUES(area_ha), excluded_area_ha=VALUES(excluded_area_ha), net_eligible_area_ha=VALUES(net_eligible_area_ha), overlap_detected=VALUES(overlap_detected), current_crop=VALUES(current_crop), boundary_geojson=VALUES(boundary_geojson), cadastral_json=VALUES(cadastral_json)`,
        [
          pl.id,
          pl.farmId,
          pl.farmerId,
          pl.farmerName,
          pl.plotCode,
          pl.areaHa,
          pl.excludedAreaHa || 0,
          pl.excludedAreaType || null,
          pl.netEligibleAreaHa ?? pl.areaHa,
          pl.overlapDetected ? 1 : 0,
          pl.gpsAccuracyMeters || null,
          pl.cropSeason || null,
          pl.currentCrop || null,
          pl.status,
          pl.assignedOfficerId || null,
          JSON.stringify(pl.boundary),
          pl.cadastral ? JSON.stringify(pl.cadastral) : null
        ]
      );

      const vegSummary = computePlotVegetationZones(pl, 5);
      await conn.query(
        `INSERT INTO plot_boundaries (id, plot_id, version, is_active, area_ha, coordinates_geojson, source)
         VALUES (?, ?, 1, 1, ?, ?, 'CADASTRAL_SYNC')
         ON DUPLICATE KEY UPDATE area_ha=VALUES(area_ha), coordinates_geojson=VALUES(coordinates_geojson)`,
        [`bnd-${pl.id}`, pl.id, pl.areaHa, JSON.stringify(pl.boundary)]
      );
      await conn.query(
        `INSERT INTO satellite_observations (id, plot_id, acquisition_date, provider, cloud_coverage_pct, mean_ndvi, mean_ndmi, valid_pixel_ratio, vegetation_zones)
         VALUES (?, ?, ?, 'SENTINEL_2', 0.02, ?, ?, 0.98, ?)
         ON DUPLICATE KEY UPDATE mean_ndvi=VALUES(mean_ndvi), mean_ndmi=VALUES(mean_ndmi), vegetation_zones=VALUES(vegetation_zones)`,
        [
          `sat-zone-${pl.id}`,
          pl.id,
          new Date().toISOString().split('T')[0],
          vegSummary.meanNdvi,
          vegSummary.meanNdmi,
          JSON.stringify({
            highYieldPct: vegSummary.highYieldPct,
            lowYieldPct: vegSummary.lowYieldPct,
            poorYieldPct: vegSummary.poorYieldPct,
            estimatedYieldTha: vegSummary.estimatedYieldTha
          })
        ]
      );
      count++;
    }

    for (const act of db.activities) {
      await conn.query(
        `INSERT INTO activities (id, plot_id, crop_season_id, activity_type, activity_date, quantity, unit, details, review_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity=VALUES(quantity), review_status=VALUES(review_status), details=VALUES(details)`,
        [act.id, act.plotId, act.cropSeasonId, act.activityType, act.date, act.quantity, act.unit, JSON.stringify(act.details || {}), act.reviewStatus]
      );
      count++;
    }

    for (const s of db.socSamples) {
      await conn.query(
        `INSERT INTO soc_samples (id, plot_id, sample_code, collector_name, latitude, longitude, depth_start_cm, depth_end_cm, soc_percentage, bulk_density_gcm3, lab_name, status, collected_at, verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE soc_percentage=VALUES(soc_percentage), bulk_density_gcm3=VALUES(bulk_density_gcm3), status=VALUES(status)`,
        [s.id, s.plotId, s.sampleCode, s.collectorName, s.latitude, s.longitude, s.depthStartCm, s.depthEndCm, s.labResult?.socPercentage ?? null, s.labResult?.bulkDensityGcm3 ?? null, s.labResult?.labName || null, s.status, s.collectedAt, s.labResult?.verifiedAt || null]
      );
      count++;
    }

    for (const run of db.calculationRuns) {
      await conn.query(
        `INSERT INTO calculation_runs (id, programme_id, reporting_period, methodology_version, factor_source, baseline_total_tco2e, project_total_tco2e, net_reduction_tco2e, status, executed_by, executed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE net_reduction_tco2e=VALUES(net_reduction_tco2e), status=VALUES(status)`,
        [run.id, run.programmeId, run.reportingPeriod, run.methodologyVersion, run.factorSource, run.baselineTotalTco2e, run.projectTotalTco2e, run.netReductionTco2e, run.status, run.executedBy, run.executedAt]
      );
      count++;
    }

    for (const d of db.biogasDigesters) {
      await conn.query(
        `INSERT INTO biogas_digesters (id, facility_name, model_type, capacity_m3, commissioning_date, daily_gas_production_avg_m3, current_methane_pct, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE daily_gas_production_avg_m3=VALUES(daily_gas_production_avg_m3), current_methane_pct=VALUES(current_methane_pct)`,
        [d.id, d.facilityName, d.modelType, d.capacityM3, d.commissioningDate, d.dailyGasProductionAvgM3, d.currentMethanePct, d.status]
      );
      count++;
    }

    for (const b of db.biomassBatches) {
      await conn.query(
        `INSERT INTO biomass_batches (id, batch_number, supplier_name, feedstock_type, gross_weight_kg, tare_weight_kg, net_weight_kg, moisture_pct, ash_pct, avoided_burning_tco2e, collection_date, status, buyer_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status=VALUES(status), avoided_burning_tco2e=VALUES(avoided_burning_tco2e)`,
        [b.id, b.batchNumber, b.supplierName, b.feedstockType, b.grossWeightKg, b.tareWeightKg, b.netWeightKg, b.moisturePct, b.ashPct, b.avoidedBurningTco2e || 0, b.collectionDate, b.status, b.buyerName || null]
      );
      count++;
    }

    for (const ev of db.evidenceFiles) {
      await conn.query(
        `INSERT INTO evidence_files (id, org_id, uploader_id, plot_id, plot_code, file_name, file_url, file_hash, mime_type, latitude, longitude, geofence_status, geofence_distance_meters, ai_practice_detected, ai_confidence_pct, captured_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE geofence_status=VALUES(geofence_status), ai_practice_detected=VALUES(ai_practice_detected)`,
        [ev.id, ev.orgId, ev.uploaderId, ev.plotId || null, ev.plotCode || null, ev.fileName, ev.fileUrl, ev.fileHash, ev.mimeType, ev.latitude || null, ev.longitude || null, ev.geofenceStatus || null, ev.geofenceDistanceMeters || null, ev.aiPracticeDetected || null, ev.aiConfidencePct || null, ev.capturedAt || null, toMysqlDatetime(ev.createdAt)]
      );
      count++;
    }

    for (const rep of db.landTestReports) {
      await conn.query(
        `INSERT INTO land_test_reports (id, plot_id, farmer_id, report_date, payload)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE payload=VALUES(payload)`,
        [rep.id, rep.plotId, rep.farmerId, rep.testDate || rep.createdAt, JSON.stringify(rep)]
      );
      count++;
    }

    for (const evt of db.auditEvents.slice(0, 200)) {
      await conn.query(
        `INSERT IGNORE INTO audit_events (id, org_id, user_id, user_email, user_role, action, entity_type, entity_id, details, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [evt.id, evt.organisationId, evt.userId, evt.userEmail, evt.userRole, evt.action, evt.entityType, evt.entityId, JSON.stringify(evt.details || {}), evt.timestamp]
      );
      count++;
    }

    await conn.commit();
    lastSyncedAt = new Date().toISOString();
    isConnected = true;
    return { success: true, syncedRecords: count };
  } catch (err: any) {
    await conn.rollback().catch(() => {});
    return { success: false, syncedRecords: 0, error: err.message };
  } finally {
    conn.release();
  }
}

/**
 * Transactionally synchronizes all active workspace data into active RDBMS (MySQL or PostgreSQL).
 */
export async function syncEnterpriseStoreToPostgres(): Promise<{ success: boolean; syncedRecords: number; error?: string }> {
  if (activeDialect === 'MYSQL') {
    return await syncEnterpriseStoreToMysql();
  }

  try {
    const p = getPostgresPool();
    const client = await p.connect();
    let count = 0;

    try {
      await client.query('BEGIN');

      for (const org of db.organisations) {
        await client.query(
          `INSERT INTO organisations (id, name, type, status, address, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, type=EXCLUDED.type, status=EXCLUDED.status, address=EXCLUDED.address;`,
          [org.id, org.name, org.type, org.status, org.address || null, org.createdAt || new Date().toISOString()]
        );
        count++;
      }

      for (const u of db.users) {
        await client.query(
          `INSERT INTO users (id, org_id, email, first_name, last_name, phone, role, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO UPDATE SET org_id=EXCLUDED.org_id, email=EXCLUDED.email, first_name=EXCLUDED.first_name, last_name=EXCLUDED.last_name, role=EXCLUDED.role, status=EXCLUDED.status;`,
          [u.id, u.orgId, u.email, u.firstName, u.lastName, u.phone || null, u.role, u.status, u.createdAt || new Date().toISOString()]
        );
        count++;
      }

      for (const pr of db.programmes) {
        await client.query(
          `INSERT INTO programmes (id, org_id, name, vertical, start_date, end_date, target_metric, target_value, current_value, enrolled_farmers_count, enrolled_area_ha, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, current_value=EXCLUDED.current_value, enrolled_farmers_count=EXCLUDED.enrolled_farmers_count, enrolled_area_ha=EXCLUDED.enrolled_area_ha, status=EXCLUDED.status;`,
          [pr.id, pr.orgId, pr.name, pr.vertical, pr.startDate, pr.endDate || null, pr.targetMetric, pr.targetValue, pr.currentValue, pr.enrolledFarmersCount, pr.enrolledAreaHa, pr.status]
        );
        count++;
      }

      for (const frm of db.farmers) {
        await client.query(
          `INSERT INTO farmers (id, org_id, farmer_code, full_name, phone, village, district, state, consent_recorded, active_programmes, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11)
           ON CONFLICT (id) DO UPDATE SET full_name=EXCLUDED.full_name, phone=EXCLUDED.phone, village=EXCLUDED.village, district=EXCLUDED.district, consent_recorded=EXCLUDED.consent_recorded, active_programmes=EXCLUDED.active_programmes;`,
          [frm.id, frm.orgId, frm.farmerCode, frm.fullName, frm.phone, frm.village, frm.district, frm.state, frm.consentRecorded, JSON.stringify(frm.activeProgrammes || []), frm.createdAt || new Date().toISOString()]
        );
        count++;
      }

      for (const f of db.farms) {
        await client.query(
          `INSERT INTO farms (id, farmer_id, name, total_area_ha, plots_count)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO UPDATE SET total_area_ha=EXCLUDED.total_area_ha, plots_count=EXCLUDED.plots_count;`,
          [f.id, f.farmerId, f.name, f.totalAreaHa, f.plotsCount]
        );
        count++;
      }

      for (const pl of db.plots) {
        await client.query(
          `INSERT INTO plots (id, farm_id, farmer_id, farmer_name, plot_code, area_ha, excluded_area_ha, excluded_area_type, net_eligible_area_ha, overlap_detected, gps_accuracy_metres, crop_season, current_crop, status, assigned_officer_id, boundary_geojson, cadastral_json)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb, $17::jsonb)
           ON CONFLICT (id) DO UPDATE SET area_ha=EXCLUDED.area_ha, excluded_area_ha=EXCLUDED.excluded_area_ha, net_eligible_area_ha=EXCLUDED.net_eligible_area_ha, overlap_detected=EXCLUDED.overlap_detected, current_crop=EXCLUDED.current_crop, boundary_geojson=EXCLUDED.boundary_geojson, cadastral_json=EXCLUDED.cadastral_json;`,
          [
            pl.id,
            pl.farmId,
            pl.farmerId,
            pl.farmerName,
            pl.plotCode,
            pl.areaHa,
            pl.excludedAreaHa || 0,
            pl.excludedAreaType || null,
            pl.netEligibleAreaHa ?? pl.areaHa,
            Boolean(pl.overlapDetected),
            pl.gpsAccuracyMeters || null,
            pl.cropSeason || null,
            pl.currentCrop || null,
            pl.status,
            pl.assignedOfficerId || null,
            JSON.stringify(pl.boundary),
            pl.cadastral ? JSON.stringify(pl.cadastral) : null
          ]
        );

        const vegSummary = computePlotVegetationZones(pl, 5);
        await client.query(
          `INSERT INTO plot_boundaries (id, plot_id, version, is_active, area_ha, coordinates_geojson, source)
           VALUES ($1, $2, 1, TRUE, $3, $4::jsonb, 'CADASTRAL_SYNC')
           ON CONFLICT (id) DO UPDATE SET area_ha=EXCLUDED.area_ha, coordinates_geojson=EXCLUDED.coordinates_geojson;`,
          [`bnd-${pl.id}`, pl.id, pl.areaHa, JSON.stringify(pl.boundary)]
        );
        await client.query(
          `INSERT INTO satellite_observations (id, plot_id, acquisition_date, provider, cloud_coverage_pct, mean_ndvi, mean_ndmi, valid_pixel_ratio, vegetation_zones)
           VALUES ($1, $2, $3, 'SENTINEL_2', 0.02, $4, $5, 0.98, $6::jsonb)
           ON CONFLICT (id) DO UPDATE SET mean_ndvi=EXCLUDED.mean_ndvi, mean_ndmi=EXCLUDED.mean_ndmi, vegetation_zones=EXCLUDED.vegetation_zones;`,
          [
            `sat-zone-${pl.id}`,
            pl.id,
            new Date().toISOString().split('T')[0],
            vegSummary.meanNdvi,
            vegSummary.meanNdmi,
            JSON.stringify({
              highYieldPct: vegSummary.highYieldPct,
              lowYieldPct: vegSummary.lowYieldPct,
              poorYieldPct: vegSummary.poorYieldPct,
              estimatedYieldTha: vegSummary.estimatedYieldTha
            })
          ]
        );
        count++;
      }

      for (const act of db.activities) {
        await client.query(
          `INSERT INTO activities (id, plot_id, crop_season_id, activity_type, activity_date, quantity, unit, details, review_status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
           ON CONFLICT (id) DO UPDATE SET quantity=EXCLUDED.quantity, review_status=EXCLUDED.review_status, details=EXCLUDED.details;`,
          [act.id, act.plotId, act.cropSeasonId, act.activityType, act.date, act.quantity, act.unit, JSON.stringify(act.details || {}), act.reviewStatus]
        );
        count++;
      }

      for (const s of db.socSamples) {
        await client.query(
          `INSERT INTO soc_samples (id, plot_id, sample_code, collector_name, latitude, longitude, depth_start_cm, depth_end_cm, soc_percentage, bulk_density_gcm3, lab_name, status, collected_at, verified_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           ON CONFLICT (id) DO UPDATE SET soc_percentage=EXCLUDED.soc_percentage, bulk_density_gcm3=EXCLUDED.bulk_density_gcm3, status=EXCLUDED.status;`,
          [s.id, s.plotId, s.sampleCode, s.collectorName, s.latitude, s.longitude, s.depthStartCm, s.depthEndCm, s.labResult?.socPercentage ?? null, s.labResult?.bulkDensityGcm3 ?? null, s.labResult?.labName || null, s.status, s.collectedAt, s.labResult?.verifiedAt || null]
        );
        count++;
      }

      for (const run of db.calculationRuns) {
        await client.query(
          `INSERT INTO calculation_runs (id, programme_id, reporting_period, methodology_version, factor_source, baseline_total_tco2e, project_total_tco2e, net_reduction_tco2e, status, executed_by, executed_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (id) DO UPDATE SET net_reduction_tco2e=EXCLUDED.net_reduction_tco2e, status=EXCLUDED.status;`,
          [run.id, run.programmeId, run.reportingPeriod, run.methodologyVersion, run.factorSource, run.baselineTotalTco2e, run.projectTotalTco2e, run.netReductionTco2e, run.status, run.executedBy, run.executedAt]
        );
        count++;
      }

      for (const d of db.biogasDigesters) {
        await client.query(
          `INSERT INTO biogas_digesters (id, facility_name, model_type, capacity_m3, commissioning_date, daily_gas_production_avg_m3, current_methane_pct, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET daily_gas_production_avg_m3=EXCLUDED.daily_gas_production_avg_m3, current_methane_pct=EXCLUDED.current_methane_pct;`,
          [d.id, d.facilityName, d.modelType, d.capacityM3, d.commissioningDate, d.dailyGasProductionAvgM3, d.currentMethanePct, d.status]
        );
        count++;
      }

      for (const b of db.biomassBatches) {
        await client.query(
          `INSERT INTO biomass_batches (id, batch_number, supplier_name, feedstock_type, gross_weight_kg, tare_weight_kg, net_weight_kg, moisture_pct, ash_pct, avoided_burning_tco2e, collection_date, status, buyer_name)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           ON CONFLICT (id) DO UPDATE SET status=EXCLUDED.status, avoided_burning_tco2e=EXCLUDED.avoided_burning_tco2e;`,
          [b.id, b.batchNumber, b.supplierName, b.feedstockType, b.grossWeightKg, b.tareWeightKg, b.netWeightKg, b.moisturePct, b.ashPct, b.avoidedBurningTco2e || 0, b.collectionDate, b.status, b.buyerName || null]
        );
        count++;
      }

      for (const ev of db.evidenceFiles) {
        await client.query(
          `INSERT INTO evidence_files (id, org_id, uploader_id, plot_id, plot_code, file_name, file_url, file_hash, mime_type, latitude, longitude, geofence_status, geofence_distance_meters, ai_practice_detected, ai_confidence_pct, captured_at, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
           ON CONFLICT (id) DO UPDATE SET geofence_status=EXCLUDED.geofence_status, ai_practice_detected=EXCLUDED.ai_practice_detected;`,
          [ev.id, ev.orgId, ev.uploaderId, ev.plotId || null, ev.plotCode || null, ev.fileName, ev.fileUrl, ev.fileHash, ev.mimeType, ev.latitude || null, ev.longitude || null, ev.geofenceStatus || null, ev.geofenceDistanceMeters || null, ev.aiPracticeDetected || null, ev.aiConfidencePct || null, ev.capturedAt || null, ev.createdAt]
        );
        count++;
      }

      for (const rep of db.landTestReports) {
        await client.query(
          `INSERT INTO land_test_reports (id, plot_id, farmer_id, report_date, payload)
           VALUES ($1, $2, $3, $4, $5::jsonb)
           ON CONFLICT (id) DO UPDATE SET payload=EXCLUDED.payload;`,
          [rep.id, rep.plotId, rep.farmerId, rep.testDate || rep.createdAt, JSON.stringify(rep)]
        );
        count++;
      }

      for (const evt of db.auditEvents.slice(0, 200)) {
        await client.query(
          `INSERT INTO audit_events (id, org_id, user_id, user_email, user_role, action, entity_type, entity_id, details, timestamp)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
           ON CONFLICT (id) DO NOTHING;`,
          [evt.id, evt.organisationId, evt.userId, evt.userEmail, evt.userRole, evt.action, evt.entityType, evt.entityId, JSON.stringify(evt.details || {}), evt.timestamp]
        );
        count++;
      }

      await client.query('COMMIT');
      lastSyncedAt = new Date().toISOString();
      isConnected = true;
      return { success: true, syncedRecords: count };
    } catch (innerErr: any) {
      await client.query('ROLLBACK');
      return { success: false, syncedRecords: 0, error: innerErr.message };
    } finally {
      client.release();
    }
  } catch (err: any) {
    return { success: false, syncedRecords: 0, error: err.message };
  }
}

export function schedulePostgresSync(): void {
  if (!isConnected) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncEnterpriseStoreToPostgres().catch(() => {});
  }, 400);
}

export async function bootstrapPostgresEnterprise(): Promise<void> {
  const initialized = await initializePostgresDdl();
  if (initialized) {
    const res = await syncEnterpriseStoreToPostgres();
    if (res.success) {
      console.log(`🗄️ ${activeDialect} Enterprise Synced (${res.syncedRecords} records across ${ENTERPRISE_TABLES.length} tables)`);
    }
  }
}
