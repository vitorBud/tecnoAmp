import path from 'node:path';
import type { OperatingSystemTarget, PlatformRuntimeInfo, TargetDeviceId } from '../../../shared/types/tone';
import type { PlatformAdapter } from './PlatformAdapter';

export class MacOSPlatformAdapter implements PlatformAdapter {
  readonly osTarget: OperatingSystemTarget;
  readonly isAppleSilicon: boolean;

  constructor(
    private readonly nodePlatform: NodeJS.Platform,
    private readonly arch: string,
    private readonly release: string,
    private readonly homeDir: string
  ) {
    this.isAppleSilicon = arch === 'arm64';
    this.osTarget = this.isAppleSilicon ? 'macos-apple-silicon' : 'macos-intel';
  }

  getRuntimeInfo(device: TargetDeviceId = 'katana-110-bass'): PlatformRuntimeInfo {
    const isTankB = device === 'mvave-tank-b';
    const archLabel = this.isAppleSilicon ? 'macOS Apple Silicon (M1 / arm64)' : 'macOS Intel (x64)';
    return {
      osTarget: this.osTarget,
      osLabel: archLabel,
      nodePlatform: this.nodePlatform,
      arch: this.arch,
      osRelease: this.release,
      isAppleSilicon: this.isAppleSilicon,
      officialEditorName: isTankB
        ? `M-EFCS (${archLabel})`
        : `BOSS Tone Studio for KATANA BASS (${archLabel})`,
      officialEditorFolder: this.getDefaultPresetsDir(device),
      driverGuidance: isTankB
        ? 'No macOS (incluindo Apple Silicon M1), verifique permissões USB/Bluetooth e valide os presets no M-EFCS antes de habilitar gravação USB direta.'
        : 'No macOS (incluindo Apple Silicon M1), instale o BOSS KATANA Driver correspondente à sua versão do macOS, autorize a extensão de sistema/driver se solicitado em Ajustes do Sistema > Privacidade e Segurança e confira no app "Configuração Áudio e MIDI".',
      usbMidiHint: isTankB
        ? 'CoreMIDI / USB-HID M-VAVE no macOS (Etapa 2).'
        : 'CoreMIDI (/Library/Audio/MIDI Drivers): KATANA BASS.',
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
    shell.showItemInFolder(path.resolve(targetPath));
  }
}
