export type TargetDeviceId = 'katana-110-bass' | 'mvave-tank-b';

export type OperatingSystemTarget =
  | 'windows-10-11'
  | 'macos-apple-silicon'
  | 'macos-intel';

export type BassStringsCount = 4 | 5 | 6;
export type PickupType = 'passive' | 'active';
export type PlayingTechnique = 'fingerstyle' | 'pick' | 'slap';

export type ToneArchetypeId =
  | 'rock-valvulado'
  | 'slap-moderno'
  | 'funk-envelope'
  | 'reggae-subgrave'
  | 'metal-drive'
  | 'jazz-fusion'
  | 'worship-ambient'
  | 'studio-di-limpo';

export type KatanaSlotId = 'PANEL' | 'CH1' | 'CH2' | 'CH3' | 'CH4' | 'CH5' | 'CH6';

export type KatanaAmpType = 'VINTAGE' | 'FLAT' | 'MODERN';
export type KatanaShapeMode = 'OFF' | 'MID_SCOOP' | 'BRIGHT' | 'WIDE';
export type KatanaLineOutAirFeel = 'REC' | 'LIVE' | 'BLEND';
export type KatanaPowerControl = 'STANDBY' | '1W' | 'MAX';

export type KatanaCompModel =
  | 'BOSS COMP'
  | 'LIGHT COMP'
  | 'HI BAND COMP'
  | 'MILD COMP'
  | 'BOSS LIMITER'
  | 'FAT COMP';

export type KatanaDriveModel =
  | 'BOOSTER'
  | 'BASS OD'
  | 'HI BAND DRV'
  | 'BASS DS'
  | 'BASS DI'
  | 'BASS DRV';

export type KatanaFx1Model =
  | 'T.WAH'
  | 'HEAVY OCTAVE'
  | 'CHORUS'
  | 'PHASER'
  | 'ENHANCER'
  | 'BASS SYNTH';

export type KatanaFx2Model =
  | 'ANALOG DELAY'
  | 'TAPE ECHO'
  | 'DIGITAL DELAY'
  | 'SDE-3000'
  | 'PLATE REVERB'
  | 'HALL REVERB';

export type KatanaLowMidFreq = '125Hz' | '250Hz' | '500Hz';
export type KatanaHighMidFreq = '800Hz' | '1.6kHz' | '3.2kHz';

export interface KatanaPresetParams {
  name: string; // max 16 chars in BOSS Tone Studio
  comment: string;
  category: string;
  targetSlot: KatanaSlotId;
  pad: boolean; // -10 dB input pad for active pickups
  ampType: KatanaAmpType;
  shape: KatanaShapeMode;
  gain: number; // 0..100
  volume: number; // 0..100
  blendEnabled: boolean;
  dryLevel: number; // 0..100
  eq: {
    bass: number; // 0..100 (50 = flat)
    lowMid: number; // 0..100
    lowMidFreq: KatanaLowMidFreq;
    highMid: number; // 0..100
    highMidFreq: KatanaHighMidFreq;
    treble: number; // 0..100
  };
  comp: {
    enabled: boolean;
    model: KatanaCompModel;
    level: number; // 0..100
  };
  drive: {
    enabled: boolean;
    model: KatanaDriveModel;
    level: number; // 0..100
  };
  fx1: {
    enabled: boolean;
    model: KatanaFx1Model;
    level: number; // 0..100
  };
  fx2: {
    enabled: boolean;
    model: KatanaFx2Model;
    level: number; // 0..100
    tapMs: number; // 40..2000
  };
  noiseSuppressor: {
    enabled: boolean;
    threshold: number; // 0..100
  };
  lineOutAirFeel: KatanaLineOutAirFeel;
  powerControl: KatanaPowerControl;
}

export type TankBPreampIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type TankBModType = 'OFF' | 'CHORUS' | 'FLANGER' | 'PHASER';
export type TankBIrSlot = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; // 0 = bypass, 1..8 = IR cab

