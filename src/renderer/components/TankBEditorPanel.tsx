import React from 'react';
import {
  TANK_B_PREAMP_NAMES,
  TANK_B_SLOTS,
} from '../../shared/formats/tank-b/tankBCodec';
import type { TankBModType, TankBPresetParams } from '../../shared/types/tone';
import { KnobSlider } from './KnobSlider';

interface TankBEditorPanelProps {
  preset: TankBPresetParams;
  onChange: (next: TankBPresetParams) => void;
}

const MOD_TYPES: TankBModType[] = ['OFF', 'CHORUS', 'FLANGER', 'PHASER'];

function rgbToHex([r, g, b]: [number, number, number]): string {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0'))
      .join('')
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [16, 185, 129];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export const TankBEditorPanel: React.FC<TankBEditorPanelProps> = ({ preset, onChange }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="notice-banner warn">
        <strong>Etapa 2 — M-VAVE TANK-B:</strong> A estrutura binária de 21 bytes segue o codec
        comunitário da família Tank e deve ser validada com o editor oficial <strong>M-EFCS</strong>{' '}
        no Windows e no macOS após a conclusão da Etapa 1 (Katana-110 Bass).
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Pré-Amp, Gabinete IR &amp; Slot (M-VAVE TANK-B)</h2>
            <p className="card-subtitle">
              9 modelos de pré-amp de contrabaixo, 8 slots de IR Cab e 36 bancos/slots (1A a 9D).
            </p>
          </div>
          <span className="badge badge-ok">Etapa 2 · Binário 21 bytes / M-EFCS</span>
        </div>

        <div className="grid-4" style={{ marginBottom: 14 }}>
          <div className="field">
            <label htmlFor="tb-name">Nome do Preset</label>
            <input
              id="tb-name"
              className="input"
              maxLength={16}
              value={preset.name}
              onChange={(e) => onChange({ ...preset, name: e.target.value.slice(0, 16) })}
            />
          </div>
          <div className="field">
            <label htmlFor="tb-slot">Slot Alvo (1A–9D)</label>
            <select
              id="tb-slot"
              className="select"
              value={preset.targetSlot}
              onChange={(e) => onChange({ ...preset, targetSlot: e.target.value })}
            >
              {TANK_B_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  Slot {slot}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tb-preamp">Modelo de Pré-Amp (1–9)</label>
            <select
              id="tb-preamp"
              className="select"
              value={preset.preampModel}
              onChange={(e) =>
                onChange({
                  ...preset,
                  preampModel: Number(e.target.value) as TankBPresetParams['preampModel'],
                })
              }
            >
              {Object.entries(TANK_B_PREAMP_NAMES).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tb-ir">Slot IR Cab (0 = Off, 1–8)</label>
            <select
              id="tb-ir"
              className="select"
              value={preset.irCabSlot}
              onChange={(e) =>
                onChange({
                  ...preset,
                  irCabSlot: Number(e.target.value) as TankBPresetParams['irCabSlot'],
                })
              }
            >
              <option value={0}>0 - Desligado (Bypass)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
                <option key={idx} value={idx}>
                  IR Cab #{idx}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-4">
          <KnobSlider
            id="tb-gain"
            label="Ganho (Gain)"
            value={preset.gain}
            onChange={(gain) => onChange({ ...preset, gain })}
          />
          <KnobSlider
            id="tb-vol"
            label="Volume Master"
            value={preset.volume}
            onChange={(volume) => onChange({ ...preset, volume })}
          />
          <label className="toggle-line">
            <span>Ativar Pré-Amp</span>
            <input
              type="checkbox"
              checked={preset.ampEnabled}
              onChange={(e) => onChange({ ...preset, ampEnabled: e.target.checked })}
            />
          </label>
          <div className="field">
            <label htmlFor="tb-led">Cor LED do Footswitch</label>
            <input
              id="tb-led"
              type="color"
              className="input"
              style={{ height: 38, padding: 3 }}
              value={rgbToHex(preset.ledColorRgb)}
              onChange={(e) => onChange({ ...preset, ledColorRgb: hexToRgb(e.target.value) })}
            />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Equalizador 3 Bandas &amp; Dinâmica</h2>
          </div>
          <div className="grid-3" style={{ marginBottom: 12 }}>
            <KnobSlider
              id="tb-bass"
              label="Graves (Bass)"
              value={preset.eq.bass}
              onChange={(bass) => onChange({ ...preset, eq: { ...preset.eq, bass } })}
            />
            <KnobSlider
              id="tb-mid"
              label="Médios (Middle)"
              value={preset.eq.middle}
              onChange={(middle) => onChange({ ...preset, eq: { ...preset.eq, middle } })}
            />
            <KnobSlider
              id="tb-treb"
              label="Agudos (Treble)"
              value={preset.eq.treble}
              onChange={(treble) => onChange({ ...preset, eq: { ...preset.eq, treble } })}
            />
          </div>
          <div className="grid-2">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label className="toggle-line">
                <span>Ativar Compressor</span>
                <input
                  type="checkbox"
                  checked={preset.compressorEnabled}
                  onChange={(e) =>
                    onChange({ ...preset, compressorEnabled: e.target.checked })
                  }
                />
              </label>
              <KnobSlider
                id="tb-comp"
                label="Nível Compressor"
                value={preset.compressorLevel}
                onChange={(compressorLevel) => onChange({ ...preset, compressorLevel })}
              />
            </div>
            <KnobSlider
              id="tb-gate"
              label="Noise Gate"
              value={preset.noiseGate}
              onChange={(noiseGate) => onChange({ ...preset, noiseGate })}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Modulação, Delay &amp; Reverb</h2>
          </div>
          <div className="grid-3">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="field">
                <label htmlFor="tb-mod">Modulação</label>
                <select
                  id="tb-mod"
                  className="select"
                  value={preset.modulation.type}
                  onChange={(e) =>
                    onChange({
                      ...preset,
                      modulation: {
                        ...preset.modulation,
                        type: e.target.value as TankBModType,
                      },
                    })
                  }
                >
                  {MOD_TYPES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <KnobSlider
                id="tb-mod-lvl"
                label="Nível Mod"
                value={preset.modulation.level}
                onChange={(level) =>
                  onChange({ ...preset, modulation: { ...preset.modulation, level } })
                }
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label className="toggle-line">
                <span>Ativar Delay</span>
                <input
                  type="checkbox"
                  checked={preset.delay.enabled}
                  onChange={(e) =>
                    onChange({
                      ...preset,
                      delay: { ...preset.delay, enabled: e.target.checked },
                    })
                  }
                />
              </label>
              <KnobSlider
                id="tb-dly-mix"
                label="Delay Mix"
                value={preset.delay.mix}
                onChange={(mix) => onChange({ ...preset, delay: { ...preset.delay, mix } })}
              />
              <KnobSlider
                id="tb-dly-ms"
                label="Tempo"
                min={40}
                max={1000}
                unit=" ms"
                value={preset.delay.timeMs}
                onChange={(timeMs) => onChange({ ...preset, delay: { ...preset.delay, timeMs } })}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label className="toggle-line">
                <span>Ativar Reverb</span>
                <input
                  type="checkbox"
                  checked={preset.reverb.enabled}
                  onChange={(e) =>
                    onChange({
                      ...preset,
                      reverb: { ...preset.reverb, enabled: e.target.checked },
                    })
                  }
                />
              </label>
              <KnobSlider
                id="tb-rev-lvl"
                label="Reverb"
                value={preset.reverb.level}
                onChange={(level) =>
                  onChange({ ...preset, reverb: { ...preset.reverb, level } })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
