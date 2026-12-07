import {
  encodeKatanaPresetToSysExFrames,
  formatSysExHex,
} from '../../../shared/formats/katana-bass/sysexCodec';
import type {
  CanonicalBassTone,
  DeviceOsValidationRecord,
  OperatingSystemTarget,
  UsbApplyResult,
  UsbCapabilityStatus,
} from '../../../shared/types/tone';
import type { PlatformAdapter } from '../platform/PlatformAdapter';
import type { UsbTransportAdapter } from './UsbTransportAdapter';

export class KatanaUsbAdapter implements UsbTransportAdapter {
  readonly deviceId = 'katana-110-bass' as const;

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
        ? `Comunicação USB direta validada para ${runtime.osLabel}. Você pode enviar via SysEx MIDI ou continuar usando arquivos .tsl.`
        : `Comunicação USB direta pendente de validação em ${runtime.osLabel}. Utilize o fluxo por arquivo (.tsl) com o BOSS Tone Studio até concluir a homologação neste sistema.`,
      detectedPorts: [
        {
          id: `katana-midi-${osTarget}`,
          name: 'KATANA BASS (Porta MIDI / SysEx)',
          manufacturer: 'BOSS / Roland',
          transport: 'usb-midi',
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
    const frames = encodeKatanaPresetToSysExFrames(tone.katana);
    const sysexFramesHex = frames.map(formatSysExHex);

    if (!validationRecord?.usbDirectValidated) {
      return {
        ok: false,
        mode: 'dry-run-blocked',
        messagePtBr: `Envio direto via USB bloqueado em ${osTarget}: valide primeiro o fluxo no hardware real e libere a trava na aba "Homologação & Testes". Use a exportação .tsl pelo BOSS Tone Studio.`,
        sysexFramesHex,
      };
    }

    return {
      ok: true,
      mode: 'usb-direct',
      messagePtBr: `Pacotes Roland SysEx DT1 preparados para o slot ${tone.katana.targetSlot} (${sysexFramesHex.length} quadros). Envie pela porta MIDI "KATANA BASS" validada neste sistema.`,
      sysexFramesHex,
    };
  }
}
