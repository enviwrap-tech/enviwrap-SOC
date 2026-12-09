import pg from 'pg';
import { computePlotVegetationZones } from '@enviwrap/shared-types';
import { db } from './mockDb.js';

const { Pool } = pg;

export interface PostgresTableStat {
  table: string;
  rows: number;
}

export interface PostgresStatus {
  isConnected: boolean;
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

let activeDatabaseUrl =
  process.env.DATABASE_URL || 'postgresql://postgres:kesh1234@127.0.0.1:5432/enviwrap_db';

let pool: pg.Pool | null = null;
let isConnected = false;
let lastError: string | null = null;
let lastSyncedAt: string | undefined;
let syncTimer: NodeJS.Timeout | null = null;

function createPool(connectionString: string): pg.Pool {
  const newPool = new Pool({
    connectionString,
    connectionTimeoutMillis: 3000,
    max: 10
  });

  newPool.on('error', err => {
    console.warn('PostgreSQL Pool background event:', err.message);
    isConnected = false;
    lastError = err.message;
  });

  return newPool;
}

export function getPostgresPool(): pg.Pool {
  if (!pool) {
    pool = createPool(activeDatabaseUrl);
  }
  return pool;
}

async function ensureDatabaseExistsIfMissing(connStr: string): Promise<void> {
  let targetUrl: URL;
  try {
    targetUrl = new URL(connStr);
  } catch {
    return;
  }

  const targetDb = targetUrl.pathname.replace('/', '') || 'enviwrap_db';
  if (!targetDb || targetDb === 'postgres') return;

  const adminUrl = new URL(connStr);
  adminUrl.pathname = '/postgres';

  const adminClient = new pg.Client({
    connectionString: adminUrl.toString(),
    connectionTimeoutMillis: 3000
  });

  try {
    await adminClient.connect();
    const check = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1;', [targetDb]);
    if (check.rows.length === 0) {
      const safeIdent = targetDb.replace(/[^a-zA-Z0-9_]/g, '');
      await adminClient.query(`CREATE DATABASE "${safeIdent}";`);
      console.log(`✅ Created PostgreSQL database "${safeIdent}" automatically.`);
    }
  } catch {
    // Hosted providers like Supabase/Hostinger pre-provision the database and restrict CREATE DATABASE
  } finally {
    try {
      await adminClient.end();
    } catch {}
  }
}

export async function getPostgresTableStats(): Promise<PostgresTableStat[]> {
  try {
    const p = getPostgresPool();
    const stats: PostgresTableStat[] = [];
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
  const parsed = new URL(
    activeDatabaseUrl.startsWith('postgresql://') || activeDatabaseUrl.startsWith('postgres://')
      ? activeDatabaseUrl
      : 'postgresql://postgres:***@127.0.0.1:5432/enviwrap_db'
  );

  const start = Date.now();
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
      engine: 'PostgreSQL Enterprise Spatial RDBMS (18-Table Live Sync)',
      host: parsed.hostname || '127.0.0.1',
      port: Number(parsed.port) || 5432,
      database: parsed.pathname.replace('/', '') || 'enviwrap_db',
      user: parsed.username || 'postgres',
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
      engine: 'PostgreSQL RDBMS (Standby / ACID JSON Dual-Mode)',
      host: parsed.hostname || '127.0.0.1',
      port: Number(parsed.port) || 5432,
      database: parsed.pathname.replace('/', '') || 'enviwrap_db',
      user: parsed.username || 'postgres',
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
  if (pool) {
    try {
      await pool.end();
    } catch {}
    pool = null;
  }

  activeDatabaseUrl = newConnectionString;
  await ensureDatabaseExistsIfMissing(activeDatabaseUrl);
  pool = createPool(activeDatabaseUrl);

  const status = await checkPostgresStatus();
  if (status.isConnected) {
    await initializePostgresDdl();
    await syncEnterpriseStoreToPostgres();
    return await checkPostgresStatus();
  }
  return status;
}

/**
 * Initializes the full 18-Table Enterprise Relational + dMRV DDL Schema in PostgreSQL.
 */
export async function initializePostgresDdl(): Promise<boolean> {
  try {
    await ensureDatabaseExistsIfMissing(activeDatabaseUrl);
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

      ALTER TABLE plots ADD COLUMN IF NOT EXISTS excluded_area_ha NUMERIC(10, 4) DEFAULT 0;
      ALTER TABLE plots ADD COLUMN IF NOT EXISTS excluded_area_type VARCHAR(128);
      ALTER TABLE plots ADD COLUMN IF NOT EXISTS net_eligible_area_ha NUMERIC(10, 4);
      ALTER TABLE plots ADD COLUMN IF NOT EXISTS overlap_detected BOOLEAN DEFAULT FALSE;
      ALTER TABLE plots ADD COLUMN IF NOT EXISTS gps_accuracy_metres NUMERIC(8, 2);
      ALTER TABLE plots ADD COLUMN IF NOT EXISTS cadastral_json JSONB;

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
    console.warn('PostgreSQL Schema Init skipped (Standby / Config Mode):', (err as any).message);
    return false;
  }
}

/**
 * Transactionally synchronizes all active workspace data into PostgreSQL (UPSERT).
 */
export async function syncEnterpriseStoreToPostgres(): Promise<{ success: boolean; syncedRecords: number; error?: string }> {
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

/**
 * Boot-time auto-connect & schema + initial data synchronization if PostgreSQL is reachable.
 */
export async function bootstrapPostgresEnterprise(): Promise<void> {
  const initialized = await initializePostgresDdl();
  if (initialized) {
    const res = await syncEnterpriseStoreToPostgres();
    if (res.success) {
      console.log(`🐘 PostgreSQL Enterprise Synced (${res.syncedRecords} records across ${ENTERPRISE_TABLES.length} tables)`);
    }
  }
}
