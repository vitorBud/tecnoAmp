import React, { useState } from 'react';
import type {
  DeviceOsValidationRecord,
  OperatingSystemTarget,
  PlatformRuntimeInfo,
  TargetDeviceId,
  ValidationMatrixState,
  ValidationStepKey,
} from '../../shared/types/tone';
import {
  areAllFiveStepsPassed,
  VALIDATION_STEP_LABELS,
} from '../../shared/validation/validationMatrix';

interface ValidationViewProps {
  matrix: ValidationMatrixState;
  platformInfo: PlatformRuntimeInfo;
  onUpdateRecord: (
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
  ) => Promise<void>;
  onStatusMessage: (msg: string) => void;
}

const OS_LABEL_MAP: Record<OperatingSystemTarget, string> = {
  'windows-10-11': 'Windows 10 / 11 (x64)',
  'macos-apple-silicon': 'macOS Apple Silicon (M1 / arm64)',
  'macos-intel': 'macOS Intel (x64)',
};

export const ValidationView: React.FC<ValidationViewProps> = ({
  matrix,
  platformInfo,
  onUpdateRecord,
  onStatusMessage,
}) => {
  const [selectedDevice, setSelectedDevice] = useState<TargetDeviceId>('katana-110-bass');
  const [selectedOs, setSelectedOs] = useState<OperatingSystemTarget>(platformInfo.osTarget);

  const activeRecord =
    matrix.records.find(
      (r) => r.device === selectedDevice && r.osTarget === selectedOs
    ) ?? matrix.records[0];

  const katanaWin = matrix.records.find(
    (r) => r.device === 'katana-110-bass' && r.osTarget === 'windows-10-11'
  );
  const katanaMacM1 = matrix.records.find(
    (r) => r.device === 'katana-110-bass' && r.osTarget === 'macos-apple-silicon'
  );
  const v1MultiplatformReady =
    Boolean(katanaWin && areAllFiveStepsPassed(katanaWin)) &&
    Boolean(katanaMacM1 && areAllFiveStepsPassed(katanaMacM1));

  const handleToggleStep = async (key: ValidationStepKey, checked: boolean) => {
    await onUpdateRecord(activeRecord.device, activeRecord.osTarget, {
      steps: { ...activeRecord.steps, [key]: checked },
    });
  };

  const handleExportReport = async () => {
    const res = await window.tecnoAmp.exportValidationReport();
    if (!res.canceled && res.filePath) {
      onStatusMessage(`Relatório de homologação exportado em: ${res.filePath}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className={`notice-banner ${v1MultiplatformReady ? 'ok' : 'warn'}`}>
        <strong>Status da Primeira Versão Multiplataforma (Etapa 1 — Katana-110 Bass): </strong>
        {v1MultiplatformReady
          ? 'Fluxo completo validado no Windows 10/11 e no macOS Apple Silicon (M1)!'
          : 'Pendente: valide os 5 passos com o BOSS KATANA-110 BASS primeiro no Windows e depois no macOS (Apple Silicon M1) antes de considerar a v1 pronta.'}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Matriz de Homologação por Equipamento &amp; Sistema</h2>
            <p className="card-subtitle">
              Documente exatamente a versão do sistema, do editor oficial e do firmware testada em
              cada máquina.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleExportReport}>
            Exportar Relatório Markdown (.md)
          </button>
        </div>

        <div className="grid-2" style={{ marginBottom: 16 }}>
          <div className="field">
            <label htmlFor="val-device">Equipamento</label>
            <select
              id="val-device"
              className="select"
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value as TargetDeviceId)}
            >
              <option value="katana-110-bass">Etapa 1 — BOSS KATANA-110 BASS</option>
              <option value="mvave-tank-b">Etapa 2 — M-VAVE TANK-B</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="val-os">Sistema Operacional</label>
            <select
              id="val-os"
              className="select"
              value={selectedOs}
              onChange={(e) => setSelectedOs(e.target.value as OperatingSystemTarget)}
            >
              <option value="windows-10-11">
                Windows 10 / 11 {platformInfo.osTarget === 'windows-10-11' ? '(Sistema Atual)' : ''}
              </option>
              <option value="macos-apple-silicon">
                macOS Apple Silicon M1{' '}
                {platformInfo.osTarget === 'macos-apple-silicon' ? '(Sistema Atual)' : ''}
              </option>
              <option value="macos-intel">
                macOS Intel {platformInfo.osTarget === 'macos-intel' ? '(Sistema Atual)' : ''}
              </option>
            </select>
          </div>
        </div>

        <div className="grid-4" style={{ marginBottom: 16 }}>
          <div className="field">
            <label htmlFor="val-osver">Versão do Sistema Testada</label>
            <input
              id="val-osver"
              className="input"
              placeholder={
                selectedOs === 'windows-10-11'
                  ? 'Ex.: Windows 11 24H2'
                  : 'Ex.: macOS 15.3 (M1)'
              }
              value={activeRecord.osVersionTested}
              onChange={(e) =>
                void onUpdateRecord(activeRecord.device, activeRecord.osTarget, {
                  osVersionTested: e.target.value,
                })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="val-edver">Versão do Editor Oficial</label>
            <input
              id="val-edver"
              className="input"
              placeholder={
                selectedDevice === 'katana-110-bass' ? 'Ex.: BTS 1.04' : 'Ex.: M-EFCS 2.x'
              }
              value={activeRecord.officialEditorVersion}
              onChange={(e) =>
                void onUpdateRecord(activeRecord.device, activeRecord.osTarget, {
                  officialEditorVersion: e.target.value,
                })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="val-fwver">Versão do Firmware</label>
            <input
              id="val-fwver"
              className="input"
              placeholder={
                selectedDevice === 'katana-110-bass' ? 'Ex.: Ver. 1.04' : 'Ex.: V1.x'
              }
              value={activeRecord.firmwareVersion}
              onChange={(e) =>
                void onUpdateRecord(activeRecord.device, activeRecord.osTarget, {
                  firmwareVersion: e.target.value,
                })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="val-drvver">Driver USB / MIDI</label>
            <input
              id="val-drvver"
              className="input"
              placeholder="Ex.: BOSS KATANA Driver 1.0.x"
              value={activeRecord.usbDriverVersion}
              onChange={(e) =>
                void onUpdateRecord(activeRecord.device, activeRecord.osTarget, {
                  usbDriverVersion: e.target.value,
                })
              }
            />
          </div>
        </div>

        <h3 className="card-title" style={{ marginBottom: 10 }}>
          Checklist Obrigatório em {OS_LABEL_MAP[activeRecord.osTarget]}
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
          {VALIDATION_STEP_LABELS.map((step) => (
            <label key={step.key} className="toggle-line">
              <div>
                <strong>{step.label}</strong>
                <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>
                  {step.help}
                </div>
              </div>
              <input
                type="checkbox"
                checked={activeRecord.steps[step.key]}
                onChange={(e) => void handleToggleStep(step.key, e.target.checked)}
              />
            </label>
          ))}
        </div>

        <div className="card" style={{ background: 'var(--bg-input)', marginBottom: 14 }}>
          <div className="card-header" style={{ marginBottom: 8 }}>
            <div>
              <h3 className="card-title">Trava de Segurança do Botão &ldquo;Aplicar via USB&rdquo;</h3>
              <p className="card-subtitle">
                Habilite somente depois de validar a comunicação USB direta real entre este sistema
                e o equipamento físico. Enquanto pendente, o app mantém o fluxo por arquivo oficial.
              </p>
            </div>
            <span
              className={`badge ${activeRecord.usbDirectValidated ? 'badge-ok' : 'badge-warn'}`}
            >
              {activeRecord.usbDirectValidated
                ? 'USB Direto Liberado neste SO'
                : 'USB Pendente — Fluxo por Arquivo Ativo'}
            </span>
          </div>
          <label className="toggle-line">
            <span>
              Confirmo que validei a comunicação USB direta com hardware real em{' '}
              <strong>{OS_LABEL_MAP[activeRecord.osTarget]}</strong>
            </span>
            <input
              type="checkbox"
              checked={activeRecord.usbDirectValidated}
              onChange={(e) =>
                void onUpdateRecord(activeRecord.device, activeRecord.osTarget, {
                  usbDirectValidated: e.target.checked,
                })
              }
            />
          </label>
        </div>

        <div className="field">
          <label htmlFor="val-notes">Observações do Teste</label>
          <textarea
            id="val-notes"
            className="textarea"
            placeholder="Anote detalhes de cabo USB, driver no Mac M1 ou Windows, comportamento do editor oficial..."
            value={activeRecord.notes}
            onChange={(e) =>
              void onUpdateRecord(activeRecord.device, activeRecord.osTarget, {
                notes: e.target.value,
              })
            }
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Resumo Geral da Matriz (Windows vs. macOS)</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Etapa</th>
                <th>Equipamento</th>
                <th>Sistema</th>
                <th>SO / Editor / Firmware</th>
                <th>5 Passos</th>
                <th>Aplicar via USB</th>
              </tr>
            </thead>
            <tbody>
              {matrix.records.map((rec) => {
                const doneCount = Object.values(rec.steps).filter(Boolean).length;
                return (
                  <tr key={`${rec.device}-${rec.osTarget}`}>
                    <td>Etapa {rec.stage}</td>
                    <td>{rec.device === 'katana-110-bass' ? 'KATANA-110 BASS' : 'M-VAVE TANK-B'}</td>
                    <td>{OS_LABEL_MAP[rec.osTarget]}</td>
                    <td className="mono">
                      {rec.osVersionTested || '-'} / {rec.officialEditorVersion || '-'} /{' '}
                      {rec.firmwareVersion || '-'}
                    </td>
                    <td>
                      <span className={`badge ${doneCount === 5 ? 'badge-ok' : 'badge-warn'}`}>
                        {doneCount}/5
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          rec.usbDirectValidated ? 'badge-ok' : 'badge-info'
                        }`}
                      >
                        {rec.usbDirectValidated ? 'Habilitado' : 'Bloqueado (Arquivo)'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
