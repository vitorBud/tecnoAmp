import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  dialog,
  ipcMain,
  type BrowserWindow,
  type OpenDialogOptions,
  type SaveDialogOptions,
} from 'electron';
import {
  encodeKatanaPresetToSysExFrames,
  formatSysExHex,
} from '../../shared/formats/katana-bass/sysexCodec';
import {
  mergePatchIntoTsl,
  parseKatanaTsl,
  serializeKatanaTsl,
  validateKatanaPreset,
} from '../../shared/formats/katana-bass/tslCodec';
import {
  mergeTankBSlot,
  describeTankB21Bytes,
  encodeTankB21Bytes,
  formatTankBHex,
  parseTankBFile,
  serializeTankBBundleJson,
  validateTankBPreset,
} from '../../shared/formats/tank-b/tankBCodec';
import { generateCanonicalBassTone } from '../../shared/generator/toneGenerator';
import type {
  BackupRestoreResponse,
  ExportPresetRequest,
  ExportPresetResponse,
  InspectPayloadRequest,
  InspectPayloadResponse,
  SlotMergeExportRequest,
  SlotMergeExportResponse,
  UpdateValidationRecordRequest,
} from '../../shared/types/ipc';
import type {
  CanonicalBassTone,
  ImportedPresetFile,
  InstrumentProfile,
  KatanaPresetParams,
  TankBPresetParams,
  TargetDeviceId,
} from '../../shared/types/tone';
import { renderValidationReportMarkdown } from '../../shared/validation/validationMatrix';
import type { PlatformAdapter } from '../adapters/platform/PlatformAdapter';
import type { UsbTransportAdapter } from '../adapters/usb/UsbTransportAdapter';
import type { BackupService } from '../services/backupService';
import type { ValidationStore } from '../services/validationStore';

interface HandlerDeps {
  getWindow: () => BrowserWindow | null;
  platformAdapter: PlatformAdapter;
  usbAdapters: Record<TargetDeviceId, UsbTransportAdapter>;
  backupService: BackupService;
  validationStore: ValidationStore;
}

function showSave(win: BrowserWindow | null, options: SaveDialogOptions) {
  return win ? dialog.showSaveDialog(win, options) : dialog.showSaveDialog(options);
}

function showOpen(win: BrowserWindow | null, options: OpenDialogOptions) {
  return win ? dialog.showOpenDialog(win, options) : dialog.showOpenDialog(options);
}

