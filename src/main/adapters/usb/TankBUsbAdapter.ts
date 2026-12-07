import {
  encodeTankB21Bytes,
  formatTankBHex,
} from '../../../shared/formats/tank-b/tankBCodec';
import type {
  CanonicalBassTone,
  DeviceOsValidationRecord,
  OperatingSystemTarget,
  UsbApplyResult,
  UsbCapabilityStatus,
} from '../../../shared/types/tone';
import type { PlatformAdapter } from '../platform/PlatformAdapter';
import type { UsbTransportAdapter } from './UsbTransportAdapter';

export class TankBUsbAdapter implements UsbTransportAdapter {
  readonly deviceId = 'mvave-tank-b' as const;

  constructor(private readonly platformAdapter: PlatformAdapter) {}

  async getCapability(
    osTarget: OperatingSystemTarget,
    validationRecord?: DeviceOsValidationRecord
  ): Promise<UsbCapabilityStatus> {
    const runtime = this.platformAdapter.getRuntimeInfo(this.deviceId);
    const validated = Boolean(validationRecord?.usbDirectValidated);

    return {
      device: this.deviceId,
      osTarget,
      usbDirectEnabled: validated,
      recommendedFlow: validated ? 'usb-direct' : 'official-editor-file',
      officialEditorName: runtime.officialEditorName,
      reasonPtBr: validated
        ? `Comunicação USB direta da Etapa 2 validada para M-VAVE TANK-B em ${runtime.osLabel}.`
        : `Etapa 2 (M-VAVE TANK-B): comunicação USB direta pendente em ${runtime.osLabel}. Mantenha o fluxo por arquivo e validação no M-EFCS.`,
      detectedPorts: [
        {
          id: `tankb-hid-${osTarget}`,
          name: 'M-VAVE TANK-B (USB HID / MIDI - Etapa 2)',
          manufacturer: 'M-VAVE',
          transport: 'usb-hid',
          connected: false,
          osSupported: true,
        },
      ],
    };
  }

  async applyPreset(
    osTarget: OperatingSystemTarget,
    tone: CanonicalBassTone,
    validationRecord?: DeviceOsValidationRecord
  ): Promise<UsbApplyResult> {
    const payload = encodeTankB21Bytes(tone.tankB);
    const binaryPayloadHex = formatTankBHex(payload);

    if (!validationRecord?.usbDirectValidated) {
      return {
        ok: false,
        mode: 'dry-run-blocked',
        messagePtBr: `Envio direto via USB da M-VAVE TANK-B bloqueado em ${osTarget}. Exporte o arquivo e valide primeiro no editor oficial M-EFCS.`,
        binaryPayloadHex,
      };
    }

    return {
      ok: true,
      mode: 'usb-direct',
      messagePtBr: `Payload binário de 21 bytes preparado para o slot ${tone.tankB.targetSlot} da M-VAVE TANK-B.`,
      binaryPayloadHex,
    };
  }
}
