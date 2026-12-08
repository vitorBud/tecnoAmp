import type {
  CanonicalBassTone,
  InstrumentProfile,
  KatanaPresetParams,
  TankBPresetParams,
  ToneArchetypeId,
} from '../types/tone';

export interface ArchetypeDescriptor {
  id: ToneArchetypeId;
  label: string;
  subtitle: string;
  category: string;
  ledRgb: [number, number, number];
}

export const TONE_ARCHETYPES: ArchetypeDescriptor[] = [
  {
    id: 'rock-valvulado',
    label: 'Rock Clássico Valvulado',
    subtitle: 'Médios encorpados, saturação orgânica e ataque firme de paleta ou dedos.',
    category: 'ROCK',
    ledRgb: [245, 130, 32],
  },
  {
    id: 'slap-moderno',
    label: 'Slap Moderno Definido',
    subtitle: 'Graves rápidos, médios escavados na medida e agudos estalados com compressor.',
    category: 'SLAP',
    ledRgb: [56, 189, 248],
  },
  {
    id: 'funk-envelope',
    label: 'Funk & Envelope Filter',
    subtitle: 'Groove percussivo com T.Wah responsivo e blend paralelo preservando o grave.',
    category: 'FUNK',
    ledRgb: [168, 85, 247],
  },
  {
    id: 'reggae-subgrave',
    label: 'Reggae / Dub Subgrave',
    subtitle: 'Subgrave profundo e redondo, médios controlados e agudos suaves.',
    category: 'REGGAE',
    ledRgb: [34, 197, 94],
  },
  {
    id: 'metal-drive',
    label: 'Metal / Drive Agressivo',
    subtitle: 'Drive cortante nos médios-agudos com sinal limpo paralelo para peso contínuo.',
    category: 'METAL',
    ledRgb: [239, 68, 68],
  },
  {
    id: 'jazz-fusion',
    label: 'Jazz / Fusion Articulado',
    subtitle: 'Resposta linear, definição de notas no braço e leve ambiência estéreo.',
    category: 'JAZZ',
    ledRgb: [250, 204, 21],
  },
  {
    id: 'worship-ambient',
    label: 'Worship / Ambient Clean',
    subtitle: 'Base limpa sólida com chorus sutil, delay rítmico e reverb amplo.',
    category: 'WORSHIP',
    ledRgb: [99, 102, 241],
  },
  {
    id: 'studio-di-limpo',
    label: 'Estúdio DI Transparente',
    subtitle: 'Timbre fiel ao instrumento, compressão leve e saída direta balanceada.',
    category: 'STUDIO',
    ledRgb: [20, 184, 166],
  },
];

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function deterministicDelta(seed: number, salt: number, range: number): number {
  if (seed === 0) return 0;
  const x = Math.sin((seed + 1) * (salt + 17) * 12.9898) * 43758.5453;
  const frac = x - Math.floor(x);
  return Math.round((frac * 2 - 1) * range);
}

function sanitizePatchName(raw: string, maxLen = 16): string {
  const ascii = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 _\-+]/g, '')
    .trim();
  return (ascii || 'TECNOAMP BASS').slice(0, maxLen);
}

