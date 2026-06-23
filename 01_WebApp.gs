function doGet(e) {
  return HtmlService
    .createHtmlOutputFromFile('Index')
    .setTitle('Q-Vibe Antrean')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
