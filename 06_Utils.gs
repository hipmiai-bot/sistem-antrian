function getTenantVoiceText_(queue, service, counter) {
  return 'Nomor antrean ' + spellQueueNumber_(queue.queueNumber) +
    '. Silakan menuju ' + counter.counterLabel + ' ' + spellDigits_(counter.counterNumber) +
    '. Layanan ' + service.displayName + '.';
}

function spellQueueNumber_(queueNumber) {
  const parts = String(queueNumber || '').split('-');
  if (parts.length < 2) {
    return String(queueNumber || '');
  }

  return parts[0] + ' ' + spellDigits_(parts[1]);
}

function spellDigits_(value) {
  const words = {
    '0': 'nol',
    '1': 'satu',
    '2': 'dua',
    '3': 'tiga',
    '4': 'empat',
    '5': 'lima',
    '6': 'enam',
    '7': 'tujuh',
    '8': 'delapan',
    '9': 'sembilan'
  };

  return String(value || '').split('').map((digit) => words[digit] || digit).join(' ');
}

function dateKey_(timezone) {
  return Utilities.formatDate(new Date(), timezone || CONFIG.timezone, 'yyyy-MM-dd');
}

function normalizeDateKey_(value, timezone) {
  if (!value) return '';
  if (Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, timezone || CONFIG.timezone, 'yyyy-MM-dd');
  }

  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    return text.slice(0, 10);
  }

  const parsed = new Date(text);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, timezone || CONFIG.timezone, 'yyyy-MM-dd');
  }

  return text;
}

function queueMatchesDate_(queue, dateKey, timezone) {
  return normalizeDateKey_(queue.dateKey, timezone) === dateKey ||
    normalizeDateKey_(queue.createdAt, timezone) === dateKey;
}

function normalizeStatus_(status) {
  return String(status || '').trim().toUpperCase();
}

function normalizeKey_(value) {
  return String(value == null ? '' : value).trim();
}

function summarizeQueues_(tenant) {
  const today = dateKey_(tenant.timezone);
  const summary = {
    today: today,
    todayWaiting: 0,
    todayCalling: 0,
    allWaiting: 0,
    allCalling: 0,
    allServed: 0,
    allSkipped: 0
  };

  listQueues_(tenant.id).forEach((queue) => {
    const status = normalizeStatus_(queue.status);
    const isToday = queueMatchesDate_(queue, today, tenant.timezone);
    if (status === 'WAITING') summary.allWaiting += 1;
    if (status === 'CALLING') summary.allCalling += 1;
    if (status === 'SERVED') summary.allServed += 1;
    if (status === 'SKIPPED') summary.allSkipped += 1;
    if (isToday && status === 'WAITING') summary.todayWaiting += 1;
    if (isToday && status === 'CALLING') summary.todayCalling += 1;
  });

  return summary;
}

function parseYouTubeVideos_(rawText) {
  const seen = {};
  return String(rawText || '')
    .split(/[\r\n,]+/)
    .map((line) => line.trim())
    .filter((line) => line)
    .map((line) => ({
      youtubeId: extractYouTubeId_(line),
      url: line
    }))
    .filter((video) => video.youtubeId)
    .filter((video) => {
      if (seen[video.youtubeId]) return false;
      seen[video.youtubeId] = true;
      return true;
    })
    .slice(0, 20);
}

function extractYouTubeId_(value) {
  const source = String(value || '').trim();
  const direct = source.match(/^[a-zA-Z0-9_-]{11}$/);
  if (direct) return source;

  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/i,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/i,
    /\/embed\/([a-zA-Z0-9_-]{11})/i,
    /\/shorts\/([a-zA-Z0-9_-]{11})/i,
    /\/live\/([a-zA-Z0-9_-]{11})/i,
    /\/v\/([a-zA-Z0-9_-]{11})/i
  ];

  for (let index = 0; index < patterns.length; index += 1) {
    const match = source.match(patterns[index]);
    if (match) return match[1];
  }

  return '';
}

function nowIso_() {
  return Utilities.formatDate(new Date(), CONFIG.timezone, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function getNextDailySequence_(tenantId, serviceId, dateKey, maxSheetSequence) {
  const key = dailySequenceKey_(tenantId, serviceId, dateKey);
  const properties = PropertiesService.getScriptProperties();
  const storedSequence = Number(properties.getProperty(key) || 0);
  const nextSequence = Math.max(storedSequence, Number(maxSheetSequence || 0)) + 1;
  properties.setProperty(key, String(nextSequence));
  return nextSequence;
}

function resetDailySequences_(tenantId, dateKey) {
  const properties = PropertiesService.getScriptProperties();
  listServices_(tenantId).forEach((service) => {
    properties.deleteProperty(dailySequenceKey_(tenantId, service.id, dateKey));
  });
}

function dailySequenceKey_(tenantId, serviceId, dateKey) {
  return ['Q_VIBE_SEQUENCE', tenantId, serviceId, dateKey].join(':');
}

function parseBoolean_(value) {
  return value === true || String(value).toLowerCase() === 'true';
}