function createBaseKatana(
  archetype: ToneArchetypeId,
  seed: number
): Omit<KatanaPresetParams, 'pad' | 'targetSlot'> {
  const d = (salt: number, range = 4) => deterministicDelta(seed, salt, range);

  switch (archetype) {
    case 'rock-valvulado':
      return {
        name: sanitizePatchName('ROCK VALVULADO'),
        comment: 'Gerado no TecnoAmp: pegada clássica valvulada com blend.',
        category: 'ROCK',
        ampType: 'VINTAGE',
        shape: 'OFF',
        gain: clamp(62 + d(1)),
        volume: clamp(74 + d(2, 2)),
        blendEnabled: true,
        dryLevel: clamp(42 + d(3)),
        eq: {
          bass: clamp(58 + d(4)),
          lowMid: clamp(60 + d(5)),
          lowMidFreq: '250Hz',
          highMid: clamp(56 + d(6)),
          highMidFreq: '1.6kHz',
          treble: clamp(52 + d(7)),
        },
        comp: { enabled: true, model: 'FAT COMP', level: clamp(48 + d(8)) },
        drive: { enabled: true, model: 'BASS OD', level: clamp(36 + d(9)) },
        fx1: { enabled: false, model: 'CHORUS', level: 25 },
        fx2: { enabled: false, model: 'PLATE REVERB', level: 18, tapMs: 360 },
        noiseSuppressor: { enabled: true, threshold: 26 },
        lineOutAirFeel: 'LIVE',
        powerControl: 'MAX',
      };

    case 'slap-moderno':
      return {
        name: sanitizePatchName('SLAP MODERNO'),
        comment: 'Gerado no TecnoAmp: ataque rápido, médios recortados e brilho definido.',
        category: 'SLAP',
        ampType: 'MODERN',
        shape: 'MID_SCOOP',
        gain: clamp(44 + d(1)),
        volume: clamp(78 + d(2, 2)),
        blendEnabled: true,
        dryLevel: clamp(35 + d(3)),
        eq: {
          bass: clamp(66 + d(4)),
          lowMid: clamp(38 + d(5)),
          lowMidFreq: '250Hz',
          highMid: clamp(62 + d(6)),
          highMidFreq: '3.2kHz',
          treble: clamp(68 + d(7)),
        },
        comp: { enabled: true, model: 'BOSS COMP', level: clamp(64 + d(8)) },
        drive: { enabled: false, model: 'BOOSTER', level: 22 },
        fx1: { enabled: true, model: 'ENHANCER', level: clamp(46 + d(9)) },
        fx2: { enabled: true, model: 'PLATE REVERB', level: clamp(20 + d(10, 3)), tapMs: 320 },
        noiseSuppressor: { enabled: true, threshold: 22 },
        lineOutAirFeel: 'REC',
        powerControl: 'MAX',
      };

    case 'funk-envelope':
      return {
        name: sanitizePatchName('FUNK T-WAH'),
        comment: 'Gerado no TecnoAmp: groove percussivo com filtro T.Wah e blend.',
        category: 'FUNK',
        ampType: 'MODERN',
        shape: 'BRIGHT',
        gain: clamp(46 + d(1)),
        volume: clamp(76 + d(2, 2)),
        blendEnabled: true,
        dryLevel: clamp(48 + d(3)),
        eq: {
          bass: clamp(58 + d(4)),
          lowMid: clamp(54 + d(5)),
          lowMidFreq: '500Hz',
          highMid: clamp(64 + d(6)),
          highMidFreq: '1.6kHz',
          treble: clamp(58 + d(7)),
        },
        comp: { enabled: true, model: 'LIGHT COMP', level: clamp(52 + d(8)) },
        drive: { enabled: false, model: 'BOOSTER', level: 28 },
        fx1: { enabled: true, model: 'T.WAH', level: clamp(68 + d(9)) },
        fx2: { enabled: false, model: 'DIGITAL DELAY', level: 20, tapMs: 380 },
        noiseSuppressor: { enabled: true, threshold: 20 },
        lineOutAirFeel: 'LIVE',
        powerControl: 'MAX',
      };

    case 'reggae-subgrave':
      return {
        name: sanitizePatchName('REGGAE SUBGRAVE'),
        comment: 'Gerado no TecnoAmp: subgrave cheio e agudos fechados estilo dub.',
        category: 'REGGAE',
        ampType: 'VINTAGE',
        shape: 'OFF',
        gain: clamp(38 + d(1)),
        volume: clamp(80 + d(2, 2)),
        blendEnabled: true,
        dryLevel: clamp(30 + d(3)),
        eq: {
          bass: clamp(76 + d(4)),
          lowMid: clamp(62 + d(5)),
          lowMidFreq: '125Hz',
          highMid: clamp(32 + d(6)),
          highMidFreq: '800Hz',
          treble: clamp(24 + d(7)),
        },
        comp: { enabled: true, model: 'FAT COMP', level: clamp(60 + d(8)) },
        drive: { enabled: false, model: 'BASS OD', level: 15 },
        fx1: { enabled: false, model: 'HEAVY OCTAVE', level: 30 },
        fx2: { enabled: true, model: 'TAPE ECHO', level: clamp(22 + d(9, 3)), tapMs: 440 },
        noiseSuppressor: { enabled: false, threshold: 15 },
        lineOutAirFeel: 'BLEND',
        powerControl: 'MAX',
      };

    case 'metal-drive':
      return {
        name: sanitizePatchName('METAL DRIVE'),
        comment: 'Gerado no TecnoAmp: distorção agressiva mantendo definição nos graves.',
        category: 'METAL',
        ampType: 'MODERN',
        shape: 'WIDE',
        gain: clamp(70 + d(1)),
        volume: clamp(75 + d(2, 2)),
        blendEnabled: true,
        dryLevel: clamp(54 + d(3)),
        eq: {
          bass: clamp(60 + d(4)),
          lowMid: clamp(46 + d(5)),
          lowMidFreq: '250Hz',
          highMid: clamp(72 + d(6)),
          highMidFreq: '1.6kHz',
          treble: clamp(66 + d(7)),
        },
        comp: { enabled: true, model: 'BOSS LIMITER', level: clamp(58 + d(8)) },
        drive: { enabled: true, model: 'BASS DS', level: clamp(66 + d(9)) },
        fx1: { enabled: false, model: 'ENHANCER', level: 35 },
        fx2: { enabled: false, model: 'PLATE REVERB', level: 12, tapMs: 300 },
        noiseSuppressor: { enabled: true, threshold: clamp(48 + d(10)) },
        lineOutAirFeel: 'REC',
        powerControl: 'MAX',
      };

    case 'jazz-fusion':
      return {
        name: sanitizePatchName('JAZZ FUSION'),
        comment: 'Gerado no TecnoAmp: clareza no braço e resposta dinâmica fiel.',
        category: 'JAZZ',
        ampType: 'FLAT',
        shape: 'OFF',
        gain: clamp(36 + d(1)),
        volume: clamp(78 + d(2, 2)),
        blendEnabled: false,
        dryLevel: 0,
        eq: {
          bass: clamp(52 + d(4)),
          lowMid: clamp(56 + d(5)),
          lowMidFreq: '250Hz',
          highMid: clamp(60 + d(6)),
          highMidFreq: '800Hz',
          treble: clamp(54 + d(7)),
        },
        comp: { enabled: true, model: 'MILD COMP', level: clamp(38 + d(8)) },
        drive: { enabled: false, model: 'BOOSTER', level: 18 },
        fx1: { enabled: true, model: 'CHORUS', level: clamp(24 + d(9, 3)) },
        fx2: { enabled: true, model: 'HALL REVERB', level: clamp(22 + d(10, 3)), tapMs: 420 },
        noiseSuppressor: { enabled: false, threshold: 16 },
        lineOutAirFeel: 'REC',
        powerControl: 'MAX',
      };

    case 'worship-ambient':
      return {
        name: sanitizePatchName('WORSHIP AMBIENT'),
        comment: 'Gerado no TecnoAmp: base quente e espaçosa para condução moderna.',
        category: 'WORSHIP',
        ampType: 'VINTAGE',
        shape: 'WIDE',
        gain: clamp(48 + d(1)),
        volume: clamp(76 + d(2, 2)),
        blendEnabled: true,
        dryLevel: clamp(40 + d(3)),
        eq: {
          bass: clamp(62 + d(4)),
          lowMid: clamp(54 + d(5)),
          lowMidFreq: '125Hz',
          highMid: clamp(50 + d(6)),
          highMidFreq: '1.6kHz',
          treble: clamp(52 + d(7)),
        },
        comp: { enabled: true, model: 'BOSS COMP', level: clamp(55 + d(8)) },
        drive: { enabled: true, model: 'BASS DI', level: clamp(28 + d(9)) },
        fx1: { enabled: true, model: 'CHORUS', level: clamp(34 + d(10)) },
        fx2: { enabled: true, model: 'ANALOG DELAY', level: clamp(38 + d(11)), tapMs: 480 },
        noiseSuppressor: { enabled: true, threshold: 20 },
        lineOutAirFeel: 'BLEND',
        powerControl: 'MAX',
      };

    case 'studio-di-limpo':
    default:
      return {
        name: sanitizePatchName('STUDIO DI LIMPO'),
        comment: 'Gerado no TecnoAmp: timbre direto de estúdio com controle de picos.',
        category: 'STUDIO',
        ampType: 'FLAT',
        shape: 'OFF',
        gain: clamp(34 + d(1)),
        volume: clamp(82 + d(2, 2)),
        blendEnabled: true,
        dryLevel: clamp(50 + d(3)),
        eq: {
          bass: clamp(52 + d(4)),
          lowMid: clamp(50 + d(5)),
          lowMidFreq: '250Hz',
          highMid: clamp(52 + d(6)),
          highMidFreq: '1.6kHz',
          treble: clamp(54 + d(7)),
        },
        comp: { enabled: true, model: 'LIGHT COMP', level: clamp(42 + d(8)) },
        drive: { enabled: false, model: 'BASS DI', level: 20 },
        fx1: { enabled: false, model: 'ENHANCER', level: 20 },
        fx2: { enabled: false, model: 'PLATE REVERB', level: 14, tapMs: 360 },
        noiseSuppressor: { enabled: true, threshold: 18 },
        lineOutAirFeel: 'REC',
        powerControl: 'MAX',
      };
  }
}

