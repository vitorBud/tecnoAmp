import React, { useState } from 'react';
import { listMidiOutputs } from '../utils/webMidiBridge';
import type {
  PlatformRuntimeInfo,
  TargetDeviceId,
  UsbCapabilityStatus,
} from '../../shared/types/tone';

interface DiagnosticsViewProps {
  device: TargetDeviceId;
  platformInfo: PlatformRuntimeInfo;
  usbCapability: UsbCapabilityStatus;
}

export const DiagnosticsView: React.FC<DiagnosticsViewProps> = ({
  device,
  platformInfo,
  usbCapability,
}) => {
  const [midiStatus, setMidiStatus] = useState('Portas MIDI ainda não consultadas.');
  const [probing, setProbing] = useState(false);
  const probeMidi = async () => {
    setProbing(true);
    try {
      const ports = await listMidiOutputs();
      setMidiStatus(ports.length ? `Portas detectadas: ${ports.join(', ')}. Detecção não homologa escrita USB.` : 'Nenhuma saída MIDI conectada foi encontrada.');
    } catch (error) {
      setMidiStatus(`Falha na consulta MIDI: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setProbing(false);
    }
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <button type="button" className="btn" disabled={probing} onClick={() => void probeMidi()}>
          {probing ? 'Consultando MIDI…' : 'Detectar portas MIDI (somente leitura)'}
        </button>
        <p role="status">{midiStatus}</p>
        <div className="card-header">
          <div>
            <h2 className="card-title">Adaptador de Sistema Operacional Ativo</h2>
            <p className="card-subtitle">
              Código específico de Windows e macOS isolado em{' '}
              <span className="mono">src/main/adapters/platform/</span>.
            </p>
          </div>
          <span className="badge badge-info">{platformInfo.osLabel}</span>
        </div>

        <div className="table-wrap">
          <table>
            <tbody>
              <tr>
                <th>Alvo de Sistema</th>
                <td className="mono">{platformInfo.osTarget}</td>
              </tr>
              <tr>
                <th>Plataforma Node / Arquitetura</th>
                <td className="mono">
                  {platformInfo.nodePlatform} / {platformInfo.arch}{' '}
                  {platformInfo.isAppleSilicon ? '(Apple Silicon nativo arm64)' : ''}
                </td>
              </tr>
              <tr>
                <th>Release do Kernel / SO</th>
                <td className="mono">{platformInfo.osRelease}</td>
              </tr>
              <tr>
                <th>Editor Oficial Esperado</th>
                <td>{platformInfo.officialEditorName}</td>
              </tr>
              <tr>
                <th>Pasta Padrão de Presets</th>
                <td className="mono">{platformInfo.officialEditorFolder}</td>
              </tr>
              <tr>
                <th>Camada MIDI / USB</th>
                <td>{platformInfo.usbMidiHint}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="notice-banner" style={{ marginTop: 14 }}>
          <strong>Orientação de Driver &amp; Conexão neste SO:</strong> {platformInfo.driverGuidance}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Adaptador USB Isolado —{' '}
              {device === 'katana-110-bass' ? 'BOSS KATANA-110 BASS' : 'M-VAVE TANK-B'}
            </h2>
            <p className="card-subtitle">
              Isolado em <span className="mono">src/main/adapters/usb/</span> com trava de validação
              por sistema operacional.
            </p>
          </div>
          <span className={`badge ${usbCapability.usbDirectEnabled ? 'badge-ok' : 'badge-warn'}`}>
            {usbCapability.usbDirectEnabled ? 'USB Direto Ativo' : 'Somente Fluxo por Arquivo'}
          </span>
        </div>

        <p style={{ fontSize: '0.88rem', lineHeight: 1.5, marginTop: 0 }}>
          {usbCapability.reasonPtBr}
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Porta Esperada</th>
                <th>Fabricante</th>
                <th>Transporte</th>
                <th>Suporte no SO</th>
              </tr>
            </thead>
            <tbody>
              {usbCapability.detectedPorts.map((port) => (
                <tr key={port.id}>
                  <td className="mono">{port.name}</td>
                  <td>{port.manufacturer}</td>
                  <td className="mono">{port.transport}</td>
                  <td>{port.osSupported ? 'Suportado' : 'Indisponível'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
