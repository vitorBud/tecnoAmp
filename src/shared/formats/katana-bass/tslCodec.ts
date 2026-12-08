import type {
  ImportedPresetFile,
  KatanaAmpType,
  KatanaCompModel,
  KatanaDriveModel,
  KatanaFx1Model,
  KatanaFx2Model,
  KatanaHighMidFreq,
  KatanaLineOutAirFeel,
  KatanaLowMidFreq,
  KatanaPowerControl,
  KatanaPresetParams,
  KatanaShapeMode,
  KatanaSlotId,
  LiveSetPatchSummary,
} from '../../types/tone';

const AMP_TYPES: KatanaAmpType[] = ['VINTAGE', 'FLAT', 'MODERN'];
const SHAPE_MODES: KatanaShapeMode[] = ['OFF', 'MID_SCOOP', 'BRIGHT', 'WIDE'];
const LOW_MID_FREQS: KatanaLowMidFreq[] = ['125Hz', '250Hz', '500Hz'];
const HIGH_MID_FREQS: KatanaHighMidFreq[] = ['800Hz', '1.6kHz', '3.2kHz'];
const COMP_MODELS: KatanaCompModel[] = [
  'BOSS COMP',
  'LIGHT COMP',
  'HI BAND COMP',
  'MILD COMP',
  'BOSS LIMITER',
  'FAT COMP',
];
const DRIVE_MODELS: KatanaDriveModel[] = [
  'BOOSTER',
  'BASS OD',
  'HI BAND DRV',
  'BASS DS',
  'BASS DI',
  'BASS DRV',
];
const FX1_MODELS: KatanaFx1Model[] = [
  'T.WAH',
  'HEAVY OCTAVE',
  'CHORUS',
  'PHASER',
  'ENHANCER',
  'BASS SYNTH',
];
const FX2_MODELS: KatanaFx2Model[] = [
  'ANALOG DELAY',
  'TAPE ECHO',
  'DIGITAL DELAY',
  'SDE-3000',
  'PLATE REVERB',
  'HALL REVERB',
];
const AIR_FEELS: KatanaLineOutAirFeel[] = ['REC', 'LIVE', 'BLEND'];
const POWER_CONTROLS: KatanaPowerControl[] = ['STANDBY', '1W', 'MAX'];
const SLOTS: KatanaSlotId[] = ['PANEL', 'CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6'];

export interface BossTslPatchNode {
  name: string;
  comment: string;
  category: string;
  note?: string;
  paramSet: Record<string, unknown>;
}

export interface BossTslDocument {
  formatRev: string;
  device: string;
  liveSetData: {
    name: string;
    comment: string;
    device: string;
    version: string;
    patchList: BossTslPatchNode[];
  };
  patchList: BossTslPatchNode[];
}

export function encodePatchNameHex16(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .slice(0, 16)
    .padEnd(16, ' ');

  let hex = '';
  for (let i = 0; i < 16; i += 1) {
    hex += clean.charCodeAt(i).toString(16).toUpperCase().padStart(2, '0');
  }
  return hex;
}

export function decodePatchNameHex16(hex: string): string {
  const cleanHex = hex.replace(/[^0-9a-fA-F]/g, '');
  if (cleanHex.length < 2) return '';
  let out = '';
  for (let i = 0; i + 1 < cleanHex.length; i += 2) {
    const code = parseInt(cleanHex.slice(i, i + 2), 16);
    if (code >= 0x20 && code <= 0x7e) {
      out += String.fromCharCode(code);
    }
  }
  return out.trim();
}

