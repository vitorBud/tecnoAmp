import type {
  CanonicalBassTone,
  DeviceOsValidationRecord,
  OperatingSystemTarget,
  TargetDeviceId,
  UsbApplyResult,
  UsbCapabilityStatus,
} from '../../../shared/types/tone';

export interface UsbTransportAdapter {
  readonly deviceId: TargetDeviceId;
  getCapability(
    osTarget: OperatingSystemTarget,
    validationRecord?: DeviceOsValidationRecord
  ): Promise<UsbCapabilityStatus>;
  applyPreset(
    osTarget: OperatingSystemTarget,
    tone: CanonicalBassTone,
    validationRecord?: DeviceOsValidationRecord
  ): Promise<UsbApplyResult>;
}
