import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export const DEFAULT_GOOGLE_SHEET_ID = '19VqgKjNO-A435wh8L_fTb3k_yjAV1zO-P4xbEmrICvQ';
export const DEFAULT_GOOGLE_DRIVE_FOLDER_ID = '1TXJ4bEjyoGn_zHe5fI_0zxtB3kJICh8J';
export const DEFAULT_GOOGLE_SHEET_NAME = 'Sheet1';

export const FARMER_REPORT_SHEET_HEADERS = [
  'Report ID',
  'Generated At',
  'Farmer Name',
  'Farmer Email',
  'Plot Code',
  'Area (Ha)',
  'Area (Acres)',
  'Crop',
  'Patta / Survey No',
  'Location (Taluk / District)',
  'Mean NDVI',
  'Mean NDMI',
  'Est Yield (t/ha)',
  'Carbon Credit (tCO2e)',
  'Zone Split (G / O / R)',
  'PDF File Name',
  'Google Drive File ID',
  'Google Drive PDF Link',
  'Sync Status'
];

export type GoogleSyncMode = 'APPS_SCRIPT_WEBHOOK' | 'OAUTH2_REFRESH_TOKEN' | 'SERVICE_ACCOUNT' | 'LOCAL_ARCHIVE_ONLY';
export type ReportSyncStatus = 'SYNCED' | 'PENDING_CONFIG' | 'FAILED';

export interface GoogleWorkspaceConfig {
  folderId: string;
  spreadsheetId: string;
  sheetName: string;
  appsScriptWebhookUrl?: string;
  oauthClientId?: string;
  oauthClientSecret?: string;
  oauthRefreshToken?: string;
  serviceAccountEmail?: string;
  serviceAccountPrivateKey?: string;
  updatedAt?: string;
}

export interface FarmerPdfSyncPayload {
  farmerName: string;
  farmerEmail?: string;
  plotCode: string;
  areaHa: number;
  crop?: string;
  pattaSurvey?: string;
  location?: string;
  meanNdvi?: number;
  meanNdmi?: number;
  estYieldTha?: number;
  carbonAccrualTco2e?: number;
  zoneSplit?: string;
  fileName: string;
  pdfBase64: string;
}

export interface FarmerPdfSyncRecord {
  id: string;
  generatedAt: string;
  farmerName: string;
  farmerEmail: string;
  plotCode: string;
  areaHa: number;
  areaAcres: number;
  crop: string;
  pattaSurvey: string;
  location: string;
  meanNdvi: number;
  meanNdmi: number;
  estYieldTha: number;
  carbonAccrualTco2e: number;
  zoneSplit: string;
  fileName: string;
  sha256: string;
  localPdfUrl: string;
  localFilePath: string;
  driveFileId: string | null;
  driveViewUrl: string | null;
  spreadsheetUrl: string;
  syncStatus: ReportSyncStatus;
  syncMode: GoogleSyncMode;
  errorMessage?: string;
}

function resolveDataDir(): string {
  if (process.env.VERCEL) return '/tmp/enviwrap-data';
  const candidates = [
    path.resolve(process.cwd(), 'database'),
    path.resolve(process.cwd(), '../database'),
    path.resolve(process.cwd(), '../../database')
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  const fallback = path.resolve(process.cwd(), 'database');
  if (!fs.existsSync(fallback)) fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

function resolveReportUploadsDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'uploads/farmer-reports'),
    path.resolve(process.cwd(), '../uploads/farmer-reports')
  ];
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      return dir;
    } catch {
      // try next
    }
  }
  const fallback = path.resolve(process.cwd(), 'uploads/farmer-reports');
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

const DATA_DIR = resolveDataDir();
const CONFIG_FILE = path.join(DATA_DIR, 'google-workspace-config.json');
const LOGS_FILE = path.join(DATA_DIR, 'farmer-report-sync-log.json');

export function getGoogleWorkspaceConfig(): GoogleWorkspaceConfig {
  let fileCfg: Partial<GoogleWorkspaceConfig> = {};
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      fileCfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
  } catch {
    fileCfg = {};
  }

  return {
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID || fileCfg.folderId || DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
    spreadsheetId: process.env.GOOGLE_SHEET_ID || fileCfg.spreadsheetId || DEFAULT_GOOGLE_SHEET_ID,
    sheetName: process.env.GOOGLE_SHEET_NAME || fileCfg.sheetName || DEFAULT_GOOGLE_SHEET_NAME,
    appsScriptWebhookUrl:
      process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL || fileCfg.appsScriptWebhookUrl || '',
    oauthClientId: process.env.GOOGLE_CLIENT_ID || fileCfg.oauthClientId || '',
    oauthClientSecret: process.env.GOOGLE_CLIENT_SECRET || fileCfg.oauthClientSecret || '',
    oauthRefreshToken: process.env.GOOGLE_REFRESH_TOKEN || fileCfg.oauthRefreshToken || '',
    serviceAccountEmail:
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || fileCfg.serviceAccountEmail || '',
    serviceAccountPrivateKey:
      (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || fileCfg.serviceAccountPrivateKey || '').replace(
        /\\n/g,
        '\n'
      ),
    updatedAt: fileCfg.updatedAt
  };
}

