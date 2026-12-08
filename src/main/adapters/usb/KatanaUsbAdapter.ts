import type { CanonicalBassTone, DeviceOsValidationRecord, OperatingSystemTarget,
  UsbApplyResult, UsbCapabilityStatus } from '../../../shared/types/tone';
import type { PlatformAdapter } from '../platform/PlatformAdapter';
import type { UsbTransportAdapter } from './UsbTransportAdapter';

// No verified device protocol or acknowledged transport is implemented yet.
// A manually edited validation record must never authorize candidate writes.
export class KatanaUsbAdapter implements UsbTransportAdapter {
  readonly deviceId = 'katana-110-bass' as const;
  constructor(private readonly platformAdapter: PlatformAdapter) {}

  async getCapability(osTarget: OperatingSystemTarget,
    _record?: DeviceOsValidationRecord): Promise<UsbCapabilityStatus> {
    return {
      device: this.deviceId, osTarget, usbDirectEnabled: false,
      recommendedFlow: 'official-editor-file',
      officialEditorName: this.platformAdapter.getRuntimeInfo(this.deviceId).officialEditorName,
      reasonPtBr: 'Integração USB direta ainda não implementada e homologada. Detectar o cabo ou marcar o checklist não valida o protocolo. A compatibilidade dos arquivos experimentais também precisa ser comprovada no editor oficial.',
      detectedPorts: [],
    };
  }

  async applyPreset(_osTarget: OperatingSystemTarget, _tone: CanonicalBassTone,
    _record?: DeviceOsValidationRecord): Promise<UsbApplyResult> {
    return { ok: false, mode: 'dry-run-blocked',
      messagePtBr: 'Nenhum dado enviado: protocolo e transporte USB ainda não homologados para este equipamento.' };
  }
}
