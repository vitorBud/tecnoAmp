import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseKatanaTsl } from '../../shared/formats/katana-bass/tslCodec';
import { parseTankBFile } from '../../shared/formats/tank-b/tankBCodec';
import type { BackupEntry, TargetDeviceId } from '../../shared/types/tone';

export class BackupService {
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
      return Array.isArray(parsed) ? (parsed as BackupEntry[]) : [];
    } catch {
      return [];
    }
  }

  private async writeIndex(entries: BackupEntry[]): Promise<void> {
    await fs.mkdir(this.backupsDir, { recursive: true });
    await fs.writeFile(this.indexFilePath, JSON.stringify(entries, null, 2), 'utf-8');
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
    await fs.mkdir(this.backupsDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeHint = params.fileNameHint.replace(/[^A-Za-z0-9._-]/g, '_');
    const id = `bkp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const storedName = `${stamp}__${safeHint}`;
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

    const buffer = await fs.readFile(entry.filePath);
    const computedSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const integrityVerified = computedSha256 === entry.sha256;

    let parseWarnings: string[] = [];
    if (entry.device === 'katana-110-bass') {
      const parsed = parseKatanaTsl(buffer.toString('utf-8'), entry.filePath, entry.fileName);
      parseWarnings = parsed.warnings;
    } else {
      const parsed = parseTankBFile(new Uint8Array(buffer), entry.filePath, entry.fileName);
      parseWarnings = parsed.warnings;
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