export function saveGoogleWorkspaceConfig(patch: Partial<GoogleWorkspaceConfig>): GoogleWorkspaceConfig {
  const current = getGoogleWorkspaceConfig();
  const next: GoogleWorkspaceConfig = {
    folderId: patch.folderId?.trim() || current.folderId || DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
    spreadsheetId: patch.spreadsheetId?.trim() || current.spreadsheetId || DEFAULT_GOOGLE_SHEET_ID,
    sheetName: patch.sheetName?.trim() || current.sheetName || DEFAULT_GOOGLE_SHEET_NAME,
    appsScriptWebhookUrl:
      patch.appsScriptWebhookUrl !== undefined
        ? patch.appsScriptWebhookUrl.trim()
        : current.appsScriptWebhookUrl,
    oauthClientId:
      patch.oauthClientId !== undefined ? patch.oauthClientId.trim() : current.oauthClientId,
    oauthClientSecret:
      patch.oauthClientSecret !== undefined
        ? patch.oauthClientSecret.trim()
        : current.oauthClientSecret,
    oauthRefreshToken:
      patch.oauthRefreshToken !== undefined
        ? patch.oauthRefreshToken.trim()
        : current.oauthRefreshToken,
    serviceAccountEmail:
      patch.serviceAccountEmail !== undefined
        ? patch.serviceAccountEmail.trim()
        : current.serviceAccountEmail,
    serviceAccountPrivateKey:
      patch.serviceAccountPrivateKey !== undefined
        ? patch.serviceAccountPrivateKey.replace(/\\n/g, '\n').trim()
        : current.serviceAccountPrivateKey,
    updatedAt: new Date().toISOString()
  };

  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    console.warn('[GoogleWorkspace] Could not persist config file:', err);
  }
  return next;
}

export function resolveActiveSyncMode(cfg: GoogleWorkspaceConfig): GoogleSyncMode {
  if (cfg.appsScriptWebhookUrl && cfg.appsScriptWebhookUrl.startsWith('https://script.google.com')) {
    return 'APPS_SCRIPT_WEBHOOK';
  }
  if (cfg.oauthClientId && cfg.oauthClientSecret && cfg.oauthRefreshToken) {
    return 'OAUTH2_REFRESH_TOKEN';
  }
  if (cfg.serviceAccountEmail && cfg.serviceAccountPrivateKey) {
    return 'SERVICE_ACCOUNT';
  }
  return 'LOCAL_ARCHIVE_ONLY';
}

