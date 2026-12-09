import { Router } from 'express';
import {
  checkPostgresStatus,
  configurePostgresConnection,
  getPostgresTableStats,
  initializePostgresDdl,
  syncEnterpriseStoreToPostgres
} from '../../shared/postgresDb.js';

export const databaseRouter = Router();

// Get Live PostgreSQL Connection Status & Telemetry
databaseRouter.get('/status', async (req, res) => {
  const status = await checkPostgresStatus();
  return res.json(status);
});

// Get Per-Table Row Counts
databaseRouter.get('/tables', async (req, res) => {
  const tables = await getPostgresTableStats();
  return res.json({ tables });
});

// Configure / Update PostgreSQL Connection String dynamically
databaseRouter.post('/configure', async (req, res) => {
  const { connectionString } = req.body;
  if (!connectionString) {
    return res.status(400).json({ error: 'Connection string is required.' });
  }

  const updatedStatus = await configurePostgresConnection(connectionString);
  return res.json(updatedStatus);
});

// Explicit DDL Schema initialization + initial seed sync
databaseRouter.post('/init-schema', async (req, res) => {
  const success = await initializePostgresDdl();
  let syncedRecords = 0;
  if (success) {
    const syncRes = await syncEnterpriseStoreToPostgres();
    syncedRecords = syncRes.syncedRecords;
  }
  return res.json({
    success,
    syncedRecords,
    message: success
      ? `PostgreSQL 18-table schema initialized & ${syncedRecords} enterprise records synced`
      : 'PostgreSQL standby active (ACID disk store operational)'
  });
});

// Explicit bidirectional/manual synchronization trigger
databaseRouter.post('/sync', async (req, res) => {
  const initialized = await initializePostgresDdl();
  if (!initialized) {
    return res.status(503).json({
      success: false,
      message: 'PostgreSQL server unreachable — local ACID store remains active.'
    });
  }
  const result = await syncEnterpriseStoreToPostgres();
  const status = await checkPostgresStatus();
  return res.json({ ...result, status });
});