export interface TankBPresetParams {
  name: string;
  comment: string;
  targetSlot: string; // e.g. '1A' .. '9D' (36 slots)
  ampEnabled: boolean;
  preampModel: TankBPreampIndex; // 1..9
  gain: number; // 0..100
  volume: number; // 0..100
  eq: {
    bass: number; // 0..100
    middle: number; // 0..100
    treble: number; // 0..100
  };
  compressorEnabled: boolean;
  compressorLevel: number; // 0..100
  noiseGate: number; // 0..100
  modulation: {
    type: TankBModType;
    level: number; // 0..100
  };
  delay: {
    enabled: boolean;
    mix: number; // 0..100
    timeMs: number; // 40..1000
  };
  reverb: {
    enabled: boolean;
    level: number; // 0..100
  };
  irCabSlot: TankBIrSlot;
  ledColorRgb: [number, number, number];
}

export interface InstrumentProfile {
  strings: BassStringsCount;
  pickup: PickupType;
  technique: PlayingTechnique;
  archetype: ToneArchetypeId;
  variationSeed: number; // 0..99
}

export interface CanonicalBassTone {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  profile: InstrumentProfile;
  katana: KatanaPresetParams;
  tankB: TankBPresetParams;
}

export interface LiveSetPatchSummary {
  index: number;
  name: string;
  category: string;
  comment: string;
  device: string;
  slotHint: string;
}

export interface ImportedPresetFile {
  device: TargetDeviceId;
  filePath: string;
  fileName: string;
  format: 'tsl' | 'tkb' | 'tecnoamp-json';
  liveSetName: string;
  patches: LiveSetPatchSummary[];
  rawContent: string;
  katanaPatches?: KatanaPresetParams[];
  tankBPatches?: TankBPresetParams[];
  warnings: string[];
}

export type ValidationStepKey =
  | 'generate'
  | 'export'
  | 'officialEditorImport'
  | 'slotWrite'
  | 'backupRestore';

export interface DeviceOsValidationRecord {
  device: TargetDeviceId;
  osTarget: OperatingSystemTarget;
  stage: 1 | 2;
  osVersionTested: string;
  officialEditorName: string;
  officialEditorVersion: string;
  firmwareVersion: string;
  usbDriverVersion: string;
  usbDirectValidated: boolean;
  usbValidatedAt: string | null;
  steps: Record<ValidationStepKey, boolean>;
  notes: string;
  updatedAt: string;
}

export interface ValidationMatrixState {
  schemaVersion: number;
  records: DeviceOsValidationRecord[];
}

export interface BackupEntry {
  id: string;
  device: TargetDeviceId;
  fileName: string;
  filePath: string;
  createdAt: string;
  sha256: string;
  byteLength: number;
  patchCount: number;
  sourceDescription: string;
}

export interface PlatformRuntimeInfo {
  osTarget: OperatingSystemTarget;
  osLabel: string;
  nodePlatform: string;
  arch: string;
  osRelease: string;
  isAppleSilicon: boolean;
  officialEditorName: string;
  officialEditorFolder: string;
  driverGuidance: string;
  usbMidiHint: string;
}

export interface UsbDeviceDescriptor {
  id: string;
  name: string;
  manufacturer: string;
  transport: 'usb-midi' | 'usb-hid' | 'simulated-dry-run';
  connected: boolean;
  osSupported: boolean;
}

export interface UsbCapabilityStatus {
  device: TargetDeviceId;
  osTarget: OperatingSystemTarget;
  usbDirectEnabled: boolean;
  reasonPtBr: string;
  recommendedFlow: 'usb-direct' | 'official-editor-file';
  officialEditorName: string;
  detectedPorts: UsbDeviceDescriptor[];
}

export interface UsbApplyResult {
  ok: boolean;
  mode: 'usb-direct' | 'dry-run-blocked';
  messagePtBr: string;
  sysexFramesHex?: string[];
  binaryPayloadHex?: string;
}
