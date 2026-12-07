import React from 'react';

interface KnobSliderProps {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export const KnobSlider: React.FC<KnobSliderProps> = ({
  id,
  label,
  value,
  min = 0,
  max = 100,
  unit = '',
  onChange,
}) => {
  return (
    <div className="knob-row">
      <div className="knob-head">
        <label htmlFor={id}>{label}</label>
        <strong>
          {value}
          {unit}
        </strong>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
};
