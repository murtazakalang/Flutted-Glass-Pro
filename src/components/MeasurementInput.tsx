
import React from 'react';

interface MeasurementInputProps {
  label: string;
  value: number;
  unit: 'mm' | 'inches';
  onChange: (val: number) => void;
}

export const MeasurementInput: React.FC<MeasurementInputProps> = ({ label, value, unit, onChange }) => {
  if (unit === 'mm') {
    return (
      <div className="space-y-1">
        <label className="block text-[10px] text-slate-400 uppercase font-bold">{label} (mm)</label>
        <input 
          type="number"
          className="w-full bg-slate-50 border border-slate-200 rounded p-1.5 text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        />
      </div>
    );
  }

  // Inches + Soot mode
  const inches = Math.floor(value);
  const soot = Math.round((value - inches) * 8);

  const handleInchesChange = (val: string) => {
    const newInches = parseInt(val) || 0;
    onChange(newInches + soot / 8);
  };

  const handleSootChange = (val: string) => {
    const newSoot = parseInt(val) || 0;
    onChange(inches + newSoot / 8);
  };

  return (
    <div className="space-y-1">
      <label className="block text-[10px] text-slate-400 uppercase font-bold">{label}</label>
      <div className="flex gap-1">
        <div className="relative flex-1">
          <input 
            type="number"
            className="w-full bg-slate-50 border border-slate-200 rounded pl-2.5 pr-5 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            value={inches}
            onChange={(e) => handleInchesChange(e.target.value)}
          />
          <span className="absolute right-2 top-1.5 text-[10px] text-slate-400 select-none">"</span>
        </div>
        <div className="relative w-14">
          <input 
            type="number"
            min="0"
            max="7"
            className="w-full bg-slate-50 border border-slate-200 rounded pl-2.5 pr-5 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            value={soot}
            onChange={(e) => handleSootChange(e.target.value)}
          />
          <span className="absolute right-2 top-1.5 text-[10px] text-slate-400 select-none italic">s</span>
        </div>
      </div>
    </div>
  );
};
