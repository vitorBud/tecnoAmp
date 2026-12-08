import path from 'node:path';
import { app, BrowserWindow, session } from 'electron';
import { createPlatformAdapter } from './adapters/platform/PlatformAdapter';
import { KatanaUsbAdapter } from './adapters/usb/KatanaUsbAdapter';
import { TankBUsbAdapter } from './adapters/usb/TankBUsbAdapter';
import { registerIpcHandlers } from './ipc/registerHandlers';
import { BackupService } from './services/backupService';
import { ValidationStore } from './services/validationStore';

let mainWindow: BrowserWindow | null = null;

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1080,
    minHeight: 720,
    title: 'TecnoAmp Bass Studio',
    backgroundColor: '#0e1116',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const isDev =
    !app.isPackaged &&
    (process.argv.includes('--dev') || Boolean(process.env.VITE_DEV_SERVER_URL));
  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
  if (isDev) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => event.preventDefault());

  win.on('closed', () => {
    mainWindow = null;
  });

  return win;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    // Permite acesso WebMIDI + SysEx apenas quando o usuário habilita a trava por SO
    session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
      return permission === 'midi' && _webContents === mainWindow?.webContents;
    });
    session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
      callback(permission === 'midi' && _webContents === mainWindow?.webContents);
    });

    const userDataDir = app.getPath('userData');
    const platformAdapter = createPlatformAdapter();
    const validationStore = new ValidationStore(userDataDir);
    const backupService = new BackupService(userDataDir);

    const usbAdapters = {
      'katana-110-bass': new KatanaUsbAdapter(platformAdapter),
      'mvave-tank-b': new TankBUsbAdapter(platformAdapter),
    };

    registerIpcHandlers({
      getWindow: () => mainWindow,
      platformAdapter,
      usbAdapters,
      backupService,
      validationStore,
    });

    mainWindow = createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
