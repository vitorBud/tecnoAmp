import path from 'node:path';
import type { PlatformRuntimeInfo, TargetDeviceId } from '../../../shared/types/tone';
import type { PlatformAdapter } from './PlatformAdapter';

export class WindowsPlatformAdapter implements PlatformAdapter {
  readonly osTarget = 'windows-10-11' as const;

  constructor(
    private readonly arch: string,
    private readonly release: string,
    private readonly homeDir: string
  ) {}

  getRuntimeInfo(device: TargetDeviceId = 'katana-110-bass'): PlatformRuntimeInfo {
    const isTankB = device === 'mvave-tank-b';
    return {
      osTarget: this.osTarget,
      osLabel: 'Windows 10 / 11',
      nodePlatform: 'win32',
      arch: this.arch,
      osRelease: this.release,
      isAppleSilicon: false,
      officialEditorName: isTankB ? 'M-EFCS (Windows)' : 'BOSS Tone Studio for KATANA BASS (Windows)',
      officialEditorFolder: this.getDefaultPresetsDir(device),
      driverGuidance: isTankB
        ? 'No Windows 10/11, conecte a M-VAVE TANK-B via cabo USB-C de dados e valide no M-EFCS antes de liberar escrita USB direta.'
        : 'No Windows 10/11, instale o driver oficial BOSS KATANA Driver (Windows Update ou site da BOSS) e confirme a porta MIDI "KATANA BASS" antes de validar o envio USB direto.',
      usbMidiHint: isTankB
        ? 'Interface USB HID / MIDI M-VAVE (Etapa 2).'
        : 'Portas Windows MIDI (WinMM): KATANA BASS / KATANA CTRL.',
    };
  }

  getDefaultPresetsDir(device: TargetDeviceId): string {
    if (device === 'mvave-tank-b') {
      return path.join(this.homeDir, 'Documents', 'M-VAVE', 'M-EFCS', 'TANK-B');
    }
    return path.join(this.homeDir, 'Documents', 'BOSS', 'TONE STUDIO for KATANA BASS');
  }

  async revealFileInOs(targetPath: string): Promise<void> {
    const { shell } = await import('electron');
    shell.showItemInFolder(path.normalize(targetPath));
  }
}
