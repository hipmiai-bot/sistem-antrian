let QVIBE_SPREADSHEET_CACHE_ = null;
let QVIBE_SHEET_CACHE_ = {};
let QVIBE_SCHEMA_READY_ = false;

function getTenantBySlug_(slug) {
  ensureSpreadsheet_();
  const tenants = getTable_(CONFIG.sheets.tenants).rows;
  const requestedSlug = String(slug || '').trim();
  const matches = tenants.filter((row) => normalizeKey_(row.slug) === requestedSlug);
  const fallbackMatches = requestedSlug === 'bank-demo'
    ? []
    : tenants.filter((row) => normalizeKey_(row.slug) === 'bank-demo');
  const tenant = selectTenantCandidate_(matches.length ? matches : fallbackMatches.length ? fallbackMatches : tenants);

  if (!tenant) {
    throw new Error('Tenant belum tersedia. Cek sheet Tenants atau jalankan setupDemoData.');
  }

  return tenant;
}

function getTenantById_(tenantId) {
  const id = normalizeKey_(tenantId);
  return getTable_(CONFIG.sheets.tenants).rows.find((row) => normalizeKey_(row.id) === id) || null;
}

function selectTenantCandidate_(tenants) {
  if (!tenants.length) return null;
  if (tenants.length === 1) return tenants[0];

  const today = dateKey_(CONFIG.timezone);
  const queues = getTable_(CONFIG.sheets.queues).rows;
  const services = getTable_(CONFIG.sheets.services).rows;
  const counters = getTable_(CONFIG.sheets.counters).rows;

  return tenants
    .map((tenant, index) => {
      const tenantQueues = queues.filter((row) => normalizeKey_(row.tenantId) === normalizeKey_(tenant.id));
      const activeToday = tenantQueues.filter((row) =>
        queueMatchesDate_(row, today, tenant.timezone) &&
        ['WAITING', 'CALLING'].indexOf(normalizeStatus_(row.status)) >= 0
      ).length;
      const activeServices = services.filter((row) => normalizeKey_(row.tenantId) === normalizeKey_(tenant.id) && parseBoolean_(row.isActive)).length;
      const activeCounters = counters.filter((row) => normalizeKey_(row.tenantId) === normalizeKey_(tenant.id) && parseBoolean_(row.isActive)).length;
      const createdAt = new Date(tenant.createdAt || 0).getTime() || 0;

      return {
        tenant: tenant,
        score: (activeToday * 1000000) + (tenantQueues.length * 10000) + (activeServices * 1000) + (activeCounters * 100) + index,
        createdAt: createdAt
      };
    })
    .sort((a, b) => (b.score - a.score) || (b.createdAt - a.createdAt))[0]
    .tenant;
}

function listServices_(tenantId) {
  let services = getActiveServices_(tenantId);
  if (services.length) return services.slice(0, 1);

  appendObject_(CONFIG.sheets.services, {
    id: Utilities.getUuid(),
    tenantId: tenantId,
    prefix: 'A',
    displayName: 'Teller',
    isActive: true,
    createdAt: nowIso_()
  });

  services = getActiveServices_(tenantId);
  return services.slice(0, 1);
}

function getActiveServices_(tenantId) {
  const id = normalizeKey_(tenantId);
  return getTable_(CONFIG.sheets.services).rows
    .filter((row) => normalizeKey_(row.tenantId) === id && parseBoolean_(row.isActive))
    .map((row) => Object.assign({}, row, { isActive: parseBoolean_(row.isActive) }));
}

function listCounters_(tenantId) {
  let counters = getActiveCounters_(tenantId);
  if (counters.length) return counters.slice(0, 1);

  appendObject_(CONFIG.sheets.counters, {
    id: Utilities.getUuid(),
    tenantId: tenantId,
    counterLabel: 'Loket',
    counterNumber: 1,
    isActive: true,
    createdAt: nowIso_()
  });

  counters = getActiveCounters_(tenantId);
  return counters.slice(0, 1);
}

function getActiveCounters_(tenantId) {
  const id = normalizeKey_(tenantId);
  return getTable_(CONFIG.sheets.counters).rows
    .filter((row) => normalizeKey_(row.tenantId) === id && parseBoolean_(row.isActive))
    .map((row) => Object.assign({}, row, { isActive: parseBoolean_(row.isActive) }));
}

function listQueues_(tenantId) {
  const id = normalizeKey_(tenantId);
  return getTable_(CONFIG.sheets.queues).rows.filter((row) => normalizeKey_(row.tenantId) === id);
}

function listMonitorVideos_(tenantId) {
  const id = normalizeKey_(tenantId);
  return getTable_(CONFIG.sheets.monitorVideos).rows
    .filter((row) => normalizeKey_(row.tenantId) === id && parseBoolean_(row.isActive))
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
    .map((row) => ({
      id: row.id,
      youtubeId: row.youtubeId,
      url: row.url,
      sortOrder: Number(row.sortOrder || 0)
    }));
}