export function getFarmerReportSyncLogs(): FarmerPdfSyncRecord[] {
  try {
    if (fs.existsSync(LOGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LOGS_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore corrupted log
  }
  return [];
}

function saveFarmerReportSyncLogs(records: FarmerPdfSyncRecord[]) {
  try {
    fs.writeFileSync(LOGS_FILE, JSON.stringify(records.slice(0, 250), null, 2), 'utf8');
  } catch (err) {
    console.warn('[GoogleWorkspace] Failed writing sync logs:', err);
  }
}

export function buildAppsScriptTemplate(cfg: GoogleWorkspaceConfig): string {
  return `// Paste into Google Apps Script (script.google.com) -> Deploy -> Web app (Execute as: Me, Who has access: Anyone)
const FOLDER_ID = '${cfg.folderId}';
const SPREADSHEET_ID = '${cfg.spreadsheetId}';
const SHEET_NAME = '${cfg.sheetName || 'Sheet1'}';

function ensureHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    const headers = ${JSON.stringify(FARMER_REPORT_SHEET_HEADERS)};
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#064E3B')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const folder = DriveApp.getFolderById(body.folderId || FOLDER_ID);
    const ss = SpreadsheetApp.openById(body.spreadsheetId || SPREADSHEET_ID);
    const sheet = ss.getSheetByName(body.sheetName || SHEET_NAME) || ss.getSheets()[0];

    if (body.action === 'TEST_CONNECTION') {
      ensureHeaders(sheet);
      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        folderName: folder.getName(),
        spreadsheetTitle: ss.getName(),
        sheetName: sheet.getName()
      })).setMimeType(ContentService.MimeType.JSON);
    }

    ensureHeaders(sheet);
    const bytes = Utilities.base64Decode(body.pdfBase64);
    const blob = Utilities.newBlob(bytes, 'application/pdf', body.fileName);
    const file = folder.createFile(blob);
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {}

    const driveFileId = file.getId();
    const driveViewUrl = 'https://drive.google.com/file/d/' + driveFileId + '/view';

    const row = (body.rowValues || []).map(v => v);
    row[16] = driveFileId;
    row[17] = driveViewUrl;
    row[18] = 'SYNCED';
    sheet.appendRow(row);

    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      driveFileId: driveFileId,
      driveViewUrl: driveViewUrl,
      sheetRowNumber: sheet.getLastRow()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: String(err && err.message ? err.message : err)
    })).setMimeType(ContentService.MimeType.JSON);
  }
}`;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getGoogleAccessToken(cfg: GoogleWorkspaceConfig): Promise<string> {
  if (cfg.oauthClientId && cfg.oauthClientSecret && cfg.oauthRefreshToken) {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cfg.oauthClientId,
        client_secret: cfg.oauthClientSecret,
        refresh_token: cfg.oauthRefreshToken,
        grant_type: 'refresh_token'
      })
    });
    const json = (await res.json()) as { access_token?: string; error?: string; error_description?: string };
    if (!res.ok || !json.access_token) {
      throw new Error(`OAuth2 token error: ${json.error_description || json.error || res.status}`);
    }
    return json.access_token;
  }

  if (cfg.serviceAccountEmail && cfg.serviceAccountPrivateKey) {
    const now = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = base64UrlEncode(
      JSON.stringify({
        iss: cfg.serviceAccountEmail,
        scope: 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/spreadsheets',
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now
      })
    );
    const signingInput = `${header}.${claims}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(signingInput);
    const signature = base64UrlEncode(signer.sign(cfg.serviceAccountPrivateKey));
    const assertion = `${signingInput}.${signature}`;

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion
      })
    });
    const json = (await res.json()) as { access_token?: string; error?: string; error_description?: string };
    if (!res.ok || !json.access_token) {
      throw new Error(`Service Account auth error: ${json.error_description || json.error || res.status}`);
    }
    return json.access_token;
  }

  throw new Error('No Google OAuth2 or Service Account credentials configured.');
}

async function uploadPdfToDriveViaRest(
  accessToken: string,
  folderId: string,
  fileName: string,
  pdfBuffer: Buffer
): Promise<{ fileId: string; viewUrl: string }> {
  const boundary = `enviwrap_boundary_${Date.now()}`;
  const metadataPart = JSON.stringify({
    name: fileName,
    parents: [folderId],
    mimeType: 'application/pdf'
  });

  const head = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n` +
      `--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`,
    'utf8'
  );
  const tail = Buffer.from(`\r\n--${boundary}--`, 'utf8');
  const body = Buffer.concat([head, pdfBuffer, tail]);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(body.length)
      },
      body
    }
  );

  const uploadJson = (await uploadRes.json()) as {
    id?: string;
    webViewLink?: string;
    error?: { message?: string };
  };
  if (!uploadRes.ok || !uploadJson.id) {
    throw new Error(`Google Drive upload failed: ${uploadJson.error?.message || uploadRes.status}`);
  }

  const fileId = uploadJson.id;
  // Best-effort link sharing so auditors/farmers opening the Sheet URL can view the PDF
  await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions?supportsAllDrives=true`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ role: 'reader', type: 'anyone' })
  }).catch(() => {});

  return {
    fileId,
    viewUrl: uploadJson.webViewLink || `https://drive.google.com/file/d/${fileId}/view`
  };
}

async function appendRowToSheetViaRest(
  accessToken: string,
  cfg: GoogleWorkspaceConfig,
  rowValues: (string | number)[]
) {
  const rangeCheckUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    cfg.spreadsheetId
  )}/values/${encodeURIComponent(`${cfg.sheetName}!A1:A1`)}`;

  const existingRes = await fetch(rangeCheckUrl, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const existingJson = (await existingRes.json()) as { values?: string[][] };
  const rowsToInsert: (string | number)[][] = [];
  if (!existingJson.values || existingJson.values.length === 0) {
    rowsToInsert.push(FARMER_REPORT_SHEET_HEADERS);
  }
  rowsToInsert.push(rowValues);

  const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    cfg.spreadsheetId
  )}/values/${encodeURIComponent(`${cfg.sheetName}!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const appendRes = await fetch(appendUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ values: rowsToInsert })
  });

  if (!appendRes.ok) {
    const errText = await appendRes.text();
    throw new Error(`Google Sheets append failed (${appendRes.status}): ${errText}`);
  }
}

