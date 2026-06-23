function getBootstrap(slug) {
  const tenant = getTenantBySlug_(slug);
  const services = listServices_(tenant.id);
  const counters = listCounters_(tenant.id);
  const monitor = buildMonitorState_(tenant);

  return {
    tenant: tenant,
    services: services,
    counters: counters,
    monitor: monitor
  };
}

function createTicket(slug, serviceId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const tenant = getTenantBySlug_(slug);
    const services = listServices_(tenant.id);
    const service = services.find((item) => item.id === serviceId && item.isActive) || services[0];
    if (!service) {
      throw new Error('Layanan Teller belum tersedia. Cek sheet Services atau jalankan setupDemoData.');
    }

    const today = dateKey_(tenant.timezone);
    const queues = listQueues_(tenant.id).filter((queue) => queueMatchesDate_(queue, today, tenant.timezone) && queue.serviceId === service.id);
    const maxSheetSequence = queues.reduce((max, queue) => Math.max(max, Number(queue.sequence || 0)), 0);
    const nextSequence = getNextDailySequence_(tenant.id, service.id, today, maxSheetSequence);
    const queueNumber = service.prefix + '-' + String(nextSequence).padStart(3, '0');
    const waitingAhead = queues.filter((queue) => normalizeStatus_(queue.status) === 'WAITING').length;
    const now = nowIso_();

    const queue = {
      id: Utilities.getUuid(),
      tenantId: tenant.id,
      serviceId: service.id,
      queueNumber: queueNumber,
      sequence: nextSequence,
      status: 'WAITING',
      counterId: '',
      createdAt: now,
      calledAt: '',
      servedAt: '',
      skippedAt: '',
      dateKey: today
    };

    appendObject_(CONFIG.sheets.queues, queue);

    return {
      ticket: decorateQueue_(queue, service, null),
      waitingAhead: waitingAhead,
      printedAt: now
    };
  } finally {
    lock.releaseLock();
  }
}

function operatorNext(slug, counterId, serviceId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const tenant = getTenantBySlug_(slug);
    const services = listServices_(tenant.id);
    const counters = listCounters_(tenant.id);
    const service = services.find((item) => item.id === serviceId) || services[0];
    const counter = counters.find((item) => item.id === counterId) || counters[0];
    if (!service || !counter) {
      throw new Error('Loket atau layanan belum tersedia. Cek sheet Services dan Counters atau jalankan setupDemoData.');
    }

    const today = dateKey_(tenant.timezone);
    const table = getTable_(CONFIG.sheets.queues);
    const tenantId = normalizeKey_(tenant.id);
    const counterIdKey = normalizeKey_(counter.id);
    const activeForCounter = table.rows
      .filter((row) => normalizeKey_(row.tenantId) === tenantId && normalizeKey_(row.counterId) === counterIdKey && normalizeStatus_(row.status) === 'CALLING' && queueMatchesDate_(row, today, tenant.timezone))
      .sort((a, b) => new Date(b.calledAt || b.createdAt).getTime() - new Date(a.calledAt || a.createdAt).getTime())[0];

    if (activeForCounter) {
      updateObject_(CONFIG.sheets.queues, activeForCounter._rowNumber, {
        status: 'SERVED',
        servedAt: nowIso_()
      });
    }

    let waitingRows = table.rows
      .filter((row) => normalizeKey_(row.tenantId) === tenantId && normalizeStatus_(row.status) === 'WAITING' && queueMatchesDate_(row, today, tenant.timezone))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    if (!waitingRows.length) {
      waitingRows = table.rows
        .filter((row) => normalizeStatus_(row.status) === 'WAITING' && queueMatchesDate_(row, today, tenant.timezone))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }

    const match = waitingRows.find((row) => row.serviceId === service.id) || waitingRows[0];

    if (!match) {
      return {
        current: null,
        message: activeForCounter ? 'Nomor sebelumnya selesai. Belum ada antrean menunggu.' : 'Belum ada antrean menunggu.',
        monitor: buildMonitorState_(tenant)
      };
    }

    const effectiveTenant = normalizeKey_(match.tenantId) === tenantId
      ? tenant
      : getTenantById_(match.tenantId) || tenant;
    const effectiveServices = normalizeKey_(effectiveTenant.id) === tenantId ? services : listServices_(effectiveTenant.id);
    const effectiveCounters = normalizeKey_(effectiveTenant.id) === tenantId ? counters : listCounters_(effectiveTenant.id);
    const matchedService = effectiveServices.find((item) => normalizeKey_(item.id) === normalizeKey_(match.serviceId)) || effectiveServices[0] || service;
    const matchedCounter = effectiveCounters.find((item) => normalizeKey_(item.id) === normalizeKey_(counter.id)) || effectiveCounters[0] || counter;
    const calledAt = nowIso_();
    updateObject_(CONFIG.sheets.queues, match._rowNumber, {
      status: 'CALLING',
      counterId: matchedCounter.id,
      calledAt: calledAt
    });

    const updated = Object.assign({}, match, {
      status: 'CALLING',
      counterId: matchedCounter.id,
      calledAt: calledAt
    });

    return {
      current: decorateQueue_(updated, matchedService, matchedCounter),
      monitor: buildMonitorState_(effectiveTenant)
    };
  } finally {
    lock.releaseLock();
  }
}