function createBaseTankB(
  archetype: ToneArchetypeId,
  seed: number,
  ledRgb: [number, number, number]
): TankBPresetParams {
  const d = (salt: number, range = 4) => deterministicDelta(seed, salt, range);

  switch (archetype) {
    case 'rock-valvulado':
      return {
        name: sanitizePatchName('ROCK VALVULA', 12),
        comment: 'Etapa 2 (TANK-B): simulação valvulada clássica.',
        targetSlot: '1A',
        ampEnabled: true,
        preampModel: 2, // SVT Classic style
        gain: clamp(60 + d(1)),
        volume: clamp(74 + d(2, 2)),
        eq: { bass: clamp(58 + d(3)), middle: clamp(60 + d(4)), treble: clamp(52 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(48 + d(6)),
        noiseGate: 26,
        modulation: { type: 'OFF', level: 0 },
        delay: { enabled: false, mix: 0, timeMs: 360 },
        reverb: { enabled: false, level: 0 },
        irCabSlot: 2,
        ledColorRgb: ledRgb,
      };

    case 'slap-moderno':
      return {
        name: sanitizePatchName('SLAP MODERNO', 12),
        comment: 'Etapa 2 (TANK-B): punch moderno e compressor forte.',
        targetSlot: '1B',
        ampEnabled: true,
        preampModel: 6, // LittleMark / Modern clean style
        gain: clamp(44 + d(1)),
        volume: clamp(78 + d(2, 2)),
        eq: { bass: clamp(66 + d(3)), middle: clamp(38 + d(4)), treble: clamp(68 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(66 + d(6)),
        noiseGate: 22,
        modulation: { type: 'OFF', level: 0 },
        delay: { enabled: false, mix: 0, timeMs: 320 },
        reverb: { enabled: true, level: 22 },
        irCabSlot: 4,
        ledColorRgb: ledRgb,
      };

    case 'funk-envelope':
      return {
        name: sanitizePatchName('FUNK GROOVE', 12),
        comment: 'Etapa 2 (TANK-B): definição percussiva com phaser sutil.',
        targetSlot: '1C',
        ampEnabled: true,
        preampModel: 3, // Aguilar DB style
        gain: clamp(46 + d(1)),
        volume: clamp(76 + d(2, 2)),
        eq: { bass: clamp(58 + d(3)), middle: clamp(58 + d(4)), treble: clamp(60 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(52 + d(6)),
        noiseGate: 20,
        modulation: { type: 'PHASER', level: clamp(46 + d(7)) },
        delay: { enabled: false, mix: 0, timeMs: 380 },
        reverb: { enabled: false, level: 0 },
        irCabSlot: 3,
        ledColorRgb: ledRgb,
      };

    case 'reggae-subgrave':
      return {
        name: sanitizePatchName('REGGAE SUB', 12),
        comment: 'Etapa 2 (TANK-B): subgrave encorpado e eco suave.',
        targetSlot: '1D',
        ampEnabled: true,
        preampModel: 7, // F-2B / Vintage warm style
        gain: clamp(38 + d(1)),
        volume: clamp(80 + d(2, 2)),
        eq: { bass: clamp(76 + d(3)), middle: clamp(54 + d(4)), treble: clamp(26 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(58 + d(6)),
        noiseGate: 15,
        modulation: { type: 'OFF', level: 0 },
        delay: { enabled: true, mix: 24, timeMs: 440 },
        reverb: { enabled: false, level: 0 },
        irCabSlot: 1,
        ledColorRgb: ledRgb,
      };

    case 'metal-drive':
      return {
        name: sanitizePatchName('METAL DRIVE', 12),
        comment: 'Etapa 2 (TANK-B): alto ganho e ataque definido.',
        targetSlot: '2A',
        ampEnabled: true,
        preampModel: 8, // Darkglass / High-gain style
        gain: clamp(74 + d(1)),
        volume: clamp(74 + d(2, 2)),
        eq: { bass: clamp(60 + d(3)), middle: clamp(58 + d(4)), treble: clamp(68 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(56 + d(6)),
        noiseGate: clamp(48 + d(7)),
        modulation: { type: 'OFF', level: 0 },
        delay: { enabled: false, mix: 0, timeMs: 300 },
        reverb: { enabled: false, level: 0 },
        irCabSlot: 6,
        ledColorRgb: ledRgb,
      };

    case 'jazz-fusion':
      return {
        name: sanitizePatchName('JAZZ FUSION', 12),
        comment: 'Etapa 2 (TANK-B): timbre articulado com chorus leve.',
        targetSlot: '2B',
        ampEnabled: true,
        preampModel: 1,
        gain: clamp(36 + d(1)),
        volume: clamp(78 + d(2, 2)),
        eq: { bass: clamp(52 + d(3)), middle: clamp(58 + d(4)), treble: clamp(54 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(38 + d(6)),
        noiseGate: 16,
        modulation: { type: 'CHORUS', level: 26 },
        delay: { enabled: false, mix: 0, timeMs: 420 },
        reverb: { enabled: true, level: 24 },
        irCabSlot: 5,
        ledColorRgb: ledRgb,
      };

    case 'worship-ambient':
      return {
        name: sanitizePatchName('WORSHIP AMB', 12),
        comment: 'Etapa 2 (TANK-B): base limpa espaçosa com delay e reverb.',
        targetSlot: '2C',
        ampEnabled: true,
        preampModel: 5,
        gain: clamp(48 + d(1)),
        volume: clamp(76 + d(2, 2)),
        eq: { bass: clamp(62 + d(3)), middle: clamp(52 + d(4)), treble: clamp(52 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(54 + d(6)),
        noiseGate: 20,
        modulation: { type: 'CHORUS', level: 32 },
        delay: { enabled: true, mix: 36, timeMs: 480 },
        reverb: { enabled: true, level: 42 },
        irCabSlot: 3,
        ledColorRgb: ledRgb,
      };

    case 'studio-di-limpo':
    default:
      return {
        name: sanitizePatchName('STUDIO DI', 12),
        comment: 'Etapa 2 (TANK-B): timbre limpo e equilibrado para linha.',
        targetSlot: '2D',
        ampEnabled: true,
        preampModel: 1,
        gain: clamp(34 + d(1)),
        volume: clamp(82 + d(2, 2)),
        eq: { bass: clamp(52 + d(3)), middle: clamp(50 + d(4)), treble: clamp(54 + d(5)) },
        compressorEnabled: true,
        compressorLevel: clamp(42 + d(6)),
        noiseGate: 18,
        modulation: { type: 'OFF', level: 0 },
        delay: { enabled: false, mix: 0, timeMs: 360 },
        reverb: { enabled: false, level: 0 },
        irCabSlot: 1,
        ledColorRgb: ledRgb,
      };
  }
}

export function generateCanonicalBassTone(profile: InstrumentProfile): CanonicalBassTone {
  if (!profile || ![4, 5, 6].includes(profile.strings) ||
      !['active', 'passive'].includes(profile.pickup) ||
      !['fingerstyle', 'pick', 'slap'].includes(profile.technique) ||
      !TONE_ARCHETYPES.some((item) => item.id === profile.archetype) ||
      !Number.isInteger(profile.variationSeed) || profile.variationSeed < 0 || profile.variationSeed > 99) {
    throw new Error('Perfil de instrumento inválido. Escolha os valores disponíveis no gerador.');
  }
  const descriptor =
    TONE_ARCHETYPES.find((item) => item.id === profile.archetype) ?? TONE_ARCHETYPES[0];

  const katanaBase = createBaseKatana(profile.archetype, profile.variationSeed);
  const tankB = createBaseTankB(profile.archetype, profile.variationSeed, [...descriptor.ledRgb]);

  const katana: KatanaPresetParams = {
    ...katanaBase,
    targetSlot: 'CH1',
    pad: profile.pickup === 'active',
  };

  // Compensações reais por instrumento e técnica
  if (profile.strings >= 5) {
    // 5 e 6 cordas (Si grave): limpa leve excesso de sub para não embolar
    katana.eq.bass = clamp(katana.eq.bass - 4);
    katana.eq.lowMid = clamp(katana.eq.lowMid + 3);
    tankB.eq.bass = clamp(tankB.eq.bass - 4);
    tankB.eq.middle = clamp(tankB.eq.middle + 3);
  }

  if (profile.technique === 'pick') {
    katana.eq.highMid = clamp(katana.eq.highMid + 5);
    katana.gain = clamp(katana.gain + 4);
    tankB.eq.middle = clamp(tankB.eq.middle + 4);
    tankB.gain = clamp(tankB.gain + 4);
  } else if (profile.technique === 'slap') {
    katana.eq.treble = clamp(katana.eq.treble + 6);
    katana.comp.enabled = true;
    katana.comp.level = clamp(Math.max(katana.comp.level, 58));
    tankB.eq.treble = clamp(tankB.eq.treble + 6);
    tankB.compressorEnabled = true;
    tankB.compressorLevel = clamp(Math.max(tankB.compressorLevel, 58));
  }

  if (profile.pickup === 'active') {
    // Pré-amp ativo já entrega sinal mais alto
    katana.gain = clamp(katana.gain - 5);
    tankB.gain = clamp(tankB.gain - 5);
  }

  const techTag =
    profile.technique === 'pick' ? 'PALHETA' : profile.technique === 'slap' ? 'SLAP' : 'DEDOS';
  const stringsTag = `${profile.strings}C`;

  katana.comment = `${katanaBase.comment} (${stringsTag}, ${
    profile.pickup === 'active' ? 'Ativo / PAD -10dB' : 'Passivo'
  }, ${techTag})`;
  tankB.comment = `${tankB.comment} (${stringsTag}, ${techTag})`;

  return {
    id: `tone-${profile.archetype}-${profile.strings}c-${profile.pickup}-${profile.technique}-v${profile.variationSeed}`,
    name: descriptor.label,
    description: `${descriptor.subtitle} Configurado para baixo ${stringsTag} (${
      profile.pickup === 'active' ? 'ativo' : 'passivo'
    }) tocado com ${techTag.toLowerCase()}.`,
    createdAt: new Date().toISOString(),
    profile: { ...profile },
    katana,
    tankB,
  };
}