export function validateKatanaPreset(preset: KatanaPresetParams): string[] {
  const errors: string[] = [];
  if (!preset.name.trim()) {
    errors.push('O nome do preset não pode ficar vazio.');
  }
  if (preset.name.trim().length > 16) {
    errors.push('O nome do preset do BOSS KATANA-110 BASS deve ter no máximo 16 caracteres.');
  }
  const numericChecks: Array<[string, number]> = [
    ['Gain', preset.gain],
    ['Volume', preset.volume],
    ['Dry Level', preset.dryLevel],
    ['Bass', preset.eq.bass],
    ['Low Mid', preset.eq.lowMid],
    ['High Mid', preset.eq.highMid],
    ['Treble', preset.eq.treble],
    ['Comp Level', preset.comp.level],
    ['Drive Level', preset.drive.level],
    ['FX1 Level', preset.fx1.level],
    ['FX2 Level', preset.fx2.level],
    ['Noise Suppressor', preset.noiseSuppressor.threshold],
  ];
  for (const [label, val] of numericChecks) {
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      errors.push(`${label} fora do intervalo permitido (0 a 100): ${val}.`);
    }
  }
  if (!Number.isFinite(preset.fx2.tapMs) || preset.fx2.tapMs < 40 || preset.fx2.tapMs > 2000) {
    errors.push(`FX2 Tap Time fora do intervalo (40 a 2000 ms): ${preset.fx2.tapMs}.`);
  }
  const enums: Array<[string, string, readonly string[]]> = [
    ['Slot', preset.targetSlot, SLOTS], ['Amp', preset.ampType, AMP_TYPES],
    ['Shape', preset.shape, SHAPE_MODES], ['Comp', preset.comp.model, COMP_MODELS],
    ['Drive', preset.drive.model, DRIVE_MODELS], ['FX1', preset.fx1.model, FX1_MODELS],
    ['FX2', preset.fx2.model, FX2_MODELS], ['Low Mid', preset.eq.lowMidFreq, LOW_MID_FREQS],
    ['High Mid', preset.eq.highMidFreq, HIGH_MID_FREQS],
    ['Air Feel', preset.lineOutAirFeel, AIR_FEELS], ['Power', preset.powerControl, POWER_CONTROLS],
  ];
  for (const [label, value, options] of enums) {
    if (!options.includes(value)) errors.push(`${label} inválido: ${value}.`);
  }
  return errors;
}

export function katanaPresetToTslPatch(preset: KatanaPresetParams): BossTslPatchNode {
  const safeName = preset.name.trim().slice(0, 16) || 'TECNOAMP BASS';
  const ampIdx = Math.max(0, AMP_TYPES.indexOf(preset.ampType));
  const shapeIdx = Math.max(0, SHAPE_MODES.indexOf(preset.shape));
  const compIdx = Math.max(0, COMP_MODELS.indexOf(preset.comp.model));
  const driveIdx = Math.max(0, DRIVE_MODELS.indexOf(preset.drive.model));
  const fx1Idx = Math.max(0, FX1_MODELS.indexOf(preset.fx1.model));
  const fx2Idx = Math.max(0, FX2_MODELS.indexOf(preset.fx2.model));

  return {
    name: safeName,
    comment: preset.comment,
    category: preset.category || 'BASS',
    note: `Slot alvo: ${preset.targetSlot}`,
    paramSet: {
      'UserPatch%Patch_0': encodePatchNameHex16(safeName),
      'UserPatch%Pad': preset.pad ? 1 : 0,
      'UserPatch%AmpType': ampIdx,
      'UserPatch%AmpTypeName': preset.ampType,
      'UserPatch%Shape': shapeIdx,
      'UserPatch%ShapeName': preset.shape,
      'UserPatch%Gain': Math.round(preset.gain),
      'UserPatch%Volume': Math.round(preset.volume),
      'UserPatch%BlendSw': preset.blendEnabled ? 1 : 0,
      'UserPatch%DryLevel': Math.round(preset.dryLevel),
      'UserPatch%EqBass': Math.round(preset.eq.bass),
      'UserPatch%EqLowMid': Math.round(preset.eq.lowMid),
      'UserPatch%EqLowMidFreq': preset.eq.lowMidFreq,
      'UserPatch%EqHighMid': Math.round(preset.eq.highMid),
      'UserPatch%EqHighMidFreq': preset.eq.highMidFreq,
      'UserPatch%EqTreble': Math.round(preset.eq.treble),
      'UserPatch%CompSw': preset.comp.enabled ? 1 : 0,
      'UserPatch%CompType': compIdx,
      'UserPatch%CompTypeName': preset.comp.model,
      'UserPatch%CompLevel': Math.round(preset.comp.level),
      'UserPatch%DriveSw': preset.drive.enabled ? 1 : 0,
      'UserPatch%DriveType': driveIdx,
      'UserPatch%DriveTypeName': preset.drive.model,
      'UserPatch%DriveLevel': Math.round(preset.drive.level),
      'UserPatch%Fx1Sw': preset.fx1.enabled ? 1 : 0,
      'UserPatch%Fx1Type': fx1Idx,
      'UserPatch%Fx1TypeName': preset.fx1.model,
      'UserPatch%Fx1Level': Math.round(preset.fx1.level),
      'UserPatch%Fx2Sw': preset.fx2.enabled ? 1 : 0,
      'UserPatch%Fx2Type': fx2Idx,
      'UserPatch%Fx2TypeName': preset.fx2.model,
      'UserPatch%Fx2Level': Math.round(preset.fx2.level),
      'UserPatch%Fx2TapMs': Math.round(preset.fx2.tapMs),
      'UserPatch%NsSw': preset.noiseSuppressor.enabled ? 1 : 0,
      'UserPatch%NsThreshold': Math.round(preset.noiseSuppressor.threshold),
      'UserPatch%LineOutAirFeel': preset.lineOutAirFeel,
      'UserPatch%PowerControl': preset.powerControl,
      'TecnoAmp%TargetSlot': preset.targetSlot,
    },
  };
}

