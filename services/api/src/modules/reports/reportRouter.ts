import { Router, Request, Response } from 'express';
import { db } from '../../shared/mockDb.js';
import { authenticate, AuthRequest } from '../../middleware/auth.js';
import {
  archiveAndSyncFarmerPdf,
  buildAppsScriptTemplate,
  getFarmerReportSyncLogs,
  getGoogleWorkspaceConfig,
  resolveActiveSyncMode,
  retryFarmerPdfSync,
  saveGoogleWorkspaceConfig,
  testGoogleWorkspaceConnection
} from './googleWorkspaceSync.js';

export const reportRouter = Router();

reportRouter.get('/overview', authenticate, (req: AuthRequest, res: Response) => {
  const totalFarmers = db.farmers.length;
  const totalPlots = db.plots.length;
  const totalAreaHa = db.plots.reduce((acc, p) => acc + p.areaHa, 0);
  const totalBiomassTonnes =
    db.biomassBatches.reduce((acc, b) => acc + b.netWeightKg, 0) / 1000;
  const totalScope3Reductions = db.calculationRuns.reduce(
    (acc, r) => acc + r.netReductionTco2e,
    0
  );
  const activeDigesters = db.biogasDigesters.filter(d => d.status === 'OPERATIONAL').length;

  return res.json({
    metrics: {
      totalFarmers,
      totalPlots,
      totalAreaHa: Number(totalAreaHa.toFixed(2)),
      totalBiomassTonnes: Number(totalBiomassTonnes.toFixed(1)),
      totalScope3Reductions: Number(totalScope3Reductions.toFixed(2)),
      activeDigesters
    },
    emissionsBreakdown: [
      { name: 'Synthetic N Reduction', value: 58.4, pct: 47, color: '#059669' },
      { name: 'Avoided Open Burning', value: 38.6, pct: 31, color: '#d97706' },
      { name: 'Reduced Tillage Diesel', value: 16.2, pct: 13, color: '#2563eb' },
      { name: 'Irrigation Pumping', value: 11.2, pct: 9, color: '#7c3aed' }
    ],
    monthlyTrends: [
      { month: 'Jun', baseline: 120, project: 110, reduction: 10 },
      { month: 'Jul', baseline: 145, project: 118, reduction: 27 },
      { month: 'Aug', baseline: 160, project: 112, reduction: 48 },
      { month: 'Sep', baseline: 180, project: 124, reduction: 56 },
      { month: 'Oct', baseline: 195, project: 130, reduction: 65 }
    ]
  });
});

// ==================== GOOGLE DRIVE & GOOGLE SHEETS SYNC API ====================

reportRouter.get('/google-workspace/status', (req: Request, res: Response) => {
  const cfg = getGoogleWorkspaceConfig();
  const mode = resolveActiveSyncMode(cfg);
  const logs = getFarmerReportSyncLogs();
  const syncedCount = logs.filter(r => r.syncStatus === 'SYNCED').length;
  const pendingCount = logs.filter(r => r.syncStatus !== 'SYNCED').length;

  return res.json({
    folderId: cfg.folderId,
    folderUrl: `https://drive.google.com/drive/folders/${cfg.folderId}`,
    spreadsheetId: cfg.spreadsheetId,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${cfg.spreadsheetId}/edit`,
    sheetName: cfg.sheetName,
    appsScriptWebhookUrl: cfg.appsScriptWebhookUrl || '',
    mode,
    isConfigured: mode !== 'LOCAL_ARCHIVE_ONLY',
    appsScriptConfigured: Boolean(cfg.appsScriptWebhookUrl),
    oauthConfigured: Boolean(cfg.oauthClientId && cfg.oauthClientSecret && cfg.oauthRefreshToken),
    serviceAccountConfigured: Boolean(cfg.serviceAccountEmail && cfg.serviceAccountPrivateKey),
    syncedCount,
    pendingCount,
    recentLogs: logs.slice(0, 50),
    appsScriptCode: buildAppsScriptTemplate(cfg)
  });
});

reportRouter.post('/google-workspace/config', (req: Request, res: Response) => {
  try {
    const updated = saveGoogleWorkspaceConfig({
      folderId: req.body.folderId,
      spreadsheetId: req.body.spreadsheetId,
      sheetName: req.body.sheetName,
      appsScriptWebhookUrl: req.body.appsScriptWebhookUrl,
      oauthClientId: req.body.oauthClientId,
      oauthClientSecret: req.body.oauthClientSecret,
      oauthRefreshToken: req.body.oauthRefreshToken,
      serviceAccountEmail: req.body.serviceAccountEmail,
      serviceAccountPrivateKey: req.body.serviceAccountPrivateKey
    });

    const mode = resolveActiveSyncMode(updated);
    return res.json({
      ok: true,
      mode,
      isConfigured: mode !== 'LOCAL_ARCHIVE_ONLY',
      folderId: updated.folderId,
      spreadsheetId: updated.spreadsheetId,
      sheetName: updated.sheetName,
      appsScriptWebhookUrl: updated.appsScriptWebhookUrl || ''
    });
  } catch (err: any) {
    return res.status(400).json({ ok: false, error: err?.message || 'Failed saving Google configuration.' });
  }
});

reportRouter.post('/google-workspace/test', async (req: Request, res: Response) => {
  try {
    const result = await testGoogleWorkspaceConnection();
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({ ok: false, error: err?.message || 'Google Workspace test failed.' });
  }
});

reportRouter.post('/farmer-pdf-sync', async (req: Request, res: Response) => {
  try {
    const { fileName, pdfBase64 } = req.body || {};
    if (!fileName || !pdfBase64) {
      return res.status(400).json({ error: 'fileName and pdfBase64 are required.' });
    }

    const record = await archiveAndSyncFarmerPdf(req.body);
    db.logAuditEvent({
      userId: 'usr-farmer-sync',
      userEmail: record.farmerEmail || 'farmer@enviwrap.com',
      userRole: 'FARMER',
      action: record.syncStatus === 'SYNCED' ? 'FARMER_PDF_SYNCED_GOOGLE' : 'FARMER_PDF_ARCHIVED',
      entityType: 'FARMER_REPORT',
      entityId: record.id,
      organisationId: 'org-kovai-fpo',
      details: {
        plotCode: record.plotCode,
        fileName: record.fileName,
        driveFileId: record.driveFileId,
        driveViewUrl: record.driveViewUrl,
        syncStatus: record.syncStatus
      }
    });
    db.persist();

    return res.status(201).json(record);
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed archiving/syncing farmer PDF report.' });
  }
});

reportRouter.post('/google-workspace/retry/:id', async (req: Request, res: Response) => {
  try {
    const updated = await retryFarmerPdfSync(req.params.id);
    return res.json(updated);
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Retry sync failed.' });
  }
});
