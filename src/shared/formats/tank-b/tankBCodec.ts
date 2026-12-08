import type {
  ImportedPresetFile,
  LiveSetPatchSummary,
  TankBModType,
  TankBPresetParams,
} from '../../types/tone';

/**
 * M-VAVE TANK-B (Etapa 2)
 * Baseado na arquitetura binária compacta de 21 bytes documentada pela comunidade
 * para a família M-VAVE Tank (m-vave-tankG-codec), adaptada para os blocos do TANK-B
 * (9 pré-amps de baixo, Noise Gate, Compressor, EQ 3 bandas, Modulação, Delay,
 * Reverb, 8 slots de IR Cab e cor RGB do footswitch).
 *
 * IMPORTANTE: Antes de gravar direto via USB na Etapa 2, valide um arquivo exportado
 * no editor oficial M-EFCS no Windows e no macOS.
 */

export const TANK_B_PREAMP_NAMES: Record<number, string> = {
  1: '1 - Clean Studio (Linear)',
  2: '2 - SVT Classic (Valvulado)',
  3: '3 - Aguilar DB750 (Punch)',
  4: '4 - Orange AD200B (Quente)',
  5: '5 - Tech21 VT Bass (Drive)',
  6: '6 - LittleMark (Moderno)',
  7: '7 - Alembic F-2B (Vintage)',
  8: '8 - Darkglass X (Metal)',
  9: '9 - Acoustic 360 (Clássico)',
};

export const TANK_B_SLOTS: string[] = Array.from({ length: 9 }, (_, bankIdx) =>
  ['A', 'B', 'C', 'D'].map((letter) => `${bankIdx + 1}${letter}`)
).flat();

const MOD_INDEX: Record<TankBModType, number> = {
  OFF: 0,
  CHORUS: 1,
  FLANGER: 2,
  PHASER: 3,
};

const MOD_FROM_INDEX: TankBModType[] = ['OFF', 'CHORUS', 'FLANGER', 'PHASER'];

export interface TankBByteBreakdownItem {
  offset: number;
  label: string;
  value: number;
  hex: string;
  note: string;
}

