const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const { createDb } = require('./services/db');
const { makeStore } = require('./services/store');

let store;

function createWindow() {
  const win = new BrowserWindow({
    width: 1500,
    height: 920,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

function registerIpc() {
  ipcMain.handle('projects:list', () => store.getProjects());
  ipcMain.handle('projects:add', (_e, payload) => store.addProject(payload));
  ipcMain.handle('projects:update', (_e, payload) => store.updateProject(payload));

  ipcMain.handle('finance:list', () => store.getFinance());
  ipcMain.handle('finance:add', (_e, payload) => store.addFinance(payload));

  ipcMain.handle('farm:cattle:list', () => store.getCattle());
  ipcMain.handle('farm:cattle:add', (_e, payload) => store.addCattle(payload));

  ipcMain.handle('farm:fish:list', () => store.getFish());
  ipcMain.handle('farm:fish:add', (_e, payload) => store.addFish(payload));

  ipcMain.handle('construction:list', () => store.getConstruction());
  ipcMain.handle('construction:add', (_e, payload) => store.addConstruction(payload));

  ipcMain.handle('shop:products:list', () => store.getProducts());
  ipcMain.handle('shop:products:add', (_e, payload) => store.addProduct(payload));

  ipcMain.handle('shop:sales:list', () => store.getSales());
  ipcMain.handle('shop:sales:add', (_e, payload) => store.addSale(payload));

  ipcMain.handle('dashboard:get', () => store.getDashboard());

  ipcMain.handle('backup:export', async () => {
    const result = await dialog.showSaveDialog({
      title: 'Export Backup',
      defaultPath: `life-manager-backup-${Date.now()}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });

    if (result.canceled || !result.filePath) return { ok: false };

    fs.writeFileSync(result.filePath, JSON.stringify(store.exportAll(), null, 2), 'utf-8');
    return { ok: true, filePath: result.filePath };
  });

  ipcMain.handle('backup:import', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Backup',
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });

    if (result.canceled || !result.filePaths?.[0]) return { ok: false };

    const raw = fs.readFileSync(result.filePaths[0], 'utf-8');
    store.importAll(JSON.parse(raw));
    return { ok: true, filePath: result.filePaths[0] };
  });
}

app.whenReady().then(() => {
  const db = createDb(app.getPath('userData'));
  store = makeStore(db);
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
