function closeQueue_(slug, queueId, status) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const tenant = getTenantBySlug_(slug);
    const table = getTable_(CONFIG.sheets.queues);
    const queue = table.rows.find((item) => item.tenantId === tenant.id && item.id === queueId);
    if (!queue) {
      throw new Error('Nomor antrean tidak ditemukan.');
    }

    const update = {
      status: status,
      servedAt: status === 'SERVED' ? nowIso_() : queue.servedAt,
      skippedAt: status === 'SKIPPED' ? nowIso_() : queue.skippedAt
    };

    updateObject_(CONFIG.sheets.queues, queue._rowNumber, update);
    return {
      closed: Object.assign({}, queue, update),
      monitor: buildMonitorState_(tenant)
    };
  } finally {
    lock.releaseLock();
  }
}

function buildMonitorState_(tenant) {
  const today = dateKey_(tenant.timezone);
  const services = listServices_(tenant.id);
  const counters = listCounters_(tenant.id);
  const allQueues = listQueues_(tenant.id);
  const queues = allQueues.filter((queue) => queueMatchesDate_(queue, today, tenant.timezone));

  const activeCalls = queues
    .filter((queue) => normalizeStatus_(queue.status) === 'CALLING')
    .sort((a, b) => new Date(b.calledAt || b.createdAt).getTime() - new Date(a.calledAt || a.createdAt).getTime())
    .slice(0, 8)
    .map((queue) => decorateQueue_(
      queue,
      services.find((service) => service.id === queue.serviceId),
      counters.find((counter) => counter.id === queue.counterId)
    ));

  const waiting = queues
    .filter((queue) => normalizeStatus_(queue.status) === 'WAITING')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((queue) => decorateQueue_(queue, services.find((service) => service.id === queue.serviceId), null));

  const state = {
    tenant: {
      id: String(tenant.id || ''),
      companyName: String(tenant.companyName || ''),
      slug: String(tenant.slug || ''),
      timezone: String(tenant.timezone || '')
    },
    dateKey: today,
    activeCalls: activeCalls,
    waiting: waiting,
    totals: {
      waiting: waiting.length,
      calling: activeCalls.length,
      served: queues.filter((queue) => normalizeStatus_(queue.status) === 'SERVED').length,
      skipped: queues.filter((queue) => normalizeStatus_(queue.status) === 'SKIPPED').length
    },
    monitorVideos: listMonitorVideos_(tenant.id),
    monitorSettings: getMonitorSettings_(tenant),
    updatedAt: nowIso_()
  };

  // Pastikan seluruh objek aman untuk serialisasi google.script.run
  // (mengubah Date menjadi string ISO dan membuang nilai non-serializable).
  return JSON.parse(JSON.stringify(state));
}

function decorateQueue_(queue, service, counter) {
  return {
    id: String(queue.id || ''),
    serviceId: String(queue.serviceId || ''),
    counterId: String(queue.counterId || ''),
    queueNumber: String(queue.queueNumber || ''),
    sequence: Number(queue.sequence || 0),
    status: String(queue.status || ''),
    serviceName: service ? String(service.displayName || '') : '',
    servicePrefix: service ? String(service.prefix || '') : '',
    counterLabel: counter ? String(counter.counterLabel || '') : '',
    counterNumber: counter ? String(counter.counterNumber || '') : '',
    createdAt: String(queue.createdAt || ''),
    dateKey: String(queue.dateKey || ''),
    calledAt: String(queue.calledAt || ''),
    speechText: counter
      ? getTenantVoiceText_(queue, service, counter)
      : ''
  };
}
