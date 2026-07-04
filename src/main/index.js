const { app } = require('electron');

const { createWidgetWindow } = require('./windows/widgetWindow');
const { createControlPanelWindow } = require('./windows/controlPanelWindow');
const { registerIpcHandlers } = require('./ipc/ipcHandlers');
const { ensureYtDlpBinary } = require('./services/ytDlpBinary');

let widgetWindow = null;
let controlPanelWindow = null;

app.whenReady().then(async () => {
  widgetWindow = createWidgetWindow();
  controlPanelWindow = createControlPanelWindow();

  registerIpcHandlers({
    getWidgetWindow: () => widgetWindow,
    getControlPanelWindow: () => controlPanelWindow,
  });

  widgetWindow.on('closed', () => {
    widgetWindow = null;
    app.quit();
  });
  controlPanelWindow.on('closed', () => {
    controlPanelWindow = null;
  });

  try {
    await ensureYtDlpBinary();
  } catch (err) {
    console.error('Failed to prepare yt-dlp binary:', err.message);
  }
});

app.on('window-all-closed', () => {
  app.quit();
});
