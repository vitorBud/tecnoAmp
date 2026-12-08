import os from 'node:os';
import type { OperatingSystemTarget, PlatformRuntimeInfo, TargetDeviceId } from '../../../shared/types/tone';
import { MacOSPlatformAdapter } from './MacOSPlatformAdapter';
import { WindowsPlatformAdapter } from './WindowsPlatformAdapter';

export interface PlatformAdapter {
  readonly osTarget: OperatingSystemTarget;
  getRuntimeInfo(device?: TargetDeviceId): PlatformRuntimeInfo;
  getDefaultPresetsDir(device: TargetDeviceId): string;
  revealFileInOs(targetPath: string): Promise<void>;
}

export function createPlatformAdapter(
  platform: NodeJS.Platform = process.platform,
  arch: string = process.arch,
  release: string = os.release(),
  homeDir: string = os.homedir()
): PlatformAdapter {
  if (platform === 'win32') {
    return new WindowsPlatformAdapter(arch, release, homeDir);
  }
  if (platform === 'darwin') return new MacOSPlatformAdapter(platform, arch, release, homeDir);
  throw new Error(`Sistema não suportado pelo TecnoAmp: ${platform}. Use Windows ou macOS.`);
}