export function registerIpcHandlers(deps: HandlerDeps): void {
  const { getWindow, platformAdapter, usbAdapters, backupService, validationStore } = deps;
  const handle = (channel: string, listener: Parameters<typeof ipcMain.handle>[1]) => {
    ipcMain.handle(channel, (event, ...args) => {
      const win = getWindow();
      if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) {
        throw new Error('Origem IPC não autorizada.');
      }
      return listener(event, ...args);
    });
  };


  handle('tecnoamp:get-platform-info', async (_event, device: TargetDeviceId = 'katana-110-bass') => {
    return platformAdapter.getRuntimeInfo(device);
  });

  handle('tecnoamp:generate-tone', async (_event, profile: InstrumentProfile) => {
    return generateCanonicalBassTone(profile);
  });

  handle(
    'tecnoamp:inspect-payload',
    async (_event, req: InspectPayloadRequest): Promise<InspectPayloadResponse> => {
      if (req.device === 'katana-110-bass') {
        const validationErrors = validateKatanaPreset(req.tone.katana);
        const tslJsonPreview = serializeKatanaTsl(
          [req.tone.katana],
          `${req.tone.katana.name} LiveSet`
        );
        const sysexFramesHex = encodeKatanaPresetToSysExFrames(req.tone.katana).map(formatSysExHex);
        return {
          tslJsonPreview,
          sysexFramesHex,
          validationErrors,
        };
      }

      const validationErrors = validateTankBPreset(req.tone.tankB);
      const binary = encodeTankB21Bytes(req.tone.tankB);
      return {
        tankBBinaryHex: formatTankBHex(binary),
        tankBByteBreakdown: describeTankB21Bytes(req.tone.tankB),
        validationErrors,
      };
    }
  );

  handle(
    'tecnoamp:export-preset-file',
    async (_event, req: ExportPresetRequest): Promise<ExportPresetResponse> => {
      const win = getWindow();
      const defaultDir = platformAdapter.getDefaultPresetsDir(req.device);

      if (req.device === 'katana-110-bass') {
        const warnings = validateKatanaPreset(req.tone.katana);
        if (warnings.length) throw new Error(warnings.join(' '));
        warnings.push('Formato experimental: importação no BOSS Tone Studio ainda não homologada.');
        const safeFileName =
          req.tone.katana.name.replace(/[^A-Za-z0-9_-]/g, '_').toLowerCase() || 'preset';
        const saveResult = await showSave(win, {
          title: 'Exportar Preset para BOSS Tone Studio (.tsl)',
          defaultPath: path.join(defaultDir, `${safeFileName}.tsl`),
          filters: [
            { name: 'BOSS Tone Studio LiveSet (.tsl)', extensions: ['tsl'] },
            { name: 'JSON (.json)', extensions: ['json'] },
          ],
        });

        if (saveResult.canceled || !saveResult.filePath) {
          return { canceled: true, warnings };
        }

        const content = serializeKatanaTsl([req.tone.katana], req.liveSetName);
        const buffer = Buffer.from(content, 'utf-8');
        await fs.mkdir(path.dirname(saveResult.filePath), { recursive: true });
        await fs.writeFile(saveResult.filePath, buffer);
        const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

        return {
          canceled: false,
          filePath: saveResult.filePath,
          sha256,
          warnings,
        };
      }

      const warnings = validateTankBPreset(req.tone.tankB);
      if (warnings.length) throw new Error(warnings.join(' '));
      warnings.push('Formato experimental: compatibilidade com M-EFCS não comprovada.');
      const safeFileName =
        req.tone.tankB.name.replace(/[^A-Za-z0-9_-]/g, '_').toLowerCase() || 'tankb_preset';
      const saveResult = await showSave(win, {
        title: 'Exportar Preset para M-VAVE TANK-B (.tkb / .json)',
        defaultPath: path.join(defaultDir, `${safeFileName}.tkb`),
        filters: [
          { name: 'M-VAVE TANK-B Binário 21 bytes (.tkb)', extensions: ['tkb'] },
          { name: 'Pacote TecnoAmp M-EFCS (.json)', extensions: ['json'] },
        ],
      });

      if (saveResult.canceled || !saveResult.filePath) {
        return { canceled: true, warnings };
      }

      const ext = path.extname(saveResult.filePath).toLowerCase();
      const buffer =
        ext === '.json'
          ? Buffer.from(serializeTankBBundleJson([req.tone.tankB], req.liveSetName), 'utf-8')
          : Buffer.from(encodeTankB21Bytes(req.tone.tankB));

      await fs.mkdir(path.dirname(saveResult.filePath), { recursive: true });
      await fs.writeFile(saveResult.filePath, buffer);
      const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

      return {
        canceled: false,
        filePath: saveResult.filePath,
        sha256,
        warnings,
      };
    }
  );

  handle(
    'tecnoamp:import-official-file',
    async (_event, device: TargetDeviceId): Promise<ImportedPresetFile | null> => {
      const win = getWindow();
      const defaultDir = platformAdapter.getDefaultPresetsDir(device);
      const filters =
        device === 'katana-110-bass'
          ? [
              { name: 'BOSS Tone Studio LiveSet (.tsl)', extensions: ['tsl'] },
              { name: 'Todos os arquivos', extensions: ['*'] },
            ]
          : [
              { name: 'M-VAVE TANK-B (.tkb, .tkg, .json)', extensions: ['tkb', 'tkg', 'json'] },
              { name: 'Todos os arquivos', extensions: ['*'] },
            ];

      const openResult = await showOpen(win, {
        title:
          device === 'katana-110-bass'
            ? 'Importar LiveSet .tsl do BOSS Tone Studio'
            : 'Importar Preset M-VAVE TANK-B',
        defaultPath: defaultDir,
        properties: ['openFile'],
        filters,
      });

      if (openResult.canceled || openResult.filePaths.length === 0) {
        return null;
      }

      const filePath = openResult.filePaths[0];
      const fileName = path.basename(filePath);
      const rawBuffer = await fs.readFile(filePath);

      if (device === 'katana-110-bass') {
        return parseKatanaTsl(rawBuffer.toString('utf-8'), filePath, fileName);
      }
      return parseTankBFile(new Uint8Array(rawBuffer), filePath, fileName);
    }
  );

  handle(
    'tecnoamp:merge-slot-and-export',
    async (_event, req: SlotMergeExportRequest): Promise<SlotMergeExportResponse> => {
      const win = getWindow();
      const rawSource = await fs.readFile(req.sourceFilePath);
      const warnings: string[] = [];

      let backupCreated;
      if (req.createBackupFirst) {
        const parsedCount =
          req.device === 'katana-110-bass'
            ? parseKatanaTsl(rawSource.toString('utf-8')).patches.length
            : parseTankBFile(new Uint8Array(rawSource)).patches.length;
        backupCreated = await backupService.createBackupFromBuffer({
          device: req.device,
          fileNameHint: path.basename(req.sourceFilePath),
          buffer: rawSource,
          patchCount: parsedCount,
          sourceDescription: `Backup automático antes de gravar no slot #${req.targetSlotIndex + 1}`,
        });
      }

      if (req.device === 'katana-110-bass') {
        warnings.push(...validateKatanaPreset(req.tone.katana));
        const mergedJson = mergePatchIntoTsl(
          rawSource.toString('utf-8'),
          req.targetSlotIndex,
          req.tone.katana
        );

        const saveResult = await showSave(win, {
          title: 'Salvar LiveSet .tsl Atualizado com Slot Escolhido',
          defaultPath: req.sourceFilePath.replace(/\.tsl$/i, '_atualizado.tsl'),
          filters: [{ name: 'BOSS Tone Studio LiveSet (.tsl)', extensions: ['tsl'] }],
        });

        if (saveResult.canceled || !saveResult.filePath) {
          return { canceled: true, backupCreated, warnings };
        }

        await fs.writeFile(saveResult.filePath, mergedJson, 'utf-8');
        return {
          canceled: false,
          exportedPath: saveResult.filePath,
          backupCreated,
          warnings,
        };
      }

      warnings.push(...validateTankBPreset(req.tone.tankB));
      const bundle = mergeTankBSlot(new Uint8Array(rawSource), req.targetSlotIndex, req.tone.tankB);
      const saveResult = await showSave(win, {
        title: 'Salvar Pacote Atualizado TANK-B',
        defaultPath: req.sourceFilePath.replace(/\.(tkb|tkg|json)$/i, '_atualizado.json'),
        filters: [{ name: 'Pacote TecnoAmp TANK-B (.json)', extensions: ['json'] }],
      });

      if (saveResult.canceled || !saveResult.filePath) {
        return { canceled: true, backupCreated, warnings };
      }

      await fs.writeFile(saveResult.filePath, bundle, 'utf-8');
      return {
        canceled: false,
        exportedPath: saveResult.filePath,
        backupCreated,
        warnings,
      };
    }
  );

  handle('tecnoamp:list-backups', async (_event, device?: TargetDeviceId) => {
    return backupService.list(device);
  });

  handle('tecnoamp:create-backup-from-file', async (_event, device: TargetDeviceId) => {
    const win = getWindow();
    const openResult = await showOpen(win, {
      title: 'Selecionar arquivo de backup oficial para registrar no TecnoAmp',
      defaultPath: platformAdapter.getDefaultPresetsDir(device),
      properties: ['openFile'],
    });
    if (openResult.canceled || openResult.filePaths.length === 0) {
      return null;
    }

    const filePath = openResult.filePaths[0];
    const buffer = await fs.readFile(filePath);
    const patchCount =
      device === 'katana-110-bass'
        ? parseKatanaTsl(buffer.toString('utf-8')).patches.length
        : parseTankBFile(new Uint8Array(buffer)).patches.length;

    return backupService.createBackupFromBuffer({
      device,
      fileNameHint: path.basename(filePath),
      buffer,
      patchCount,
      sourceDescription: `Backup importado de ${path.basename(filePath)}`,
    });
  });

  handle(
    'tecnoamp:create-backup-katana-tone',
    async (_event, tone: KatanaPresetParams, liveSetName: string) => {
      const content = serializeKatanaTsl([tone], liveSetName || `${tone.name} Backup`);
      return backupService.createBackupFromBuffer({
        device: 'katana-110-bass',
        fileNameHint: `${tone.name.replace(/[^A-Za-z0-9_-]/g, '_') || 'katana'}.tsl`,
        buffer: Buffer.from(content, 'utf-8'),
        patchCount: 1,
        sourceDescription: `Snapshot gerado do preset "${tone.name}" (${tone.targetSlot})`,
      });
    }
  );

  handle('tecnoamp:create-backup-tankb-tone', async (_event, tone: TankBPresetParams) => {
    const content = serializeTankBBundleJson([tone], `${tone.name} Backup`);
    return backupService.createBackupFromBuffer({
      device: 'mvave-tank-b',
      fileNameHint: `${tone.name.replace(/[^A-Za-z0-9_-]/g, '_') || 'tankb'}.json`,
      buffer: Buffer.from(content, 'utf-8'),
      patchCount: 1,
      sourceDescription: `Snapshot gerado TANK-B "${tone.name}" (${tone.targetSlot})`,
    });
  });

  handle(
    'tecnoamp:restore-backup',
    async (_event, backupId: string): Promise<BackupRestoreResponse> => {
      const win = getWindow();
      const verified = await backupService.readAndVerifyBackup(backupId);
      if (!verified.integrityVerified) {
        return {
          canceled: false,
          integrityVerified: false,
          sha256: verified.computedSha256,
          messagePtBr:
            'Falha na verificação SHA-256 do backup! O arquivo pode ter sido alterado externamente.',
        };
      }

      const saveResult = await showSave(win, {
        title: 'Restaurar Backup para Arquivo Oficial',
        defaultPath: path.join(
          platformAdapter.getDefaultPresetsDir(verified.entry.device),
          verified.entry.fileName
        ),
      });

      if (saveResult.canceled || !saveResult.filePath) {
        return {
          canceled: true,
          integrityVerified: true,
          sha256: verified.computedSha256,
          messagePtBr: 'Restauração cancelada pelo usuário.',
        };
      }

      await fs.mkdir(path.dirname(saveResult.filePath), { recursive: true });
      await fs.writeFile(saveResult.filePath, verified.buffer);

      return {
        canceled: false,
        restoredPath: saveResult.filePath,
        integrityVerified: true,
        sha256: verified.computedSha256,
        messagePtBr: `Backup restaurado e validado com sucesso (SHA-256 íntegro, ${verified.entry.patchCount} patch(es)). Importe o arquivo restaurado no editor oficial para concluir a restauração no equipamento.`,
      };
    }
  );

  handle('tecnoamp:reveal-path', async (_event, targetPath: string) => {
    await platformAdapter.revealFileInOs(targetPath);
  });

  handle('tecnoamp:get-usb-capability', async (_event, device: TargetDeviceId) => {
    const adapter = usbAdapters[device];
    const record = await validationStore.getRecord(device, platformAdapter.osTarget);
    return adapter.getCapability(platformAdapter.osTarget, record);
  });

  handle(
    'tecnoamp:apply-via-usb',
    async (_event, device: TargetDeviceId, tone: CanonicalBassTone) => {
      const adapter = usbAdapters[device];
      const record = await validationStore.getRecord(device, platformAdapter.osTarget);
      return adapter.applyPreset(platformAdapter.osTarget, tone, record);
    }
  );

  handle('tecnoamp:get-validation-matrix', async () => {
    return validationStore.load();
  });

  handle(
    'tecnoamp:update-validation-record',
    async (_event, req: UpdateValidationRecordRequest) => {
      return validationStore.updateRecord(req.device, req.osTarget, req.patch);
    }
  );

  handle('tecnoamp:export-validation-report', async () => {
    const win = getWindow();
    const matrix = await validationStore.load();
    const markdown = renderValidationReportMarkdown(matrix);
    const saveResult = await showSave(win, {
      title: 'Exportar Relatório de Homologação (Markdown)',
      defaultPath: 'TEST_REPORT_TECNOAMP.md',
      filters: [{ name: 'Markdown (.md)', extensions: ['md'] }],
    });
    if (saveResult.canceled || !saveResult.filePath) {
      return { canceled: true };
    }
    await fs.writeFile(saveResult.filePath, markdown, 'utf-8');
    return { canceled: false, filePath: saveResult.filePath };
  });
}
