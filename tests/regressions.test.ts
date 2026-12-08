import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BackupService } from '../src/main/services/backupService';
import { generateCanonicalBassTone } from '../src/shared/generator/toneGenerator';
import { mergePatchIntoTsl, parseKatanaTsl, serializeKatanaTsl } from '../src/shared/formats/katana-bass/tslCodec';
import { mergeTankBSlot, serializeTankBBundleJson, encodeTankB21Bytes } from '../src/shared/formats/tank-b/tankBCodec';
import { createDefaultValidationMatrix, areAllFiveStepsPassed } from '../src/shared/validation/validationMatrix';
import { ValidationStore } from '../src/main/services/validationStore';

const tone = () => generateCanonicalBassTone({ strings: 4, pickup: 'passive', technique: 'fingerstyle', archetype: 'rock-valvulado', variationSeed: 0 });

describe('Regressões de perda de dados e homologação', () => {
  it('reconhece nomes no layout nativo sem fabricar parâmetros de edição', () => {
    const raw = JSON.stringify({ name: 'Referência', device: 'KATANA BASS', formatRev: '0000', data: [[{
      memo: 'Preservar', paramSet: { 'UserPatch%PatchName': Array.from('NATIVE'.padEnd(16), (c) => c.charCodeAt(0).toString(16)), 'UserPatch%Knob': ['32'] },
    }]] });
    const imported = parseKatanaTsl(raw);
    expect(imported.patches[0].name).toBe('NATIVE');
    expect(imported.rawContent).toBe(raw);
    expect(imported.katanaPatches).toBeUndefined();
    expect(() => mergePatchIntoTsl(raw, 0, tone().katana)).toThrow();
  });

  it('serializa gravações concorrentes de backups e homologação sem perder registros', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tecnoamp-concurrency-'));
    try {
      const backups = new BackupService(dir);
      await Promise.all(Array.from({ length: 8 }, () => backups.createBackupFromBuffer({ device: 'katana-110-bass', fileNameHint: 'same.tsl', buffer: Buffer.from('{}'), patchCount: 0, sourceDescription: 'Concorrência' })));
      const entries = await backups.list();
      expect(entries).toHaveLength(8);
      expect(new Set(entries.map((entry) => entry.filePath)).size).toBe(8);
      const store = new ValidationStore(dir);
      await store.load();
      await Promise.all([
        store.updateRecord('katana-110-bass', 'windows-10-11', { officialEditorVersion: '1' }),
        store.updateRecord('katana-110-bass', 'windows-10-11', { firmwareVersion: '2' }),
      ]);
      const record = await store.getRecord('katana-110-bass', 'windows-10-11');
      expect(record?.officialEditorVersion).toBe('1');
      expect(record?.firmwareVersion).toBe('2');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
  it('altera o mesmo slot em listas duplicadas e em data.liveSetData sem perder metadados', () => {
    const original = JSON.parse(serializeKatanaTsl([tone().katana, tone().katana]));
    original.liveSetData.patchList[1].paramSet.unknownBlock = 'ABCDEF';
    original.patchList = structuredClone(original.liveSetData.patchList);
    const raw = JSON.stringify({ data: original, metadata: { preserved: true } });
    const preset = { ...tone().katana, name: 'NOVO' };
    const merged = JSON.parse(mergePatchIntoTsl(raw, 1, preset));
    expect(merged.data.liveSetData.patchList).toEqual(merged.data.patchList);
    expect(merged.data.patchList[0]).toEqual(original.patchList[0]);
    expect(merged.data.patchList[1].paramSet.unknownBlock).toBe('ABCDEF');
    expect(merged.metadata).toEqual({ preserved: true });
    expect(parseKatanaTsl(JSON.stringify(merged)).patches[1].name).toBe('NOVO');
  });

  it('rejeita índices inválidos, layouts desconhecidos e listas divergentes', () => {
    const raw = serializeKatanaTsl([tone().katana]);
    for (const index of [-1, 1, 0.5, NaN]) expect(() => mergePatchIntoTsl(raw, index, tone().katana)).toThrow();
    expect(() => parseKatanaTsl('null')).toThrow();
    expect(() => parseKatanaTsl('{"patchList":[{"paramSet":{"UserPatch%Patch_0":"00"}}]}')).toThrow();
    const conflicting = JSON.parse(raw);
    conflicting.patchList[0].name = 'DIVERGENTE';
    expect(() => mergePatchIntoTsl(JSON.stringify(conflicting), 0, tone().katana)).toThrow();
  });

  it('preserva os demais presets e o slot de destino no banco TANK-B', () => {
    const first = { ...tone().tankB, targetSlot: '3A' };
    const second = { ...tone().tankB, targetSlot: '3B' };
    const raw = new TextEncoder().encode(serializeTankBBundleJson([first, second], 'Banco'));
    const merged = JSON.parse(mergeTankBSlot(raw, 1, { ...tone().tankB, name: 'NOVO' }));
    const original = JSON.parse(new TextDecoder().decode(raw));
    expect(merged.presets[0]).toEqual(original.presets[0]);
    expect(merged.presets[1].targetSlot).toBe('3B');
    expect(merged.presets[1].name).toBe('NOVO');
    expect(merged.bankName).toBe('Banco');
    expect(() => mergeTankBSlot(raw, 2, tone().tankB)).toThrow();
    expect(() => encodeTankB21Bytes({ ...first, gain: NaN })).toThrow();
  });

  it('detecta adulteração mesmo quando o backup deixou de ser JSON válido', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tecnoamp-integrity-'));
    try {
      const service = new BackupService(dir);
      const entry = await service.createBackupFromBuffer({ device: 'katana-110-bass', fileNameHint: 'original.tsl', buffer: Buffer.from(serializeKatanaTsl([tone().katana])), patchCount: 1, sourceDescription: 'Teste' });
      await fs.writeFile(entry.filePath, 'JSON corrompido');
      const result = await service.readAndVerifyBackup(entry.id);
      expect(result.integrityVerified).toBe(false);
      expect(result.computedSha256).not.toBe(entry.sha256);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('não considera checklist vazio nem versões ausentes como homologação', () => {
    const record = createDefaultValidationMatrix().records[0];
    expect(areAllFiveStepsPassed({ ...record, steps: {} as typeof record.steps })).toBe(false);
    const steps = { generate: true, export: true, officialEditorImport: true, slotWrite: true, backupRestore: true };
    expect(areAllFiveStepsPassed({ ...record, steps })).toBe(false);
    expect(areAllFiveStepsPassed({ ...record, steps, osVersionTested: 'Windows 11', officialEditorVersion: '1', firmwareVersion: '1' })).toBe(true);
  });
});
