import React, { useEffect, useState } from 'react';
import {
  generateCanonicalBassTone,
  TONE_ARCHETYPES,
} from '../shared/generator/toneGenerator';
import type { InspectPayloadResponse } from '../shared/types/ipc';
import type {
  BassStringsCount,
  CanonicalBassTone,
  DeviceOsValidationRecord,
  ImportedPresetFile,
  InstrumentProfile,
  OperatingSystemTarget,
  PickupType,
  PlatformRuntimeInfo,
  PlayingTechnique,
  TargetDeviceId,
  ToneArchetypeId,
  UsbCapabilityStatus,
  ValidationMatrixState,
} from '../shared/types/tone';
import { DiagnosticsView } from './components/DiagnosticsView';
import { KatanaEditorPanel } from './components/KatanaEditorPanel';
import { PayloadInspectorModal } from './components/PayloadInspectorModal';
import { SlotsBackupView } from './components/SlotsBackupView';
import { TankBEditorPanel } from './components/TankBEditorPanel';
import { ValidationView } from './components/ValidationView';

type AppTab = 'editor' | 'slots' | 'validation' | 'diagnostics';

const INITIAL_PROFILE: InstrumentProfile = {
  strings: 4,
  pickup: 'passive',
  technique: 'fingerstyle',
  archetype: 'rock-valvulado',
  variationSeed: 0,
};

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('editor');
  const [device, setDevice] = useState<TargetDeviceId>('katana-110-bass');
  const [profile, setProfile] = useState<InstrumentProfile>(INITIAL_PROFILE);
  const [tone, setTone] = useState<CanonicalBassTone>(() =>
    generateCanonicalBassTone(INITIAL_PROFILE)
  );
  const [liveSetName, setLiveSetName] = useState<string>('TecnoAmp Katana Bass LiveSet');
  const [platformInfo, setPlatformInfo] = useState<PlatformRuntimeInfo | null>(null);
  const [usbCapability, setUsbCapability] = useState<UsbCapabilityStatus | null>(null);
  const [validationMatrix, setValidationMatrix] = useState<ValidationMatrixState | null>(null);
  const [inspectedPayload, setInspectedPayload] = useState<InspectPayloadResponse | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Protótipo: formatos de arquivo e comunicação USB aguardam validação no editor oficial e no hardware.'
  );

  const refreshPlatformAndCapabilities = async (targetDevice: TargetDeviceId) => {
    const [pInfo, usbCap, matrix] = await Promise.all([
      window.tecnoAmp.getPlatformInfo(targetDevice),
      window.tecnoAmp.getUsbCapability(targetDevice),
      window.tecnoAmp.getValidationMatrix(),
    ]);
    setPlatformInfo(pInfo);
    setUsbCapability(usbCap);
    setValidationMatrix(matrix);
  };

  useEffect(() => {
    void refreshPlatformAndCapabilities(device).catch((error) => setStatusMessage(String(error)));
  }, [device]);

  const handleRegenerate = async (nextProfile: InstrumentProfile) => {
    setProfile(nextProfile);
    const generated = await window.tecnoAmp.generateTone(nextProfile);
    setTone(generated);
    setStatusMessage(`Timbre "${generated.name}" gerado para o perfil selecionado.`);
  };

  const handleExportOfficial = async () => {
    const res = await window.tecnoAmp.exportPresetFile({
      device,
      tone,
      liveSetName,
    });
    if (res.canceled) return;
    if (res.warnings.length > 0) {
      setStatusMessage(`Exportado com alertas em ${res.filePath}: ${res.warnings.join(' | ')}`);
    } else {
      setStatusMessage(
        `Preset exportado com sucesso em ${res.filePath} (SHA-256: ${res.sha256?.slice(0, 12)}…). Importe no ${
          device === 'katana-110-bass' ? 'BOSS Tone Studio' : 'M-EFCS'
        }.`
      );
    }
  };

  const handleInspectPayload = async () => {
    const res = await window.tecnoAmp.inspectPayload({ device, tone });
    setInspectedPayload(res);
  };

  const handleApplyViaUsb = async () => {
    const result = await window.tecnoAmp.applyViaUsb(device, tone);
    if (!result.ok) {
      setStatusMessage(result.messagePtBr);
      return;
    }

    setStatusMessage(result.messagePtBr);
  };

  const handleUpdateValidation = async (
    targetDevice: TargetDeviceId,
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
  ) => {
    const nextMatrix = await window.tecnoAmp.updateValidationRecord({
      device: targetDevice,
      osTarget,
      patch,
    });
    setValidationMatrix(nextMatrix);
    const usbCap = await window.tecnoAmp.getUsbCapability(device);
    setUsbCapability(usbCap);
  };

  const handleLoadImportedKatana = (imported: ImportedPresetFile, index: number) => {
    const patch = imported.katanaPatches?.[index];
    if (!patch) return;
    setTone((prev) => ({
      ...prev,
      name: patch.name,
      katana: patch,
    }));
    setActiveTab('editor');
    setStatusMessage(`Patch "${patch.name}" carregado no editor para ajustes.`);
  };

  useEffect(() => {
    const onError = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      setStatusMessage(`Falha na operação: ${event.reason instanceof Error ? event.reason.message : String(event.reason)}`);
    };
    window.addEventListener('unhandledrejection', onError);
    return () => window.removeEventListener('unhandledrejection', onError);
  }, []);

  const usbEnabled = Boolean(usbCapability?.usbDirectEnabled);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-box">
          <h1 className="brand-title">TecnoAmp Bass Studio</h1>
          <p className="brand-sub">Gerador &amp; Gerenciador de Presets de Baixo</p>
        </div>

        <div className="device-switcher">
          <span className="section-caption">Equipamento Alvo</span>
          <button
            type="button"
            className={`device-pill ${device === 'katana-110-bass' ? 'active-katana' : ''}`}
            onClick={() => setDevice('katana-110-bass')}
          >
            <span className="device-pill-title">BOSS KATANA-110 BASS</span>
            <span className="device-pill-meta">Etapa 1 · BOSS Tone Studio (.tsl)</span>
          </button>

          <button
            type="button"
            className={`device-pill ${device === 'mvave-tank-b' ? 'active-tankb' : ''}`}
            onClick={() => setDevice('mvave-tank-b')}
          >
            <span className="device-pill-title">M-VAVE TANK-B</span>
            <span className="device-pill-meta">Etapa 2 · M-EFCS / Binário 21B</span>
          </button>
        </div>

        <nav className="nav-list" aria-label="Navegação principal">
          <span className="section-caption">Fluxo de Trabalho</span>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'editor' ? 'active' : ''}`}
            onClick={() => setActiveTab('editor')}
          >
            1. Gerador &amp; Editor
          </button>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'slots' ? 'active' : ''}`}
            onClick={() => setActiveTab('slots')}
          >
            2. Slots &amp; Backup
          </button>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'validation' ? 'active' : ''}`}
            onClick={() => setActiveTab('validation')}
          >
            3. Homologação &amp; Testes
          </button>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'diagnostics' ? 'active' : ''}`}
            onClick={() => setActiveTab('diagnostics')}
          >
            4. Adaptadores SO &amp; USB
          </button>
        </nav>

        {platformInfo && (
          <div className="os-box">
            <strong>Sistema Detectado</strong>
            <span>{platformInfo.osLabel}</span>
            <span>
              Arquitetura: <code className="mono">{platformInfo.arch}</code>
            </span>
            <span>
              USB Direto:{' '}
              <strong>{usbEnabled ? 'Validado' : 'Pendente (Arquivo oficial)'}</strong>
            </span>
          </div>
        )}
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-info">
            <h1>
              {device === 'katana-110-bass'
                ? 'BOSS KATANA-110 BASS — Presets experimentais (.tsl)'
                : 'M-VAVE TANK-B — Etapa 2 (.tkb / M-EFCS)'}
            </h1>
            <p>{statusMessage}</p>
          </div>

          <div className="topbar-actions">
            <button type="button" className="btn" onClick={() => void handleInspectPayload()}>
              Inspecionar Payload
            </button>
            <button
              type="button"
              className={`btn ${device === 'katana-110-bass' ? 'btn-primary' : 'btn-tankb'}`}
              onClick={() => void handleExportOfficial()}
            >
              Exportar experimental para {device === 'katana-110-bass' ? 'BOSS Tone Studio (.tsl)' : 'M-EFCS'}
            </button>
            <button
              type="button"
              className="btn"
              disabled={!usbEnabled}
              title={
                usbCapability?.reasonPtBr ??
                'Valide a comunicação USB direta neste sistema operacional antes de habilitar.'
              }
              onClick={() => void handleApplyViaUsb()}
            >
              Aplicar via USB {!usbEnabled ? '(Pendente)' : ''}
            </button>
          </div>
        </header>

        <div className="content-scroll">
          {!usbEnabled && usbCapability && (
            <div className="notice-banner warn">
              <strong>Fluxo por arquivo ativo neste sistema:</strong> {usbCapability.reasonPtBr}
            </div>
          )}

          {activeTab === 'editor' && (
            <>
              <section className="card">
                <div className="card-header">
                  <div>
                    <h2 className="card-title">Gerador Inteligente de Timbres de Contrabaixo</h2>
                    <p className="card-subtitle">
                      Núcleo compartilhado entre Windows e macOS: escolha estilo, cordas, captação e
                      técnica para gerar sugestões de parâmetros. Compatibilidade oficial pendente.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      void handleRegenerate({
                        ...profile,
                        variationSeed: (profile.variationSeed + 1) % 100,
                      })
                    }
                  >
                    Nova Variação (#{profile.variationSeed + 1})
                  </button>
                </div>

                <div className="grid-4" style={{ marginBottom: 12 }}>
                  <div className="field">
                    <label htmlFor="gen-arch">Estilo / Arquétipo</label>
                    <select
                      id="gen-arch"
                      className="select"
                      value={profile.archetype}
                      onChange={(e) =>
                        void handleRegenerate({
                          ...profile,
                          archetype: e.target.value as ToneArchetypeId,
                        })
                      }
                    >
                      {TONE_ARCHETYPES.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="gen-strings">Nº de Cordas</label>
                    <select
                      id="gen-strings"
                      className="select"
                      value={profile.strings}
                      onChange={(e) =>
                        void handleRegenerate({
                          ...profile,
                          strings: Number(e.target.value) as BassStringsCount,
                        })
                      }
                    >
                      <option value={4}>4 cordas (E–A–D–G)</option>
                      <option value={5}>5 cordas (B–E–A–D–G)</option>
                      <option value={6}>6 cordas (B–E–A–D–G–C)</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="gen-pickup">Captação</label>
                    <select
                      id="gen-pickup"
                      className="select"
                      value={profile.pickup}
                      onChange={(e) =>
                        void handleRegenerate({
                          ...profile,
                          pickup: e.target.value as PickupType,
                        })
                      }
                    >
                      <option value="passive">Passivo</option>
                      <option value="active">Ativo (Ativa PAD -10 dB no Katana)</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="gen-tech">Técnica Principal</label>
                    <select
                      id="gen-tech"
                      className="select"
                      value={profile.technique}
                      onChange={(e) =>
                        void handleRegenerate({
                          ...profile,
                          technique: e.target.value as PlayingTechnique,
                        })
                      }
                    >
                      <option value="fingerstyle">Dedos (Fingerstyle)</option>
                      <option value="pick">Palheta (Pick)</option>
                      <option value="slap">Slap / Pop</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2" style={{ alignItems: 'center' }}>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {tone.description}
                  </div>
                  <div className="field">
                    <label htmlFor="liveset-name">Nome do LiveSet / Banco na Exportação</label>
                    <input
                      id="liveset-name"
                      className="input"
                      value={liveSetName}
                      onChange={(e) => setLiveSetName(e.target.value)}
                    />
                  </div>
                </div>
              </section>

              {device === 'katana-110-bass' ? (
                <KatanaEditorPanel
                  preset={tone.katana}
                  onChange={(katana) => setTone((prev) => ({ ...prev, katana }))}
                />
              ) : (
                <TankBEditorPanel
                  preset={tone.tankB}
                  onChange={(tankB) => setTone((prev) => ({ ...prev, tankB }))}
                />
              )}
            </>
          )}

          {activeTab === 'slots' && (
            <SlotsBackupView
              key={device}
              device={device}
              currentTone={tone}
              onStatusMessage={setStatusMessage}
              onLoadImportedKatana={handleLoadImportedKatana}
            />
          )}

          {activeTab === 'validation' && validationMatrix && platformInfo && (
            <ValidationView
              matrix={validationMatrix}
              platformInfo={platformInfo}
              onUpdateRecord={handleUpdateValidation}
              onStatusMessage={setStatusMessage}
            />
          )}

          {activeTab === 'diagnostics' && platformInfo && usbCapability && (
            <DiagnosticsView
              device={device}
              platformInfo={platformInfo}
              usbCapability={usbCapability}
            />
          )}
        </div>
      </main>

      <PayloadInspectorModal
        device={device}
        payload={inspectedPayload}
        onClose={() => setInspectedPayload(null)}
      />
    </div>
  );
};
