import { contextBridge, ipcRenderer } from 'electron';
import type { TecnoAmpApi } from '../shared/types/ipc';

const api: TecnoAmpApi = {
  getPlatformInfo: (device) => ipcRenderer.invoke('tecnoamp:get-platform-info', device),
  generateTone: (profile) => ipcRenderer.invoke('tecnoamp:generate-tone', profile),
  inspectPayload: (req) => ipcRenderer.invoke('tecnoamp:inspect-payload', req),
  exportPresetFile: (req) => ipcRenderer.invoke('tecnoamp:export-preset-file', req),
  importOfficialFile: (device) => ipcRenderer.invoke('tecnoamp:import-official-file', device),
  mergeSlotAndExport: (req) => ipcRenderer.invoke('tecnoamp:merge-slot-and-export', req),
  listBackups: (device) => ipcRenderer.invoke('tecnoamp:list-backups', device),
  createBackupFromFile: (device) => ipcRenderer.invoke('tecnoamp:create-backup-from-file', device),
  createBackupFromKatanaTone: (tone, liveSetName) =>
    ipcRenderer.invoke('tecnoamp:create-backup-katana-tone', tone, liveSetName),
  createBackupFromTankBTone: (tone) =>
    ipcRenderer.invoke('tecnoamp:create-backup-tankb-tone', tone),
  restoreBackup: (backupId) => ipcRenderer.invoke('tecnoamp:restore-backup', backupId),
  revealInFileManager: (targetPath) => ipcRenderer.invoke('tecnoamp:reveal-path', targetPath),
  getUsbCapability: (device) => ipcRenderer.invoke('tecnoamp:get-usb-capability', device),
  applyViaUsb: (device, tone) => ipcRenderer.invoke('tecnoamp:apply-via-usb', device, tone),
  getValidationMatrix: () => ipcRenderer.invoke('tecnoamp:get-validation-matrix'),
  updateValidationRecord: (req) => ipcRenderer.invoke('tecnoamp:update-validation-record', req),
  exportValidationReport: () => ipcRenderer.invoke('tecnoamp:export-validation-report'),
};

contextBridge.exposeInMainWorld('tecnoAmp', api);
