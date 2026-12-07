import type { KatanaPresetParams, KatanaSlotId } from '../../types/tone';

/**
 * Roland / BOSS Manufacturer + Katana Family SysEx prefix:
 * F0 41 [DevID=0x00] [ModelID=00 00 00 33] [CMD=0x12 DT1 | 0x11 RQ1] [ADDR 4B] [DATA...] [CS] F7
 */
const ROLAND_PREFIX = [0xf0, 0x41, 0x00, 0x00, 0x00, 0x00, 0x33] as const;

export const KATANA_SLOT_BASE_ADDRESS: Record<KatanaSlotId, [number, number, number, number]> = {
  PANEL: [0x60, 0x00, 0x00, 0x00],
  CH1: [0x10, 0x00, 0x00, 0x00],
  CH2: [0x10, 0x01, 0x00, 0x00],
  CH3: [0x10, 0x02, 0x00, 0x00],
  CH4: [0x10, 0x03, 0x00, 0x00],
  CH5: [0x10, 0x04, 0x00, 0x00],
  CH6: [0x10, 0x05, 0x00, 0x00],
};

export function computeRolandChecksum(addressAndData: number[]): number {
  const sum = addressAndData.reduce((acc, byte) => acc + (byte & 0x7f), 0);
  const remainder = sum % 128;
  return (128 - remainder) & 0x7f;
}

export function buildRolandDt1Frame(address: [number, number, number, number], data: number[]): number[] {
  const payload = [...address, ...data.map((b) => b & 0x7f)];
  const checksum = computeRolandChecksum(payload);
  return [...ROLAND_PREFIX, 0x12, ...payload, checksum, 0xf7];
}

export function formatSysExHex(frame: number[]): string {
  return frame.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

function addOffset(
  base: [number, number, number, number],
  offsetHi: number,
  offsetLo: number
): [number, number, number, number] {
  return [base[0], base[1], (base[2] + offsetHi) & 0x7f, (base[3] + offsetLo) & 0x7f];
}

function encodeAscii16Bytes(name: string): number[] {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .slice(0, 16)
    .padEnd(16, ' ');
  return Array.from({ length: 16 }, (_, idx) => clean.charCodeAt(idx) & 0x7f);
}

const AMP_INDEX: Record<KatanaPresetParams['ampType'], number> = {
  VINTAGE: 0,
  FLAT: 1,
  MODERN: 2,
};

const SHAPE_INDEX: Record<KatanaPresetParams['shape'], number> = {
  OFF: 0,
  MID_SCOOP: 1,
  BRIGHT: 2,
  WIDE: 3,
};

/**
 * Builds candidate Roland DT1 SysEx frames for dry-run inspection or gated USB
 * application. Must ONLY be transmitted to hardware after direct USB validation
 * on the current OS + Katana-110 Bass firmware.
 */
export function encodeKatanaPresetToSysExFrames(preset: KatanaPresetParams): number[][] {
  const base = KATANA_SLOT_BASE_ADDRESS[preset.targetSlot] ?? KATANA_SLOT_BASE_ADDRESS.CH1;

  const frames: number[][] = [
    // Patch name (16 bytes)
    buildRolandDt1Frame(addOffset(base, 0x00, 0x00), encodeAscii16Bytes(preset.name)),
    // Core Preamp & Amp section (Pad, AmpType, Shape, Gain, Volume, Blend, DryLevel)
    buildRolandDt1Frame(addOffset(base, 0x00, 0x50), [
      preset.pad ? 1 : 0,
      AMP_INDEX[preset.ampType],
      SHAPE_INDEX[preset.shape],
      Math.min(100, Math.max(0, Math.round(preset.gain))),
      Math.min(100, Math.max(0, Math.round(preset.volume))),
      preset.blendEnabled ? 1 : 0,
      Math.min(100, Math.max(0, Math.round(preset.dryLevel))),
    ]),
    // 4-Band EQ (Bass, LowMid, HighMid, Treble)
    buildRolandDt1Frame(addOffset(base, 0x01, 0x10), [
      Math.round(preset.eq.bass),
      Math.round(preset.eq.lowMid),
      Math.round(preset.eq.highMid),
      Math.round(preset.eq.treble),
    ]),
    // Comp, Drive, FX1, FX2, NS enable & level summary
    buildRolandDt1Frame(addOffset(base, 0x02, 0x00), [
      preset.comp.enabled ? 1 : 0,
      Math.round(preset.comp.level),
      preset.drive.enabled ? 1 : 0,
      Math.round(preset.drive.level),
      preset.fx1.enabled ? 1 : 0,
      Math.round(preset.fx1.level),
      preset.fx2.enabled ? 1 : 0,
      Math.round(preset.fx2.level),
      preset.noiseSuppressor.enabled ? 1 : 0,
      Math.round(preset.noiseSuppressor.threshold),
    ]),
  ];

  return frames;
}
