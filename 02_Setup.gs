function setupDemoData() {
  const manualSpreadsheetId = String(CONFIG.manualSpreadsheetId || '').trim();
  const activeSpreadsheet = manualSpreadsheetId ? null : SpreadsheetApp.getActiveSpreadsheet();
  const spreadsheet = manualSpreadsheetId
    ? SpreadsheetApp.openById(manualSpreadsheetId)
    : activeSpreadsheet || SpreadsheetApp.create('Q-Vibe Antrean Database');
  PropertiesService.getScriptProperties().setProperty(CONFIG.spreadsheetProperty, spreadsheet.getId());

  ensureDatabaseSchema_(spreadsheet, true);
  ensureDefaultData_(spreadsheet);

  return {
    spreadsheetId: spreadsheet.getId(),
    url: spreadsheet.getUrl(),
    message: 'Database demo berhasil dibuat.'
  };
}

function ensureDefaultData_(spreadsheet) {
  const now = nowIso_();
  const tenants = readObjectsFromSpreadsheet_(spreadsheet, CONFIG.sheets.tenants);
  let tenant = tenants.find((row) => row.slug === 'bank-demo');

  if (!tenant) {
    tenant = {
      id: Utilities.getUuid(),
      companyName: 'Bank Demo Makassar',
      slug: 'bank-demo',
      timezone: CONFIG.timezone,
      logoUrl: '',
      primaryColor: '#4f46e5',
      accentColor: '#22d3ee',
      voiceTemplate: 'Nomor antrean {{queueNumber}}, menuju {{counterLabel}} {{counterNumber}}',
      createdAt: now
    };
    appendObjectToSpreadsheet_(spreadsheet, CONFIG.sheets.tenants, tenant);
  }

  const services = readObjectsFromSpreadsheet_(spreadsheet, CONFIG.sheets.services);
  const hasDefaultService = services.some((row) => row.tenantId === tenant.id && row.prefix === 'A');
  if (!hasDefaultService) {
    appendObjectToSpreadsheet_(spreadsheet, CONFIG.sheets.services, {
      id: Utilities.getUuid(),
      tenantId: tenant.id,
      prefix: 'A',
      displayName: 'Teller',
      isActive: true,
      createdAt: now
    });
  }

  const counters = readObjectsFromSpreadsheet_(spreadsheet, CONFIG.sheets.counters);
  const hasDefaultCounter = counters.some((row) => row.tenantId === tenant.id && Number(row.counterNumber) === 1);
  if (!hasDefaultCounter) {
    appendObjectToSpreadsheet_(spreadsheet, CONFIG.sheets.counters, {
      id: Utilities.getUuid(),
      tenantId: tenant.id,
      counterLabel: 'Loket',
      counterNumber: 1,
      isActive: true,
      createdAt: now
    });
  }
}

function readObjectsFromSpreadsheet_(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];

  const values = sheet.getDataRange().getValues();
  const headers = values[0] || [];
  return values.slice(1).filter((row) => row.some((cell) => cell !== '')).map((row) => {
    const object = {};
    headers.forEach((header, index) => {
      object[header] = row[index];
    });
    return object;
  });
}

function appendObjectToSpreadsheet_(spreadsheet, sheetName, object) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  const headers = HEADERS[sheetName];
  sheet.appendRow(headers.map((header) => object[header] !== undefined ? object[header] : ''));
}

function getOrCreateSheetInSpreadsheet_(spreadsheet, sheetName) {
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (sheet) return sheet;

  try {
    sheet = spreadsheet.insertSheet(sheetName);
  } catch (error) {
    sheet = spreadsheet.getSheetByName(sheetName);
    if (!sheet) throw error;
  }

  return sheet;
}

function ensureDatabaseSchema_(spreadsheet, resetData) {
  Object.keys(HEADERS).forEach((sheetName) => {
    const sheet = getOrCreateSheetInSpreadsheet_(spreadsheet, sheetName);
    if (resetData) {
      sheet.clear();
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS[sheetName]);
      sheet.setFrozenRows(1);
      return;
    }

    const headerRange = sheet.getRange(1, 1, 1, HEADERS[sheetName].length);
    const existingHeaders = headerRange.getValues()[0];
    const missingOrDifferent = HEADERS[sheetName].some((header, index) => existingHeaders[index] !== header);
    if (missingOrDifferent) {
      headerRange.setValues([HEADERS[sheetName]]);
      sheet.setFrozenRows(1);
    }
  });
}