async function pushRecordToGoogle(
  cfg: GoogleWorkspaceConfig,
  record: FarmerPdfSyncRecord,
  pdfBuffer: Buffer
): Promise<FarmerPdfSyncRecord> {
  const mode = resolveActiveSyncMode(cfg);
  const rowValues: (string | number)[] = [
    record.id,
    record.generatedAt,
    record.farmerName,
    record.farmerEmail,
    record.plotCode,
    record.areaHa,
    record.areaAcres,
    record.crop,
    record.pattaSurvey,
    record.location,
    record.meanNdvi,
    record.meanNdmi,
    record.estYieldTha,
    record.carbonAccrualTco2e,
    record.zoneSplit,
    record.fileName,
    record.driveFileId || '',
    record.driveViewUrl || record.localPdfUrl,
    'SYNCED'
  ];

  if (mode === 'LOCAL_ARCHIVE_ONLY') {
    return {
      ...record,
      syncStatus: 'PENDING_CONFIG',
      syncMode: 'LOCAL_ARCHIVE_ONLY'
    };
  }

  if (mode === 'APPS_SCRIPT_WEBHOOK' && cfg.appsScriptWebhookUrl) {
    const res = await fetch(cfg.appsScriptWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SYNC_FARMER_REPORT',
        folderId: cfg.folderId,
        spreadsheetId: cfg.spreadsheetId,
        sheetName: cfg.sheetName,
        fileName: record.fileName,
        pdfBase64: pdfBuffer.toString('base64'),
        rowValues
      })
    });

    const json = (await res.json()) as {
      ok?: boolean;
      driveFileId?: string;
      driveViewUrl?: string;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.driveFileId) {
      throw new Error(json.error || `Apps Script webhook HTTP ${res.status}`);
    }

    return {
      ...record,
      driveFileId: json.driveFileId,
      driveViewUrl: json.driveViewUrl || `https://drive.google.com/file/d/${json.driveFileId}/view`,
      syncStatus: 'SYNCED',
      syncMode: 'APPS_SCRIPT_WEBHOOK',
      errorMessage: undefined
    };
  }

  // OAuth2 or Service Account REST flow
  const accessToken = await getGoogleAccessToken(cfg);
  const uploaded = await uploadPdfToDriveViaRest(accessToken, cfg.folderId, record.fileName, pdfBuffer);
  rowValues[16] = uploaded.fileId;
  rowValues[17] = uploaded.viewUrl;
  await appendRowToSheetViaRest(accessToken, cfg, rowValues);

  return {
    ...record,
    driveFileId: uploaded.fileId,
    driveViewUrl: uploaded.viewUrl,
    syncStatus: 'SYNCED',
    syncMode: mode,
    errorMessage: undefined
  };
}

