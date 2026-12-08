import React from 'react';
import type { InspectPayloadResponse } from '../../shared/types/ipc';
import type { TargetDeviceId } from '../../shared/types/tone';

interface PayloadInspectorModalProps {
  device: TargetDeviceId;
  payload: InspectPayloadResponse | null;
  onClose: () => void;
}

export const PayloadInspectorModal: React.FC<PayloadInspectorModalProps> = ({
  device,
  payload,
  onClose,
}) => {
  if (!payload) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Inspeção do Pacote">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 className="card-title">
              Inspeção Técnica &amp; Dry-Run —{' '}
              {device === 'katana-110-bass' ? 'BOSS KATANA-110 BASS' : 'M-VAVE TANK-B'}
            </h2>
            <p className="card-subtitle">
              Inspeção experimental. Formatos e endereços não homologados; não envie estes quadros ao hardware.
            </p>
          </div>
          <button type="button" className="btn" onClick={onClose}>
            Fechar
          </button>
        </div>

        <div className="modal-body">
          {payload.validationErrors.length > 0 ? (
            <div className="notice-banner warn">
              <strong>Alertas de validação:</strong>
              <ul>
                {payload.validationErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="notice-banner ok">
              Parâmetros dentro dos limites definidos pelo protótipo. Isso não comprova compatibilidade com o equipamento.
            </div>
          )}

          {payload.sysexFramesHex && (
            <div>
              <h3 className="card-title" style={{ marginBottom: 8 }}>
                Quadros Roland SysEx DT1 (Dry-Run MIDI)
              </h3>
              <pre className="code-box">{payload.sysexFramesHex.join('\n')}</pre>
            </div>
          )}

          {payload.tslJsonPreview && (
            <div>
              <h3 className="card-title" style={{ marginBottom: 8 }}>
                Prévia experimental .tsl (compatibilidade oficial pendente)
              </h3>
              <pre className="code-box">{payload.tslJsonPreview}</pre>
            </div>
          )}

          {payload.tankBBinaryHex && (
            <div>
              <h3 className="card-title" style={{ marginBottom: 8 }}>
                Frame Binário de 21 Bytes (M-VAVE TANK-B)
              </h3>
              <pre className="code-box">{payload.tankBBinaryHex}</pre>
            </div>
          )}

          {payload.tankBByteBreakdown && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Byte</th>
                    <th>Parâmetro</th>
                    <th>Decimal</th>
                    <th>Hex</th>
                    <th>Regra / Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {payload.tankBByteBreakdown.map((row) => (
                    <tr key={row.offset}>
                      <td className="mono">{row.offset}</td>
                      <td>{row.label}</td>
                      <td className="mono">{row.value}</td>
                      <td className="mono">{row.hex}</td>
                      <td>{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