function clampByte(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function validateTankBPreset(preset: TankBPresetParams): string[] {
  const errors: string[] = [];
  if (!preset.name.trim()) {
    errors.push('O nome do preset do TANK-B não pode ficar vazio.');
  }
  if (!TANK_B_SLOTS.includes(preset.targetSlot)) {
    errors.push(`Slot inválido para M-VAVE TANK-B: ${preset.targetSlot} (use 1A a 9D).`);
  }
  if (preset.preampModel < 1 || preset.preampModel > 9) {
    errors.push(`Modelo de pré-amp inválido: ${preset.preampModel} (1 a 9).`);
  }
  if (preset.irCabSlot < 0 || preset.irCabSlot > 8) {
    errors.push(`Slot de IR Cab inválido: ${preset.irCabSlot} (0 = desligado, 1 a 8).`);
  }
  const numeric: Array<[string, number, number, number]> = [
    ['Gain', preset.gain, 0, 100], ['Volume', preset.volume, 0, 100],
    ['Bass', preset.eq.bass, 0, 100], ['Middle', preset.eq.middle, 0, 100],
    ['Treble', preset.eq.treble, 0, 100], ['Comp', preset.compressorLevel, 0, 100],
    ['Gate', preset.noiseGate, 0, 100], ['Mod', preset.modulation.level, 0, 100],
    ['Delay mix', preset.delay.mix, 0, 100], ['Delay time', preset.delay.timeMs, 40, 1000],
    ['Reverb', preset.reverb.level, 0, 100],
    ...preset.ledColorRgb.map((value, index): [string, number, number, number] => [`LED ${index}`, value, 0, 255]),
  ];
  for (const [label, value, min, max] of numeric) {
    if (!Number.isFinite(value) || value < min || value > max) errors.push(`${label} fora do intervalo ${min}..${max}.`);
  }
  if (!(preset.modulation.type in MOD_INDEX)) errors.push('Modulação inválida.');
  if (!Number.isInteger(preset.preampModel) || !Number.isInteger(preset.irCabSlot)) errors.push('Modelo e IR devem ser inteiros.');
  if (preset.ledColorRgb.length !== 3) errors.push('LED requer três canais RGB.');
  return errors;
}

export function encodeTankB21Bytes(preset: TankBPresetParams): Uint8Array {
  const errors = validateTankBPreset(preset);
  if (errors.length) throw new Error(errors.join(' '));
  const bytes = new Uint8Array(21);
  bytes[0] = preset.ampEnabled ? 1 : 0;
  bytes[1] = clampByte(preset.preampModel - 1, 0, 8);
  bytes[2] = clampByte(preset.gain);
  bytes[3] = clampByte(preset.eq.treble);
  bytes[4] = clampByte(preset.eq.middle);
  bytes[5] = clampByte(preset.eq.bass);
  bytes[6] = clampByte(preset.volume);
  bytes[7] = preset.compressorEnabled ? 1 : 0;
  bytes[8] = clampByte(preset.compressorLevel);
  bytes[9] = clampByte(preset.noiseGate);
  bytes[10] = MOD_INDEX[preset.modulation.type];
  bytes[11] = preset.modulation.type === 'OFF' ? 0 : clampByte(preset.modulation.level - 1, 0, 99);
  bytes[12] = preset.delay.enabled ? 1 : 0;
  bytes[13] = preset.delay.enabled ? clampByte(preset.delay.mix - 1, 0, 99) : 0;
  bytes[14] = clampByte(Math.round(preset.delay.timeMs / 10), 4, 100);
  bytes[15] = preset.reverb.enabled ? 1 : 0;
  bytes[16] = preset.reverb.enabled ? clampByte(preset.reverb.level - 1, 0, 99) : 0;
  bytes[17] = clampByte(preset.irCabSlot, 0, 8);
  bytes[18] = clampByte(preset.ledColorRgb[0], 0, 255);
  bytes[19] = clampByte(preset.ledColorRgb[1], 0, 255);
  bytes[20] = clampByte(preset.ledColorRgb[2], 0, 255);
  return bytes;
}

export function decodeTankB21Bytes(
  bytes: Uint8Array,
  name = 'TANK-B PRESET',
  targetSlot = '1A'
): TankBPresetParams {
  if (bytes.length !== 21) {
    throw new Error(`Tamanho inválido de preset binário TANK-B: esperado 21 bytes, recebido ${bytes.length}.`);
  }
  const modType = MOD_FROM_INDEX[bytes[10]] ?? 'OFF';
  return {
    name,
    comment: 'Decodificado de binário 21 bytes (M-VAVE TANK-B).',
    targetSlot,
    ampEnabled: bytes[0] !== 0,
    preampModel: (Math.min(8, Math.max(0, bytes[1])) + 1) as TankBPresetParams['preampModel'],
    gain: bytes[2],
    eq: {
      treble: bytes[3],
      middle: bytes[4],
      bass: bytes[5],
    },
    volume: bytes[6],
    compressorEnabled: bytes[7] !== 0,
    compressorLevel: bytes[8],
    noiseGate: bytes[9],
    modulation: {
      type: modType,
      level: modType === 'OFF' ? 0 : Math.min(100, bytes[11] + 1),
    },
    delay: {
      enabled: bytes[12] !== 0,
      mix: bytes[12] !== 0 ? Math.min(100, bytes[13] + 1) : 0,
      timeMs: Math.max(40, bytes[14] * 10),
    },
    reverb: {
      enabled: bytes[15] !== 0,
      level: bytes[15] !== 0 ? Math.min(100, bytes[16] + 1) : 0,
    },
    irCabSlot: Math.min(8, Math.max(0, bytes[17])) as TankBPresetParams['irCabSlot'],
    ledColorRgb: [bytes[18], bytes[19], bytes[20]],
  };
}

export function describeTankB21Bytes(preset: TankBPresetParams): TankBByteBreakdownItem[] {
  const bytes = encodeTankB21Bytes(preset);
  const labels: Array<[string, string]> = [
    ['AMP Enable', '0 = Bypass, 1 = Ativo'],
    ['Preamp Model (offset -1)', `Exibido ${preset.preampModel} -> byte ${bytes[1]}`],
    ['Gain', '0..100'],
    ['Treble', '0..100'],
    ['Middle', '0..100'],
    ['Bass', '0..100'],
    ['Volume', '0..100'],
    ['Compressor Enable', '0 = Off, 1 = On'],
    ['Compressor Level', '0..100'],
    ['Noise Gate', '0..100'],
    ['Modulation Type', '0=OFF, 1=CHORUS, 2=FLANGER, 3=PHASER'],
    ['Modulation Level (raw)', 'Valor exibido = raw + 1'],
    ['Delay Enable', '0 = Off, 1 = On'],
    ['Delay Mix (raw)', 'Valor exibido = raw + 1'],
    ['Delay Time (x10ms)', `${bytes[14] * 10} ms`],
    ['Reverb Enable', '0 = Off, 1 = On'],
    ['Reverb Level (raw)', 'Valor exibido = raw + 1'],
    ['IR Cab Slot', '0 = Off, 1..8 = Gabinete IR'],
    ['Footswitch LED R', '0..255'],
    ['Footswitch LED G', '0..255'],
    ['Footswitch LED B', '0..255'],
  ];

  return Array.from(bytes).map((value, offset) => ({
    offset,
    label: labels[offset][0],
    value,
    hex: `0x${value.toString(16).toUpperCase().padStart(2, '0')}`,
    note: labels[offset][1],
  }));
}

export function formatTankBHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

export function serializeTankBBundleJson(
  patches: TankBPresetParams[],
  bankName = 'TecnoAmp TANK-B Bank'
): string {
  return JSON.stringify(
    {
      format: 'tecnoamp-mvave-tankb-v1',
      device: 'M-VAVE TANK-B',
      stage: 2,
      bankName,
      mefcsCompatibilityNote:
        'Compatível com fluxo por arquivo e inspeção binária de 21 bytes; valide no M-EFCS antes de gravação direta USB.',
      presets: patches.map((patch) => ({
        ...patch,
        binary21Hex: formatTankBHex(encodeTankB21Bytes(patch)),
      })),
    },
    null,
    2
  );
}

export function parseTankBFile(
  rawBytes: Uint8Array,
  filePath = '',
  fileName = 'preset.tkb'
): ImportedPresetFile {
  const warnings: string[] = [];

  if (rawBytes.length === 21) {
    const preset = decodeTankB21Bytes(rawBytes, fileName.replace(/\.(tkb|tkg)$/i, ''), '1A');
    warnings.push(
      'Arquivo binário bruto de 21 bytes carregado. Confira o mapeamento específico do TANK-B no M-EFCS antes de gravar no slot.'
    );
    return {
      device: 'mvave-tank-b',
      filePath,
      fileName,
      format: 'tkb',
      liveSetName: preset.name,
      patches: [
        {
          index: 0,
          name: preset.name,
          category: 'TANK-B',
          comment: preset.comment,
          device: 'M-VAVE TANK-B',
          slotHint: preset.targetSlot,
        },
      ],
      rawContent: formatTankBHex(rawBytes),
      tankBPatches: [preset],
      warnings,
    };
  }

  const text = new TextDecoder('utf-8').decode(rawBytes);
  const parsed = JSON.parse(text) as {
    format?: string;
    bankName?: string;
    presets?: TankBPresetParams[];
  };
  if (!parsed || parsed.format !== 'tecnoamp-mvave-tankb-v1' || !Array.isArray(parsed.presets) || !parsed.presets.length) {
    throw new Error('Pacote TecnoAmp TANK-B inválido ou formato oficial ainda não suportado.');
  }
  const presets = parsed.presets;
  for (const preset of presets) {
    const errors = validateTankBPreset(preset);
    if (errors.length) throw new Error(errors.join(' '));
  }
  warnings.push('Pacote experimental TecnoAmp; compatibilidade com M-EFCS não comprovada.');
  const patches: LiveSetPatchSummary[] = presets.map((p, index) => ({
    index,
    name: p.name,
    category: `Preamp ${p.preampModel}`,
    comment: p.comment,
    device: 'M-VAVE TANK-B',
    slotHint: p.targetSlot,
  }));

  if (presets.length === 0) {
    warnings.push('Nenhum preset TANK-B encontrado no arquivo selecionado.');
  }

  return {
    device: 'mvave-tank-b',
    filePath,
    fileName,
    format: 'tecnoamp-json',
    liveSetName: parsed.bankName || fileName,
    patches,
    rawContent: text,
    tankBPatches: presets,
    warnings,
  };
}

/** Replace one existing preset, retaining metadata and every other preset. */
export function mergeTankBSlot(raw: Uint8Array, index: number, preset: TankBPresetParams): string {
  const imported = parseTankBFile(raw);
  if (!Number.isInteger(index) || index < 0 || index >= imported.patches.length) {
    throw new Error('Escolha um slot existente no banco TANK-B.');
  }
  const errors = validateTankBPreset(preset);
  if (errors.length) throw new Error(errors.join(' '));
  if (raw.length === 21) return serializeTankBBundleJson([preset]);
  const document = JSON.parse(new TextDecoder().decode(raw));
  const previous = document.presets[index];
  document.presets[index] = { ...previous, ...preset, targetSlot: previous.targetSlot,
    binary21Hex: formatTankBHex(encodeTankB21Bytes(preset)) };
  return JSON.stringify(document, null, 2);
}
