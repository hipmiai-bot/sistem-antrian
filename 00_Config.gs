const CONFIG = {
  timezone: 'Asia/Makassar',
  spreadsheetProperty: 'SPREADSHEET_ID',

  // Isi dengan ID Google Sheet jika ingin memakai spreadsheet tertentu.
  // Jika dikosongkan, sistem akan membuat spreadsheet baru secara otomatis
  // saat pertama kali diakses dan menyimpan ID-nya di Script Properties.
  // Contoh: '1ABCDEFxxxxxxx'
  manualSpreadsheetId: '1LCAxwgIN5VSaBoPJ39beglPJkyRm-iM8Z5makAeA5oU',

  sheets: {
    tenants: 'Tenants',
    services: 'Services',
    counters: 'Counters',
    queues: 'Queues',
    monitorVideos: 'MonitorVideos',
    monitorSettings: 'MonitorSettings'
  }
};

const HEADERS = {
  Tenants: ['id', 'companyName', 'slug', 'timezone', 'logoUrl', 'primaryColor', 'accentColor', 'voiceTemplate', 'createdAt'],
  Services: ['id', 'tenantId', 'prefix', 'displayName', 'isActive', 'createdAt'],
  Counters: ['id', 'tenantId', 'counterLabel', 'counterNumber', 'isActive', 'createdAt'],
  Queues: ['id', 'tenantId', 'serviceId', 'queueNumber', 'sequence', 'status', 'counterId', 'createdAt', 'calledAt', 'servedAt', 'skippedAt', 'dateKey'],
  MonitorVideos: ['id', 'tenantId', 'youtubeId', 'url', 'sortOrder', 'isActive', 'createdAt'],
  MonitorSettings: ['tenantId', 'displayName', 'subtitle', 'rightLabel', 'logoText', 'updatedAt']
};
