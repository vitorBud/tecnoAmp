import type {
  BackupEntry,
  CanonicalBassTone,
  DeviceOsValidationRecord,
  ImportedPresetFile,
  InstrumentProfile,
  KatanaPresetParams,
  OperatingSystemTarget,
  PlatformRuntimeInfo,
  TankBPresetParams,
  TargetDeviceId,
  UsbApplyResult,
  UsbCapabilityStatus,
  ValidationMatrixState,
} from './tone';

export interface ExportPresetRequest {
  device: TargetDeviceId;
  tone: CanonicalBassTone;
  liveSetName: string;
}

export interface ExportPresetResponse {
  canceled: boolean;
  filePath?: string;
  sha256?: string;
  warnings: string[];
}

export interface SlotMergeExportRequest {
  device: TargetDeviceId;
  sourceFilePath: string;
  targetSlotIndex: number;
  tone: CanonicalBassTone;
  createBackupFirst: boolean;
}

export interface SlotMergeExportResponse {
  canceled: boolean;
  exportedPath?: string;
  backupCreated?: BackupEntry;
  warnings: string[];
}

export interface BackupCreateRequest {
  device: TargetDeviceId;
  fileNameHint: string;
  contentBase64: string;
  patchCount: number;
  sourceDescription: string;
}

export interface BackupRestoreResponse {
  canceled: boolean;
  restoredPath?: string;
  integrityVerified: boolean;
  sha256?: string;
  messagePtBr: string;
}

export interface InspectPayloadRequest {
  device: TargetDeviceId;
  tone: CanonicalBassTone;
}

export interface InspectPayloadResponse {
  tslJsonPreview?: string;
  sysexFramesHex?: string[];
  tankBBinaryHex?: string;
  tankBByteBreakdown?: Array<{ offset: number; label: string; value: number; hex: string; note: string }>;
  validationErrors: string[];
}

export interface UpdateValidationRecordRequest {
  device: TargetDeviceId;
  osTarget: OperatingSystemTarget;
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
  >;
}

export interface TecnoAmpApi {
  getPlatformInfo: (device?: TargetDeviceId) => Promise<PlatformRuntimeInfo>;
  generateTone: (profile: InstrumentProfile) => Promise<CanonicalBassTone>;
  inspectPayload: (req: InspectPayloadRequest) => Promise<InspectPayloadResponse>;
  exportPresetFile: (req: ExportPresetRequest) => Promise<ExportPresetResponse>;
  importOfficialFile: (device: TargetDeviceId) => Promise<ImportedPresetFile | null>;
  mergeSlotAndExport: (req: SlotMergeExportRequest) => Promise<SlotMergeExportResponse>;
  listBackups: (device?: TargetDeviceId) => Promise<BackupEntry[]>;
  createBackupFromFile: (device: TargetDeviceId) => Promise<BackupEntry | null>;
  createBackupFromKatanaTone: (
    tone: KatanaPresetParams,
    liveSetName: string
  ) => Promise<BackupEntry>;
  createBackupFromTankBTone: (tone: TankBPresetParams) => Promise<BackupEntry>;
  restoreBackup: (backupId: string) => Promise<BackupRestoreResponse>;
  revealInFileManager: (targetPath: string) => Promise<void>;
  getUsbCapability: (device: TargetDeviceId) => Promise<UsbCapabilityStatus>;
  applyViaUsb: (
    device: TargetDeviceId,
    tone: CanonicalBassTone
  ) => Promise<UsbApplyResult>;
  getValidationMatrix: () => Promise<ValidationMatrixState>;
  updateValidationRecord: (
    req: UpdateValidationRecordRequest
  ) => Promise<ValidationMatrixState>;
  exportValidationReport: () => Promise<{ canceled: boolean; filePath?: string }>;
}