export function serializeKatanaTsl(
  patches: KatanaPresetParams[],
  liveSetName = 'TecnoAmp Katana Bass LiveSet',
  comment = 'LiveSet gerado pelo TecnoAmp Bass Studio para BOSS Tone Studio (KATANA BASS)'
): string {
  for (const patch of patches) {
    const errors = validateKatanaPreset(patch);
    if (errors.length) throw new Error(errors.join(' '));
  }
  const patchNodes = patches.map(katanaPresetToTslPatch);
  const doc: BossTslDocument = {
    formatRev: '0001',
    device: 'KATANA BASS',
    liveSetData: {
      name: liveSetName.trim() || 'TecnoAmp Katana Bass LiveSet',
      comment,
      device: 'KATANA BASS',
      version: '1.04',
      patchList: patchNodes,
    },
    patchList: patchNodes,
  };
  return JSON.stringify(doc, null, 2);
}

function asNumber(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) {
    return Number(value);
  }
  return fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') return value === '1' || value.toLowerCase() === 'true';
  return fallback;
}

function pickFromList<T extends string>(
  rawName: unknown,
  rawIdx: unknown,
  list: readonly T[],
  fallback: T
): T {
  if (typeof rawName === 'string' && list.includes(rawName as T)) {
    return rawName as T;
  }
  if (typeof rawIdx === 'number' && rawIdx >= 0 && rawIdx < list.length) {
    return list[rawIdx];
  }
  return fallback;
}

