import { describe, expect, it } from 'vitest';
import {
  buildRolandDt1Frame,
  computeRolandChecksum,
  encodeKatanaPresetToSysExFrames,
} from '../src/shared/formats/katana-bass/sysexCodec';
import {
  decodePatchNameHex16,
  encodePatchNameHex16,
  mergePatchIntoTsl,
  parseKatanaTsl,
  serializeKatanaTsl,
  validateKatanaPreset,
} from '../src/shared/formats/katana-bass/tslCodec';
import { generateCanonicalBassTone } from '../src/shared/generator/toneGenerator';

describe('BOSS KATANA-110 BASS — Gerador, .tsl e SysEx', () => {
  it('ativa PAD -10 dB automaticamente para baixo ativo e gera parâmetros válidos', () => {
    const tone = generateCanonicalBassTone({
      strings: 5,
      pickup: 'active',
      technique: 'slap',
      archetype: 'slap-moderno',
      variationSeed: 3,
    });

    expect(tone.katana.pad).toBe(true);
    expect(tone.katana.ampType).toBe('MODERN');
    expect(validateKatanaPreset(tone.katana)).toEqual([]);
  });

  it('codifica e decodifica o nome ASCII de 16 bytes em UserPatch%Patch_0', () => {
    const hex = encodePatchNameHex16('SLAP MODERNO');
    expect(hex).toHaveLength(32);
    expect(decodePatchNameHex16(hex)).toBe('SLAP MODERNO');
  });

  it('serializa e reimporta LiveSet .tsl preservando todos os parâmetros', () => {
    const tone = generateCanonicalBassTone({
      strings: 4,
      pickup: 'passive',
      technique: 'fingerstyle',
      archetype: 'rock-valvulado',
      variationSeed: 0,
    });
    tone.katana.targetSlot = 'CH2';

    const tsl = serializeKatanaTsl([tone.katana], 'Meu LiveSet Baixo');
    const parsed = parseKatanaTsl(tsl, '/tmp/meu.tsl', 'meu.tsl');

    expect(parsed.warnings).toEqual([]);
    expect(parsed.liveSetName).toBe('Meu LiveSet Baixo');
    expect(parsed.patches).toHaveLength(1);
    expect(parsed.katanaPatches?.[0].targetSlot).toBe('CH2');
    expect(parsed.katanaPatches?.[0].ampType).toBe('VINTAGE');
  });

  it('substitui apenas o slot escolhido no .tsl mantendo os outros patches intactos', () => {
    const rawOriginal = JSON.stringify({
      formatRev: '0001',
      device: 'KATANA BASS',
      liveSetData: {
        name: 'Backup Original',
        patchList: [
          { name: 'ORIGINAL CH1', comment: '', category: 'CLEAN', paramSet: { raw: 'KEEP_ME' } },
          { name: 'ORIGINAL CH2', comment: '', category: 'ROCK', paramSet: { raw: 'REPLACE_ME', 'UserPatch%Gain': 50 } },
        ],
      },
    });

    const newTone = generateCanonicalBassTone({
      strings: 4,
      pickup: 'passive',
      technique: 'pick',
      archetype: 'metal-drive',
      variationSeed: 1,
    });
    newTone.katana.targetSlot = 'CH2';

    const merged = mergePatchIntoTsl(rawOriginal, 1, newTone.katana);
    const parsedBack = JSON.parse(merged);

    expect(parsedBack.liveSetData.patchList[0].name).toBe('ORIGINAL CH1');
    expect(parsedBack.liveSetData.patchList[0].paramSet.raw).toBe('KEEP_ME');
    expect(parsedBack.liveSetData.patchList[1].name).toBe('METAL DRIVE');
  });

  it('calcula checksum Roland 7-bit válido nos quadros SysEx DT1', () => {
    const frame = buildRolandDt1Frame([0x10, 0x00, 0x00, 0x00], [0x01, 0x02]);
    expect(frame[0]).toBe(0xf0);
    expect(frame[1]).toBe(0x41);
    expect(frame[frame.length - 1]).toBe(0xf7);

    const addrAndData = frame.slice(8, -2);
    const checksum = frame[frame.length - 2];
    expect(checksum).toBe(computeRolandChecksum(addrAndData));
    expect((addrAndData.reduce((a, b) => a + b, 0) + checksum) % 128).toBe(0);

    const tone = generateCanonicalBassTone({
      strings: 4,
      pickup: 'passive',
      technique: 'fingerstyle',
      archetype: 'studio-di-limpo',
      variationSeed: 0,
    });
    const frames = encodeKatanaPresetToSysExFrames(tone.katana);
    expect(frames.length).toBeGreaterThanOrEqual(4);
  });
});