function replaceMonitorVideos_(tenantId, videos) {
  const table = getTable_(CONFIG.sheets.monitorVideos);
  const sheet = getSheet_(CONFIG.sheets.monitorVideos);
  table.rows
    .filter((row) => row.tenantId === tenantId)
    .map((row) => row._rowNumber)
    .sort((a, b) => b - a)
    .forEach((rowNumber) => sheet.deleteRow(rowNumber));

  videos.forEach((video, index) => {
    appendObject_(CONFIG.sheets.monitorVideos, {
      id: Utilities.getUuid(),
      tenantId: tenantId,
      youtubeId: video.youtubeId,
      url: video.url,
      sortOrder: index + 1,
      isActive: true,
      createdAt: nowIso_()
    });
  });

  SpreadsheetApp.flush();
}

function getMonitorSettings_(tenant) {
  const row = getTable_(CONFIG.sheets.monitorSettings).rows.find((item) => item.tenantId === tenant.id) || {};
  return {
    displayName: row.displayName || tenant.companyName,
    subtitle: row.subtitle || 'Monitor Antrean',
    rightLabel: row.rightLabel || 'Live Display',
    logoText: row.logoText || 'Q'
  };
}

function saveMonitorSettings_(tenant, settings) {
  const table = getTable_(CONFIG.sheets.monitorSettings);
  const existing = table.rows.find((row) => row.tenantId === tenant.id);
  const data = {
    tenantId: tenant.id,
    displayName: settings.displayName || tenant.companyName,
    subtitle: settings.subtitle || 'Monitor Antrean',
    rightLabel: settings.rightLabel || 'Live Display',
    logoText: settings.logoText || 'Q',
    updatedAt: nowIso_()
  };

  if (existing) {
    updateObject_(CONFIG.sheets.monitorSettings, existing._rowNumber, data);
    return data;
  }

  appendObject_(CONFIG.sheets.monitorSettings, data);
  return data;
}

function ensureSpreadsheet_() {
  if (QVIBE_SPREADSHEET_CACHE_) {
    return QVIBE_SPREADSHEET_CACHE_;
  }

  let id = String(CONFIG.manualSpreadsheetId || '').trim();
  if (id) {
    PropertiesService.getScriptProperties().setProperty(CONFIG.spreadsheetProperty, id);
  }

  if (!id) {
    id = PropertiesService.getScriptProperties().getProperty(CONFIG.spreadsheetProperty);
  }

  if (!id) {
    const activeSpreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    if (activeSpreadsheet) {
      id = activeSpreadsheet.getId();
      PropertiesService.getScriptProperties().setProperty(CONFIG.spreadsheetProperty, id);
    }
  }

  if (!id) {
    const setup = setupDemoData();
    id = setup.spreadsheetId;
  }

  const spreadsheet = SpreadsheetApp.openById(id);
  QVIBE_SPREADSHEET_CACHE_ = spreadsheet;

  if (!QVIBE_SCHEMA_READY_) {
    QVIBE_SCHEMA_READY_ = true;
    ensureDatabaseSchema_(spreadsheet, false);
    ensureDefaultData_(spreadsheet);
  }

  return spreadsheet;
}

function getSheet_(sheetName) {
  if (QVIBE_SHEET_CACHE_[sheetName]) {
    return QVIBE_SHEET_CACHE_[sheetName];
  }

  const spreadsheet = ensureSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    const headers = HEADERS[sheetName];
    if (headers) {
      sheet = spreadsheet.insertSheet(sheetName);
      sheet.appendRow(headers);
      sheet.setFrozenRows(1);
    } else {
      throw new Error('Sheet "' + sheetName + '" tidak ditemukan.');
    }
  }

  QVIBE_SHEET_CACHE_[sheetName] = sheet;
  return sheet;
}

function getTable_(sheetName) {
  const sheet = getSheet_(sheetName);
  const values = sheet.getDataRange().getValues();
  const headers = values[0] || [];
  const rows = values.slice(1).filter((row) => row.some((cell) => cell !== '')).map((row, index) => {
    const object = { _rowNumber: index + 2 };
    headers.forEach((header, cellIndex) => {
      object[header] = row[cellIndex];
    });
    return object;
  });

  return { headers: headers, rows: rows };
}

function appendObject_(sheetName, object) {
  const sheet = getSheet_(sheetName);
  const headers = HEADERS[sheetName] || getTable_(sheetName).headers;
  sheet.appendRow(headers.map((header) => object[header] !== undefined ? object[header] : ''));
  SpreadsheetApp.flush();
}

function updateObject_(sheetName, rowNumber, values) {
  const table = getTable_(sheetName);
  const sheet = getSheet_(sheetName);
  Object.keys(values).forEach((key) => {
    const columnIndex = table.headers.indexOf(key);
    if (columnIndex >= 0) {
      sheet.getRange(rowNumber, columnIndex + 1).setValue(values[key]);
    }
  });
  SpreadsheetApp.flush();
}

function writeDiagnosticRow_(spreadsheet) {
  const sheetName = 'Diagnostics';
  const sheet = getOrCreateSheetInSpreadsheet_(spreadsheet, sheetName);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['checkedAt', 'message']);
  }

  const checkedAt = nowIso_();
  sheet.appendRow([checkedAt, 'Google Sheets write test OK']);

  return {
    ok: true,
    sheetName: sheetName,
    row: sheet.getLastRow(),
    checkedAt: checkedAt
  };
}
