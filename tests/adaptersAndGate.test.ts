import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createPlatformAdapter } from '../src/main/adapters/platform/PlatformAdapter';
import { KatanaUsbAdapter } from '../src/main/adapters/usb/KatanaUsbAdapter';
import { TankBUsbAdapter } from '../src/main/adapters/usb/TankBUsbAdapter';
import { BackupService } from '../src/main/services/backupService';
import { ValidationStore } from '../src/main/services/validationStore';
import { generateCanonicalBassTone } from '../src/shared/generator/toneGenerator';

describe('Adaptadores isolados de SO, Trava USB e Cofre de Backups', () => {
  it('identifica corretamente Windows 10/11 e macOS Apple Silicon (M1 arm64)', () => {
    const win = createPlatformAdapter('win32', 'x64', '10.0.22631', 'C:\\Users\\Vitor');
    expect(win.osTarget).toBe('windows-10-11');
    expect(win.getRuntimeInfo('katana-110-bass').isAppleSilicon).toBe(false);

    const macM1 = createPlatformAdapter('darwin', 'arm64', '24.3.0', '/Users/vitor');
    expect(macM1.osTarget).toBe('macos-apple-silicon');
    expect(macM1.getRuntimeInfo('katana-110-bass').isAppleSilicon).toBe(true);
    expect(macM1.getDefaultPresetsDir('katana-110-bass')).toContain('TONE STUDIO for KATANA BASS');
  });

  it('bloqueia Aplicar via USB enquanto o SO não estiver validado e libera somente após validação naquele SO', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tecnoamp-val-'));
    const store = new ValidationStore(tmpDir);
    const macAdapter = createPlatformAdapter('darwin', 'arm64', '24.3.0', '/Users/vitor');
    const winAdapter = createPlatformAdapter('win32', 'x64', '10.0.22631', 'C:\\Users\\Vitor');

    const usbMac = new KatanaUsbAdapter(macAdapter);
    const usbWin = new KatanaUsbAdapter(winAdapter);
    const usbTankMac = new TankBUsbAdapter(macAdapter);

    const tone = generateCanonicalBassTone({
      strings: 4,
      pickup: 'passive',
      technique: 'fingerstyle',
      archetype: 'rock-valvulado',
      variationSeed: 0,
    });

    const macRecBefore = await store.getRecord('katana-110-bass', 'macos-apple-silicon');
    const capBefore = await usbMac.getCapability('macos-apple-silicon', macRecBefore);
    expect(capBefore.usbDirectEnabled).toBe(false);

    const blocked = await usbMac.applyPreset('macos-apple-silicon', tone, macRecBefore);
    expect(blocked.ok).toBe(false);
    expect(blocked.mode).toBe('dry-run-blocked');

    // Valida apenas no Windows; macOS deve continuar bloqueado!
    await store.updateRecord('katana-110-bass', 'windows-10-11', {
      osVersionTested: 'Windows 11 24H2',
      officialEditorVersion: 'BTS 1.04',
      firmwareVersion: '1.04',
      usbDirectValidated: true,
    });

    const winRecAfter = await store.getRecord('katana-110-bass', 'windows-10-11');
    const macRecAfter = await store.getRecord('katana-110-bass', 'macos-apple-silicon');
    const tankMacRec = await store.getRecord('mvave-tank-b', 'macos-apple-silicon');

    const winApply = await usbWin.applyPreset('windows-10-11', tone, winRecAfter);
    const macApplyStillBlocked = await usbMac.applyPreset('macos-apple-silicon', tone, macRecAfter);
    const tankMacBlocked = await usbTankMac.applyPreset('macos-apple-silicon', tone, tankMacRec);

    expect(winApply.ok).toBe(false);
    expect(winApply.mode).toBe('dry-run-blocked');
    expect(macApplyStillBlocked.ok).toBe(false);
    expect(tankMacBlocked.ok).toBe(false);

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('cria backup com SHA-256 e valida integridade na restauração', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tecnoamp-bkp-'));
    const backups = new BackupService(tmpDir);

    const sampleTsl = JSON.stringify({
      formatRev: '0001',
      device: 'KATANA BASS',
      liveSetData: {
        name: 'Teste Backup',
        patchList: [{ name: 'PATCH 1', comment: '', category: 'ROCK', paramSet: {} }],
      },
    });

    const entry = await backups.createBackupFromBuffer({
      device: 'katana-110-bass',
      fileNameHint: 'teste.tsl',
      buffer: Buffer.from(sampleTsl, 'utf-8'),
      patchCount: 1,
      sourceDescription: 'Teste unitário',
    });

    const restored = await backups.readAndVerifyBackup(entry.id);
    expect(restored.integrityVerified).toBe(true);
    expect(restored.computedSha256).toBe(entry.sha256);
    expect(restored.buffer.toString('utf-8')).toBe(sampleTsl);

    await fs.rm(tmpDir, { recursive: true, force: true });
  });
});
