import { describe, expect, it } from 'vitest';
import {
  decodeTankB21Bytes,
  describeTankB21Bytes,
  encodeTankB21Bytes,
  parseTankBFile,
  validateTankBPreset,
} from '../src/shared/formats/tank-b/tankBCodec';
import { generateCanonicalBassTone } from '../src/shared/generator/toneGenerator';

describe('M-VAVE TANK-B (Etapa 2) — Codec Binário 21 bytes', () => {
  it('codifica e decodifica 21 bytes respeitando offset -1 de pré-amp e raw + 1 de FX', () => {
    const tone = generateCanonicalBassTone({
      strings: 4,
      pickup: 'passive',
      technique: 'fingerstyle',
      archetype: 'worship-ambient',
      variationSeed: 0,
    });

    expect(validateTankBPreset(tone.tankB)).toEqual([]);

    const bytes = encodeTankB21Bytes(tone.tankB);
    expect(bytes).toHaveLength(21);
    expect(bytes[1]).toBe(tone.tankB.preampModel - 1);

    const decoded = decodeTankB21Bytes(bytes, tone.tankB.name, tone.tankB.targetSlot);
    expect(decoded.preampModel).toBe(tone.tankB.preampModel);
    expect(decoded.gain).toBe(tone.tankB.gain);
    expect(decoded.modulation.type).toBe(tone.tankB.modulation.type);
    expect(decoded.modulation.level).toBe(tone.tankB.modulation.level);
    expect(decoded.irCabSlot).toBe(tone.tankB.irCabSlot);

    const breakdown = describeTankB21Bytes(tone.tankB);
    expect(breakdown).toHaveLength(21);
  });

  it('faz parse de arquivo binário bruto .tkb de 21 bytes com aviso de validação M-EFCS', () => {
    const tone = generateCanonicalBassTone({
      strings: 5,
      pickup: 'active',
      technique: 'pick',
      archetype: 'rock-valvulado',
      variationSeed: 2,
    });
    const bytes = encodeTankB21Bytes(tone.tankB);
    const imported = parseTankBFile(bytes, '/tmp/rock.tkb', 'rock.tkb');

    expect(imported.device).toBe('mvave-tank-b');
    expect(imported.patches).toHaveLength(1);
    expect(imported.warnings.length).toBeGreaterThan(0);
  });
});
