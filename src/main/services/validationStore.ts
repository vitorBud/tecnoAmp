import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  DeviceOsValidationRecord,
  OperatingSystemTarget,
  TargetDeviceId,
  ValidationMatrixState,
} from '../../shared/types/tone';
import { createDefaultValidationMatrix } from '../../shared/validation/validationMatrix';
import { SerialQueue, writeJsonAtomically } from './persistence';

export class ValidationStore {
  private readonly queue = new SerialQueue();
  private readonly filePath: string;

  constructor(userDataDir: string) {
    this.filePath = path.join(userDataDir, 'validation-matrix.json');
  }

  async load(): Promise<ValidationMatrixState> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as ValidationMatrixState;
      if (parsed && Array.isArray(parsed.records) && parsed.records.length > 0) {
        return parsed;
      }
      throw new Error('Matriz de homologação inválida; arquivo preservado.');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    const defaults = createDefaultValidationMatrix();
    await this.save(defaults);
    return defaults;
  }

  async save(state: ValidationMatrixState): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await writeJsonAtomically(this.filePath, state);
  }

  async getRecord(
    device: TargetDeviceId,
    osTarget: OperatingSystemTarget
  ): Promise<DeviceOsValidationRecord | undefined> {
    const matrix = await this.load();
    return matrix.records.find((r) => r.device === device && r.osTarget === osTarget);
  }

  async updateRecord(
    device: TargetDeviceId,
    osTarget: OperatingSystemTarget,
    patch: Partial<
      Pick<
        DeviceOsValidationRecord,
        | 'osVersionTested'
        | 'officialEditorVersion'
        | 'firmwareVersion'
        | 'usbDriverVersion'
        | 'usbDirectValidated'
        | 'steps'
        | 'notes'
      >
    >
  ): Promise<ValidationMatrixState> {
    return this.queue.run(async () => {
    const matrix = await this.load();
    const now = new Date().toISOString();

    matrix.records = matrix.records.map((rec) => {
      if (rec.device !== device || rec.osTarget !== osTarget) return rec;
      const nextValidated =
        typeof patch.usbDirectValidated === 'boolean'
          ? patch.usbDirectValidated
          : rec.usbDirectValidated;

      return {
        ...rec,
        ...patch,
        steps: patch.steps ? { ...rec.steps, ...patch.steps } : rec.steps,
        usbDirectValidated: nextValidated,
        usbValidatedAt:
          nextValidated && !rec.usbDirectValidated
            ? now
            : !nextValidated
              ? null
              : rec.usbValidatedAt,
        updatedAt: now,
      };
    });

    await this.save(matrix);
    return matrix;
    });
  }
}