function operatorRecall(slug, queueId, counterId) {
  const tenant = getTenantBySlug_(slug);
  const queue = listQueues_(tenant.id).find((item) => item.id === queueId);
  if (!queue) {
    throw new Error('Nomor antrean tidak ditemukan.');
  }

  const counter = listCounters_(tenant.id).find((item) => item.id === counterId || item.id === queue.counterId);
  const service = listServices_(tenant.id).find((item) => item.id === queue.serviceId);
  if (!counter || !service) {
    throw new Error('Data panggilan tidak lengkap.');
  }

  return {
    current: decorateQueue_(queue, service, counter),
    monitor: buildMonitorState_(tenant)
  };
}

function operatorFinish(slug, queueId) {
  return closeQueue_(slug, queueId, 'SERVED');
}

function getMonitorState(slug) {
  const tenant = getTenantBySlug_(slug);
  return buildMonitorState_(tenant);
}

function saveMonitorVideos(slug, rawText) {
  const tenant = getTenantBySlug_(slug);
  const rawValue = String(rawText || '');
  const videos = parseYouTubeVideos_(rawText);
  if (rawValue.trim() && !videos.length) {
    throw new Error('Tidak ada link YouTube valid. Masukkan link video/shorts/live atau ID video, bukan link playlist/channel.');
  }

  replaceMonitorVideos_(tenant.id, videos);

  return {
    saved: videos.length,
    monitor: buildMonitorState_(tenant),
    videos: videos
  };
}

function saveMonitorSettings(slug, settings) {
  const tenant = getTenantBySlug_(slug);
  const saved = saveMonitorSettings_(tenant, {
    displayName: settings && settings.displayName,
    subtitle: settings && settings.subtitle,
    rightLabel: settings && settings.rightLabel,
    logoText: settings && settings.logoText
  });

  return {
    settings: saved,
    monitor: buildMonitorState_(tenant)
  };
}

function resetToday(slug) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const tenant = getTenantBySlug_(slug);
    const today = dateKey_(tenant.timezone);
    const table = getTable_(CONFIG.sheets.queues);
    const rowsToDelete = table.rows
      .filter((row) => row.tenantId === tenant.id && queueMatchesDate_(row, today, tenant.timezone))
      .map((row) => row._rowNumber)
      .sort((a, b) => b - a);

    const sheet = getSheet_(CONFIG.sheets.queues);
    rowsToDelete.forEach((rowNumber) => sheet.deleteRow(rowNumber));
    resetDailySequences_(tenant.id, today);

    return {
      deleted: rowsToDelete.length,
      monitor: buildMonitorState_(tenant)
    };
  } finally {
    lock.releaseLock();
  }
}

function getSystemHealth(slug) {
  const result = {
    ok: false,
    checkedAt: nowIso_(),
    scriptTimeZone: CONFIG.timezone,
    spreadsheetPropertyKey: CONFIG.spreadsheetProperty,
    spreadsheetId: '',
    spreadsheetUrl: '',
    sheets: {},
    writeTest: null,
    tenant: null,
    error: ''
  };

  try {
    const spreadsheet = ensureSpreadsheet_();
    result.spreadsheetId = spreadsheet.getId();
    result.spreadsheetUrl = spreadsheet.getUrl();

    Object.keys(CONFIG.sheets).forEach((key) => {
      const sheetName = CONFIG.sheets[key];
      const sheet = spreadsheet.getSheetByName(sheetName);
      result.sheets[sheetName] = {
        exists: !!sheet,
        rows: sheet ? Math.max(sheet.getLastRow() - 1, 0) : 0
      };
    });

    const tenant = getTenantBySlug_(slug);
    result.tenant = {
      id: tenant.id,
      companyName: tenant.companyName,
      slug: tenant.slug
    };

    const allQueues = listQueues_(tenant.id);

    result.data = {
      services: listServices_(tenant.id).length,
      counters: listCounters_(tenant.id).length,
      queues: allQueues.length,
      queueSummary: summarizeQueues_(tenant)
    };

    result.writeTest = writeDiagnosticRow_(spreadsheet);
    result.ok = true;
  } catch (error) {
    result.error = error && error.message ? error.message : String(error);
  }

  return result;
}
