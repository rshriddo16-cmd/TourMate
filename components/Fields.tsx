import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export const Stepper: React.FC<StepperProps> = ({ label, value, min, max, onChange }) => (
  <div className="field" role="group" aria-label={label}>
    <span className="field-label">{label}</span>
    <div className="stepper">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}><Minus /></button>
      <output key={value}>{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}><Plus /></button>
    </div>
  </div>
);

interface BudgetFieldProps {
  id: string;
  label: string;
  value?: number;
  onChange: (value?: number) => void;
}

export const BudgetField: React.FC<BudgetFieldProps> = ({ id, label, value, onChange }) => {
  const [text, setText] = useState(value ? value.toLocaleString('en-US') : '');
  useEffect(() => setText(value ? value.toLocaleString('en-US') : ''), [value]);
  const commit = () => {
    const amount = Number(text.replace(/\D/g, ''));
    onChange(amount || undefined);
    setText(amount ? amount.toLocaleString('en-US') : '');
  };
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="money">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Any"
          value={text}
          onChange={e => setText(e.target.value.replace(/[^\d,]/g, ''))}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }}
        />
        <span>BDT</span>
      </div>
    </div>
  );
};
