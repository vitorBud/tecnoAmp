import React from 'react';
import type {
  KatanaAmpType,
  KatanaCompModel,
  KatanaDriveModel,
  KatanaFx1Model,
  KatanaFx2Model,
  KatanaHighMidFreq,
  KatanaLineOutAirFeel,
  KatanaLowMidFreq,
  KatanaPowerControl,
  KatanaPresetParams,
  KatanaShapeMode,
  KatanaSlotId,
} from '../../shared/types/tone';
import { KnobSlider } from './KnobSlider';

interface KatanaEditorPanelProps {
  preset: KatanaPresetParams;
  onChange: (next: KatanaPresetParams) => void;
}

const SLOTS: KatanaSlotId[] = ['CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'PANEL'];
const AMP_TYPES: KatanaAmpType[] = ['VINTAGE', 'FLAT', 'MODERN'];
const SHAPES: Array<{ value: KatanaShapeMode; label: string }> = [
  { value: 'OFF', label: 'Desligado (OFF)' },
  { value: 'MID_SCOOP', label: 'Mid Scoop (Slap / Moderno)' },
  { value: 'BRIGHT', label: 'Bright (Brilho)' },
  { value: 'WIDE', label: 'Wide (Extensão)' },
];
const COMP_MODELS: KatanaCompModel[] = [
  'BOSS COMP',
  'LIGHT COMP',
  'HI BAND COMP',
  'MILD COMP',
  'BOSS LIMITER',
  'FAT COMP',
];
const DRIVE_MODELS: KatanaDriveModel[] = [
  'BOOSTER',
  'BASS OD',
  'HI BAND DRV',
  'BASS DS',
  'BASS DI',
  'BASS DRV',
];
const FX1_MODELS: KatanaFx1Model[] = [
  'T.WAH',
  'HEAVY OCTAVE',
  'CHORUS',
  'PHASER',
  'ENHANCER',
  'BASS SYNTH',
];
const FX2_MODELS: KatanaFx2Model[] = [
  'ANALOG DELAY',
  'TAPE ECHO',
  'DIGITAL DELAY',
  'SDE-3000',
  'PLATE REVERB',
  'HALL REVERB',
];

export const KatanaEditorPanel: React.FC<KatanaEditorPanelProps> = ({ preset, onChange }) => {
  const patchEq = (partial: Partial<KatanaPresetParams['eq']>) =>
    onChange({ ...preset, eq: { ...preset.eq, ...partial } });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Identificação &amp; Pré-Amplificador (BOSS KATANA-110 BASS)</h2>
            <p className="card-subtitle">
              Nome limitado a 16 caracteres ASCII para compatibilidade exata com o BOSS Tone Studio (.tsl).
            </p>
          </div>
          <span className="badge badge-warn">Etapa 1 · Formato .tsl</span>
        </div>

        <div className="grid-4" style={{ marginBottom: 14 }}>
          <div className="field">
            <label htmlFor="ktn-name">Nome do Patch (máx. 16)</label>
            <input
              id="ktn-name"
              className="input"
              maxLength={16}
              value={preset.name}
              onChange={(e) => onChange({ ...preset, name: e.target.value.slice(0, 16) })}
            />
          </div>
          <div className="field">
            <label htmlFor="ktn-slot">Slot Alvo no Amplificador</label>
            <select
              id="ktn-slot"
              className="select"
              value={preset.targetSlot}
              onChange={(e) => onChange({ ...preset, targetSlot: e.target.value as KatanaSlotId })}
            >
              {SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot === 'PANEL' ? 'PANEL (Painel Físico)' : `${slot} (Tone Setting)`}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ktn-amp">Tipo de Amp (TYPE)</label>
            <select
              id="ktn-amp"
              className="select"
              value={preset.ampType}
              onChange={(e) => onChange({ ...preset, ampType: e.target.value as KatanaAmpType })}
            >
              {AMP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ktn-shape">Chave SHAPE</label>
            <select
              id="ktn-shape"
              className="select"
              value={preset.shape}
              onChange={(e) => onChange({ ...preset, shape: e.target.value as KatanaShapeMode })}
            >
              {SHAPES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-4" style={{ marginBottom: 14 }}>
          <KnobSlider
            id="ktn-gain"
            label="Ganho (GAIN)"
            value={preset.gain}
            onChange={(gain) => onChange({ ...preset, gain })}
          />
          <KnobSlider
            id="ktn-vol"
            label="Volume (VOLUME)"
            value={preset.volume}
            onChange={(volume) => onChange({ ...preset, volume })}
          />
          <KnobSlider
            id="ktn-dry"
            label="Sinal Limpo (DRY LEVEL)"
            value={preset.dryLevel}
            onChange={(dryLevel) => onChange({ ...preset, dryLevel })}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label className="toggle-line">
              <span>PAD Entrada (-10 dB)</span>
              <input
                type="checkbox"
                checked={preset.pad}
                onChange={(e) => onChange({ ...preset, pad: e.target.checked })}
              />
            </label>
            <label className="toggle-line">
              <span>BLEND Paralelo</span>
              <input
                type="checkbox"
                checked={preset.blendEnabled}
                onChange={(e) => onChange({ ...preset, blendEnabled: e.target.checked })}
              />
            </label>
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="ktn-air">Line Out Air Feel</label>
            <select
              id="ktn-air"
              className="select"
              value={preset.lineOutAirFeel}
              onChange={(e) =>
                onChange({ ...preset, lineOutAirFeel: e.target.value as KatanaLineOutAirFeel })
              }
            >
              <option value="LIVE">LIVE</option>
              <option value="REC">REC</option>
              <option value="BLEND">BLEND</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="ktn-power">Power Control</label>
            <select
              id="ktn-power"
              className="select"
              value={preset.powerControl}
              onChange={(e) =>
                onChange({ ...preset, powerControl: e.target.value as KatanaPowerControl })
              }
            >
              <option value="MAX">MAX (110W)</option>
              <option value="1W">1W (Estudo)</option>
              <option value="STANDBY">STANDBY</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="ktn-cat">Categoria</label>
            <input
              id="ktn-cat"
              className="input"
              value={preset.category}
              onChange={(e) => onChange({ ...preset, category: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Equalizador de 4 Bandas (EQ)</h2>
            <p className="card-subtitle">
              Controles Bass, Low Mid, High Mid (com frequência central selecionável) e Treble.
            </p>
          </div>
        </div>
        <div className="grid-4">
          <KnobSlider
            id="ktn-eq-bass"
            label="Graves (BASS)"
            value={preset.eq.bass}
            onChange={(bass) => patchEq({ bass })}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <KnobSlider
              id="ktn-eq-lmid"
              label="Médios-Graves (LOW MID)"
              value={preset.eq.lowMid}
              onChange={(lowMid) => patchEq({ lowMid })}
            />
            <select
              aria-label="Frequência Low Mid"
              className="select"
              value={preset.eq.lowMidFreq}
              onChange={(e) => patchEq({ lowMidFreq: e.target.value as KatanaLowMidFreq })}
            >
              <option value="125Hz">Centro: 125 Hz</option>
              <option value="250Hz">Centro: 250 Hz</option>
              <option value="500Hz">Centro: 500 Hz</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <KnobSlider
              id="ktn-eq-hmid"
              label="Médios-Agudos (HIGH MID)"
              value={preset.eq.highMid}
              onChange={(highMid) => patchEq({ highMid })}
            />
            <select
              aria-label="Frequência High Mid"
              className="select"
              value={preset.eq.highMidFreq}
              onChange={(e) => patchEq({ highMidFreq: e.target.value as KatanaHighMidFreq })}
            >
              <option value="800Hz">Centro: 800 Hz</option>
              <option value="1.6kHz">Centro: 1.6 kHz</option>
              <option value="3.2kHz">Centro: 3.2 kHz</option>
            </select>
          </div>
          <KnobSlider
            id="ktn-eq-treble"
            label="Agudos (TREBLE)"
            value={preset.eq.treble}
            onChange={(treble) => patchEq({ treble })}
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Compressor (COMP) &amp; Drive (DRIVE)</h2>
          </div>
          <div className="grid-2">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="toggle-line">
                <span>Ativar COMP</span>
                <input
                  type="checkbox"
                  checked={preset.comp.enabled}
                  onChange={(e) =>
                    onChange({ ...preset, comp: { ...preset.comp, enabled: e.target.checked } })
                  }
                />
              </label>
              <select
                aria-label="Modelo do Compressor"
                className="select"
                value={preset.comp.model}
                onChange={(e) =>
                  onChange({
                    ...preset,
                    comp: { ...preset.comp, model: e.target.value as KatanaCompModel },
                  })
                }
              >
                {COMP_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <KnobSlider
                id="ktn-comp-lvl"
                label="Nível COMP"
                value={preset.comp.level}
                onChange={(level) =>
                  onChange({ ...preset, comp: { ...preset.comp, level } })
                }
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="toggle-line">
                <span>Ativar DRIVE</span>
                <input
                  type="checkbox"
                  checked={preset.drive.enabled}
                  onChange={(e) =>
                    onChange({
                      ...preset,
                      drive: { ...preset.drive, enabled: e.target.checked },
                    })
                  }
                />
              </label>
              <select
                aria-label="Modelo do Drive"
                className="select"
                value={preset.drive.model}
                onChange={(e) =>
                  onChange({
                    ...preset,
                    drive: { ...preset.drive, model: e.target.value as KatanaDriveModel },
                  })
                }
              >
                {DRIVE_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <KnobSlider
                id="ktn-drv-lvl"
                label="Nível DRIVE"
                value={preset.drive.level}
                onChange={(level) =>
                  onChange({ ...preset, drive: { ...preset.drive, level } })
                }
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">FX1, FX2 &amp; Noise Suppressor</h2>
          </div>
          <div className="grid-2">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="toggle-line">
                <span>Ativar FX1</span>
                <input
                  type="checkbox"
                  checked={preset.fx1.enabled}
                  onChange={(e) =>
                    onChange({ ...preset, fx1: { ...preset.fx1, enabled: e.target.checked } })
                  }
                />
              </label>
              <select
                aria-label="Modelo do FX1"
                className="select"
                value={preset.fx1.model}
                onChange={(e) =>
                  onChange({
                    ...preset,
                    fx1: { ...preset.fx1, model: e.target.value as KatanaFx1Model },
                  })
                }
              >
                {FX1_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <KnobSlider
                id="ktn-fx1-lvl"
                label="Nível FX1"
                value={preset.fx1.level}
                onChange={(level) => onChange({ ...preset, fx1: { ...preset.fx1, level } })}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="toggle-line">
                <span>Ativar FX2</span>
                <input
                  type="checkbox"
                  checked={preset.fx2.enabled}
                  onChange={(e) =>
                    onChange({ ...preset, fx2: { ...preset.fx2, enabled: e.target.checked } })
                  }
                />
              </label>
              <select
                aria-label="Modelo do FX2"
                className="select"
                value={preset.fx2.model}
                onChange={(e) =>
                  onChange({
                    ...preset,
                    fx2: { ...preset.fx2, model: e.target.value as KatanaFx2Model },
                  })
                }
              >
                {FX2_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <KnobSlider
                id="ktn-fx2-lvl"
                label="Nível FX2"
                value={preset.fx2.level}
                onChange={(level) => onChange({ ...preset, fx2: { ...preset.fx2, level } })}
              />
            </div>
          </div>

          <div className="grid-2" style={{ marginTop: 12 }}>
            <KnobSlider
              id="ktn-fx2-tap"
              label="FX2 Tap Tempo"
              value={preset.fx2.tapMs}
              min={40}
              max={2000}
              unit=" ms"
              onChange={(tapMs) => onChange({ ...preset, fx2: { ...preset.fx2, tapMs } })}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label className="toggle-line">
                <span>Noise Suppressor (NS)</span>
                <input
                  type="checkbox"
                  checked={preset.noiseSuppressor.enabled}
                  onChange={(e) =>
                    onChange({
                      ...preset,
                      noiseSuppressor: { ...preset.noiseSuppressor, enabled: e.target.checked },
                    })
                  }
                />
              </label>
              <KnobSlider
                id="ktn-ns-th"
                label="Limiar NS"
                value={preset.noiseSuppressor.threshold}
                onChange={(threshold) =>
                  onChange({
                    ...preset,
                    noiseSuppressor: { ...preset.noiseSuppressor, threshold },
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