export function tslPatchNodeToKatanaParams(
  node: Record<string, unknown>,
  slotIndex: number
): KatanaPresetParams {
  const paramSet =
    typeof node.paramSet === 'object' && node.paramSet !== null
      ? (node.paramSet as Record<string, unknown>)
      : {};

  const hexName =
    typeof paramSet['UserPatch%Patch_0'] === 'string'
      ? decodePatchNameHex16(paramSet['UserPatch%Patch_0'])
      : '';

  const name =
    (typeof node.name === 'string' && node.name.trim()) ||
    hexName ||
    `PATCH ${slotIndex + 1}`;

  const defaultSlot: KatanaSlotId = SLOTS[slotIndex + 1] ?? 'CH1';

  return {
    name: name.slice(0, 16),
    comment: typeof node.comment === 'string' ? node.comment : '',
    category: typeof node.category === 'string' ? node.category : 'BASS',
    targetSlot: pickFromList(paramSet['TecnoAmp%TargetSlot'], -1, SLOTS, defaultSlot),
    pad: asBool(paramSet['UserPatch%Pad'], false),
    ampType: pickFromList(
      paramSet['UserPatch%AmpTypeName'],
      paramSet['UserPatch%AmpType'],
      AMP_TYPES,
      'VINTAGE'
    ),
    shape: pickFromList(
      paramSet['UserPatch%ShapeName'],
      paramSet['UserPatch%Shape'],
      SHAPE_MODES,
      'OFF'
    ),
    gain: asNumber(paramSet['UserPatch%Gain'], 50),
    volume: asNumber(paramSet['UserPatch%Volume'], 75),
    blendEnabled: asBool(paramSet['UserPatch%BlendSw'], true),
    dryLevel: asNumber(paramSet['UserPatch%DryLevel'], 40),
    eq: {
      bass: asNumber(paramSet['UserPatch%EqBass'], 50),
      lowMid: asNumber(paramSet['UserPatch%EqLowMid'], 50),
      lowMidFreq: pickFromList(paramSet['UserPatch%EqLowMidFreq'], -1, LOW_MID_FREQS, '250Hz'),
      highMid: asNumber(paramSet['UserPatch%EqHighMid'], 50),
      highMidFreq: pickFromList(
        paramSet['UserPatch%EqHighMidFreq'],
        -1,
        HIGH_MID_FREQS,
        '1.6kHz'
      ),
      treble: asNumber(paramSet['UserPatch%EqTreble'], 50),
    },
    comp: {
      enabled: asBool(paramSet['UserPatch%CompSw'], true),
      model: pickFromList(
        paramSet['UserPatch%CompTypeName'],
        paramSet['UserPatch%CompType'],
        COMP_MODELS,
        'BOSS COMP'
      ),
      level: asNumber(paramSet['UserPatch%CompLevel'], 50),
    },
    drive: {
      enabled: asBool(paramSet['UserPatch%DriveSw'], false),
      model: pickFromList(
        paramSet['UserPatch%DriveTypeName'],
        paramSet['UserPatch%DriveType'],
        DRIVE_MODELS,
        'BASS OD'
      ),
      level: asNumber(paramSet['UserPatch%DriveLevel'], 30),
    },
    fx1: {
      enabled: asBool(paramSet['UserPatch%Fx1Sw'], false),
      model: pickFromList(
        paramSet['UserPatch%Fx1TypeName'],
        paramSet['UserPatch%Fx1Type'],
        FX1_MODELS,
        'CHORUS'
      ),
      level: asNumber(paramSet['UserPatch%Fx1Level'], 30),
    },
    fx2: {
      enabled: asBool(paramSet['UserPatch%Fx2Sw'], false),
      model: pickFromList(
        paramSet['UserPatch%Fx2TypeName'],
        paramSet['UserPatch%Fx2Type'],
        FX2_MODELS,
        'PLATE REVERB'
      ),
      level: asNumber(paramSet['UserPatch%Fx2Level'], 25),
      tapMs: asNumber(paramSet['UserPatch%Fx2TapMs'], 380),
    },
    noiseSuppressor: {
      enabled: asBool(paramSet['UserPatch%NsSw'], true),
      threshold: asNumber(paramSet['UserPatch%NsThreshold'], 22),
    },
    lineOutAirFeel: pickFromList(
      paramSet['UserPatch%LineOutAirFeel'],
      -1,
      AIR_FEELS,
      'LIVE'
    ),
    powerControl: pickFromList(
      paramSet['UserPatch%PowerControl'],
      -1,
      POWER_CONTROLS,
      'MAX'
    ),
  };
}

