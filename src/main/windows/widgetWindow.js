const path = require('path');
const { BrowserWindow } = require('electron');

function createWidgetWindow() {
  const win = new BrowserWindow({
    width: 420,
    height: 160,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, '..', '..', 'preload', 'widgetPreload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile(path.join(__dirname, '..', '..', 'renderer', 'widget', 'index.html'));

  return win;
}

module.exports = { createWidgetWindow };