export async function archiveAndSyncFarmerPdf(
  payload: FarmerPdfSyncPayload
): Promise<FarmerPdfSyncRecord> {
  const cfg = getGoogleWorkspaceConfig();
  const mode = resolveActiveSyncMode(cfg);

  const cleanBase64 = payload.pdfBase64.replace(/^data:application\/pdf;base64,/, '').replace(/^data:[^;]+;base64,/, '');
  const pdfBuffer = Buffer.from(cleanBase64, 'base64');
  const sha256 = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

  const safeFile = `${Date.now()}_${payload.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const uploadsDir = resolveReportUploadsDir();
  const localFilePath = path.join(uploadsDir, safeFile);
  fs.writeFileSync(localFilePath, pdfBuffer);

  const areaHa = Number(payload.areaHa || 1.45);
  let record: FarmerPdfSyncRecord = {
    id: `RPT-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    farmerName: payload.farmerName || 'Ramasamy Gounder',
    farmerEmail: payload.farmerEmail || 'farmer@enviwrap.com',
    plotCode: payload.plotCode || 'PLT-CBE-ANR-01',
    areaHa: Number(areaHa.toFixed(2)),
    areaAcres: Number((areaHa * 2.47105).toFixed(2)),
    crop: payload.crop || 'Cotton (MCU-5)',
    pattaSurvey: payload.pattaSurvey || 'Patta 1428 / SF 184/1A',
    location: payload.location || 'Annur, Coimbatore',
    meanNdvi: Number((payload.meanNdvi ?? 0.62).toFixed(3)),
    meanNdmi: Number((payload.meanNdmi ?? 0.28).toFixed(3)),
    estYieldTha: Number((payload.estYieldTha ?? 3.1).toFixed(2)),
    carbonAccrualTco2e: Number((payload.carbonAccrualTco2e ?? 18.42).toFixed(2)),
    zoneSplit: payload.zoneSplit || '55% / 30% / 15%',
    fileName: payload.fileName.endsWith('.pdf') ? payload.fileName : `${payload.fileName}.pdf`,
    sha256,
    localPdfUrl: `/uploads/farmer-reports/${safeFile}`,
    localFilePath,
    driveFileId: null,
    driveViewUrl: null,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${cfg.spreadsheetId}/edit`,
    syncStatus: mode === 'LOCAL_ARCHIVE_ONLY' ? 'PENDING_CONFIG' : 'SYNCED',
    syncMode: mode
  };

  try {
    record = await pushRecordToGoogle(cfg, record, pdfBuffer);
  } catch (err: any) {
    record = {
      ...record,
      syncStatus: mode === 'LOCAL_ARCHIVE_ONLY' ? 'PENDING_CONFIG' : 'FAILED',
      errorMessage: String(err?.message || err)
    };
  }

  const logs = getFarmerReportSyncLogs();
  logs.unshift(record);
  saveFarmerReportSyncLogs(logs);
  return record;
}

export async function retryFarmerPdfSync(reportId: string): Promise<FarmerPdfSyncRecord> {
  const cfg = getGoogleWorkspaceConfig();
  const logs = getFarmerReportSyncLogs();
  const idx = logs.findIndex(r => r.id === reportId);
  if (idx === -1) {
    throw new Error(`Report ${reportId} not found.`);
  }
  const existing = logs[idx];
  if (!fs.existsSync(existing.localFilePath)) {
    throw new Error('Local archived PDF file is missing on disk.');
  }
  const pdfBuffer = fs.readFileSync(existing.localFilePath);
  const updated = await pushRecordToGoogle(cfg, existing, pdfBuffer);
  logs[idx] = updated;
  saveFarmerReportSyncLogs(logs);
  return updated;
}

export async function testGoogleWorkspaceConnection(): Promise<{
  ok: boolean;
  mode: GoogleSyncMode;
  message: string;
  details?: Record<string, any>;
}> {
  const cfg = getGoogleWorkspaceConfig();
  const mode = resolveActiveSyncMode(cfg);

  if (mode === 'LOCAL_ARCHIVE_ONLY') {
    return {
      ok: false,
      mode,
      message: 'No Google Apps Script Webhook URL or OAuth/Service Account credentials configured yet.'
    };
  }

  if (mode === 'APPS_SCRIPT_WEBHOOK' && cfg.appsScriptWebhookUrl) {
    const res = await fetch(cfg.appsScriptWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'TEST_CONNECTION',
        folderId: cfg.folderId,
        spreadsheetId: cfg.spreadsheetId,
        sheetName: cfg.sheetName
      })
    });
    const json = (await res.json()) as Record<string, any>;
    if (!res.ok || !json.ok) {
      throw new Error(json.error || `Apps Script returned HTTP ${res.status}`);
    }
    return {
      ok: true,
      mode,
      message: `Connected to Drive folder "${json.folderName}" & Sheet "${json.spreadsheetTitle}" (${json.sheetName}).`,
      details: json
    };
  }

  const token = await getGoogleAccessToken(cfg);
  const driveRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(cfg.folderId)}?fields=id,name&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const driveJson = (await driveRes.json()) as { id?: string; name?: string; error?: { message?: string } };
  if (!driveRes.ok || !driveJson.id) {
    throw new Error(`Drive folder access error: ${driveJson.error?.message || driveRes.status}`);
  }

  const sheetRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cfg.spreadsheetId)}?fields=properties.title`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const sheetJson = (await sheetRes.json()) as { properties?: { title?: string }; error?: { message?: string } };
  if (!sheetRes.ok || !sheetJson.properties) {
    throw new Error(`Google Sheet access error: ${sheetJson.error?.message || sheetRes.status}`);
  }

  return {
    ok: true,
    mode,
    message: `Connected via ${mode} to Drive "${driveJson.name}" and Sheet "${sheetJson.properties.title}".`,
    details: { folderName: driveJson.name, spreadsheetTitle: sheetJson.properties.title }
  };
}