export function parseKatanaTsl(
  rawJson: string,
  filePath = '',
  fileName = 'liveset.tsl'
): ImportedPresetFile {
  const warnings: string[] = [];
  const parsed: unknown = JSON.parse(rawJson);
  if (!isObject(parsed)) throw new Error('LiveSet inválido: esperado objeto JSON.');

  // Native Tone Studio LiveSets store banks in data[][] and raw hex blocks.
  // Preserve these bytes without pretending the experimental editor decodes them.
  if (Array.isArray(parsed.data)) {
    if (parsed.device !== 'KATANA BASS' || !Array.isArray(parsed.data[0]) || !parsed.data[0].length) {
      throw new Error('LiveSet oficial inválido ou de outro equipamento.');
    }
    const patches: LiveSetPatchSummary[] = parsed.data[0].map((patch: unknown, index: number) => {
      if (!isObject(patch) || !isObject(patch.paramSet)) throw new Error('Patch oficial sem paramSet.');
      const bytes = patch.paramSet['UserPatch%PatchName'];
      if (!Array.isArray(bytes) || bytes.length !== 16 || !bytes.every((byte) => typeof byte === 'string' && /^[0-9a-f]{2}$/i.test(byte))) {
        throw new Error('Nome de patch oficial inválido.');
      }
      return { index, name: decodePatchNameHex16(bytes.join('')), category: 'BASS',
        comment: typeof patch.memo === 'string' ? patch.memo : '', device: 'KATANA BASS',
        slotHint: `Posição ${index + 1} no arquivo` };
    });
    return { device: 'katana-110-bass', filePath, fileName, format: 'tsl',
      liveSetName: typeof parsed.name === 'string' ? parsed.name : fileName,
      patches, rawContent: rawJson,
      warnings: ['LiveSet nativo reconhecido e preservado. Conversão para o editor e substituição por presets gerados ainda não implementadas.'] };
  }

  const dataNode =
    typeof parsed.data === 'object' && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : parsed;

  const liveSetData =
    typeof dataNode.liveSetData === 'object' && dataNode.liveSetData !== null
      ? (dataNode.liveSetData as Record<string, unknown>)
      : undefined;

  const rawPatchList = Array.isArray(liveSetData?.patchList)
    ? liveSetData.patchList
    : Array.isArray(parsed.patchList)
      ? parsed.patchList
      : Array.isArray(dataNode.patchList)
        ? dataNode.patchList
        : [];

  const deviceName =
    (typeof parsed.device === 'string' && parsed.device) ||
    (typeof liveSetData?.device === 'string' && liveSetData.device) ||
    (typeof dataNode.deviceName === 'string' && dataNode.deviceName) ||
    'KATANA BASS';

  if (!deviceName.toUpperCase().includes('KATANA')) {
    warnings.push(
      `O arquivo indica o dispositivo "${deviceName}", diferente de KATANA BASS.`
    );
  }

  if (rawPatchList.length === 0) {
    throw new Error('Nenhum patch encontrado em patchList neste arquivo .tsl.');
  }

  const summaries: LiveSetPatchSummary[] = [];
  const katanaPatches: KatanaPresetParams[] = [];

  rawPatchList.forEach((item, index) => {
    const node =
      typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
    if (!isObject(node.paramSet) || !('UserPatch%Gain' in node.paramSet)) {
      throw new Error('Layout oficial não suportado: ? necessário validar o mapeamento de blocos com um LiveSet real. Nenhum parâmetro foi inventado.');
    }
    const converted = tslPatchNodeToKatanaParams(node, index);
    katanaPatches.push(converted);
    summaries.push({
      index,
      name: converted.name,
      category: converted.category,
      comment: converted.comment,
      device: deviceName,
      slotHint: converted.targetSlot || `CH${index + 1}`,
    });
  });

  const liveSetName =
    (typeof liveSetData?.name === 'string' && liveSetData.name) ||
    (typeof parsed.name === 'string' && parsed.name) ||
    fileName.replace(/\.tsl$/i, '');

  return {
    device: 'katana-110-bass',
    filePath,
    fileName,
    format: 'tsl',
    liveSetName,
    patches: summaries,
    rawContent: rawJson,
    katanaPatches,
    warnings,
  };
}

/**
 * Replaces or appends a patch at `targetSlotIndex` while preserving all other
 * patches (including untouched BOSS Tone Studio `paramSet` hex blocks).
 */
export function mergePatchIntoTsl(
  originalRawJson: string,
  targetSlotIndex: number,
  newPreset: KatanaPresetParams
): string {
  const parsed = JSON.parse(originalRawJson) as Record<string, unknown>;
  const newNode = katanaPresetToTslPatch(newPreset);

  const data = isObject(parsed.data) ? parsed.data : parsed;
  const liveSetData = isObject(data.liveSetData) ? data.liveSetData : undefined;
  const owners = [liveSetData, data, parsed].filter(
    (owner, index, all): owner is Record<string, unknown> =>
      Boolean(owner && Array.isArray(owner.patchList)) && all.indexOf(owner) === index
  );
  const source = owners[0]?.patchList as unknown[] | undefined;
  if (!source || !Number.isInteger(targetSlotIndex) || targetSlotIndex < 0 || targetSlotIndex >= source.length) {
    throw new Error('Escolha um slot existente no arquivo; índice inválido.');
  }
  for (const owner of owners) {
    const list = owner.patchList as unknown[];
    if (JSON.stringify(list) !== JSON.stringify(source)) {
      throw new Error('Arquivo com listas de patches divergentes; alteração cancelada.');
    }
  }
  const oldNode = source[targetSlotIndex];
  if (!isObject(oldNode) || !isObject(oldNode.paramSet)) {
    throw new Error('Patch sem paramSet reconhecido; alteração cancelada.');
  }
  // Unknown official block layouts cannot be converted with invented parameter keys.
  if (!('UserPatch%Gain' in oldNode.paramSet)) {
    throw new Error('Mapeamento deste patch oficial ainda não suportado. O arquivo original foi preservado.');
  }
  for (const owner of owners) {
    const list = [...owner.patchList as unknown[]];
    list[targetSlotIndex] = { ...oldNode, ...newNode,
      paramSet: { ...oldNode.paramSet, ...newNode.paramSet } };
    owner.patchList = list;
  }
  return JSON.stringify(parsed, null, 2);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
