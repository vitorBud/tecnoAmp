import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseKatanaTsl } from '../../shared/formats/katana-bass/tslCodec';
import { parseTankBFile } from '../../shared/formats/tank-b/tankBCodec';
import type { BackupEntry, TargetDeviceId } from '../../shared/types/tone';
import { SerialQueue, writeJsonAtomically } from './persistence';

export class BackupService {
  private readonly queue = new SerialQueue();
  private readonly backupsDir: string;
  private readonly indexFilePath: string;

  constructor(userDataDir: string) {
    this.backupsDir = path.join(userDataDir, 'backups');
    this.indexFilePath = path.join(this.backupsDir, 'index.json');
  }

  private async readIndex(): Promise<BackupEntry[]> {
    try {
      const raw = await fs.readFile(this.indexFilePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('índice de backups inválido.');
      return parsed as BackupEntry[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      return [];
    }
  }

  private async writeIndex(entries: BackupEntry[]): Promise<void> {
    await fs.mkdir(this.backupsDir, { recursive: true });
    await writeJsonAtomically(this.indexFilePath, entries);
  }

  async list(device?: TargetDeviceId): Promise<BackupEntry[]> {
    const entries = await this.readIndex();
    const filtered = device ? entries.filter((e) => e.device === device) : entries;
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createBackupFromBuffer(params: {
    device: TargetDeviceId;
    fileNameHint: string;
    buffer: Buffer;
    patchCount: number;
    sourceDescription: string;
  }): Promise<BackupEntry> {
    return this.queue.run(async () => {
    await fs.mkdir(this.backupsDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeHint = params.fileNameHint.replace(/[^A-Za-z0-9._-]/g, '_');
    const id = `bkp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const storedName = `${stamp}__${id}__${safeHint}`;
    const filePath = path.join(this.backupsDir, storedName);

    await fs.writeFile(filePath, params.buffer);
    const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');

    const entry: BackupEntry = {
      id,
      device: params.device,
      fileName: storedName,
      filePath,
      createdAt: new Date().toISOString(),
      sha256,
      byteLength: params.buffer.byteLength,
      patchCount: params.patchCount,
      sourceDescription: params.sourceDescription,
    };

    const existing = await this.readIndex();
    existing.unshift(entry);
    await this.writeIndex(existing);
    return entry;
    });
  }

  async readAndVerifyBackup(backupId: string): Promise<{
    entry: BackupEntry;
    buffer: Buffer;
    integrityVerified: boolean;
    computedSha256: string;
    parseWarnings: string[];
  }> {
    const entries = await this.readIndex();
    const entry = entries.find((item) => item.id === backupId);
    if (!entry) {
      throw new Error(`Backup não encontrado: ${backupId}`);
    }

    if (path.dirname(path.resolve(entry.filePath)) !== path.resolve(this.backupsDir)) {
      throw new Error('Caminho do backup fora do cofre.');
    }
    const buffer = await fs.readFile(entry.filePath);
    const computedSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const integrityVerified = computedSha256 === entry.sha256;

    let parseWarnings: string[] = [];
    if (integrityVerified) {
      try {
        parseWarnings = entry.device === 'katana-110-bass'
          ? parseKatanaTsl(buffer.toString('utf-8'), entry.filePath, entry.fileName).warnings
          : parseTankBFile(new Uint8Array(buffer), entry.filePath, entry.fileName).warnings;
      } catch (error) {
        parseWarnings = [error instanceof Error ? error.message : String(error)];
      }
    }

    return {
      entry,
      buffer,
      integrityVerified,
      computedSha256,
      parseWarnings,
    };
  }
}
