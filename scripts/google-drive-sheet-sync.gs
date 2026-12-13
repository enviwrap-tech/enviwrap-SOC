// Deploy this script at https://script.google.com -> New project
// Click Deploy -> New deployment -> Type: Web app -> Execute as: Me -> Who has access: Anyone
// Paste the resulting /exec Web App URL into ENVIWRAP -> Reports Centre -> Configure Sync (or GOOGLE_APPS_SCRIPT_WEBHOOK_URL in .env)

const FOLDER_ID = '1TXJ4bEjyoGn_zHe5fI_0zxtB3kJICh8J';
const SPREADSHEET_ID = '19VqgKjNO-A435wh8L_fTb3k_yjAV1zO-P4xbEmrICvQ';
const SHEET_NAME = 'Sheet1';

const HEADERS = [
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

function ensureHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length)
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

    const row = (body.rowValues || []).map(function (v) { return v; });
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
}
