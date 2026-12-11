'use client';

import React from 'react';
import {ChevronUp, ChevronDown} from 'lucide-react';

interface TimeStepperInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  ariaLabel?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseTime(value: string): {hours: number; minutes: number} {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec((value || '').trim());
  if (!match) return {hours: 23, minutes: 59};
  const h = Math.min(23, Math.max(0, Number(match[1]) || 0));
  const m = Math.min(59, Math.max(0, Number(match[2]) || 0));
  return {hours: h, minutes: m};
}

export function TimeStepperInput({
  value,
  onChange,
  ariaLabel = 'Pilih Jam',
}: TimeStepperInputProps) {
  const {hours, minutes} = parseTime(value);

  const stepHour = (delta: number) => {
    const nextH = (hours + delta + 24) % 24;
    onChange(`${pad2(nextH)}:${pad2(minutes)}`);
  };

  const stepMinute = (delta: number) => {
    const nextM = (minutes + delta + 60) % 60;
    onChange(`${pad2(hours)}:${pad2(nextM)}`);
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1 shadow-xs"
    >
      {/* Jam */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => stepHour(1)}
          aria-label="Tambah jam"
          className="p-0.5 rounded hover:bg-sky-100 text-slate-500 hover:text-[#0284c7] transition-colors cursor-pointer"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          aria-label="Jam"
          value={pad2(hours)}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '');
            if (digits === '') {
              onChange(`00:${pad2(minutes)}`);
              return;
            }
            const nextH = Math.min(23, Math.max(0, Number(digits)));
            onChange(`${pad2(nextH)}:${pad2(minutes)}`);
          }}
          className="w-7 text-center font-mono text-xs font-bold text-[#29344a] bg-white border border-slate-200/80 rounded py-0.5 tabular-nums focus:outline-none focus:border-sky-400"
        />
        <button
          type="button"
          onClick={() => stepHour(-1)}
          aria-label="Kurangi jam"
          className="p-0.5 rounded hover:bg-sky-100 text-slate-500 hover:text-[#0284c7] transition-colors cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <span className="font-mono text-sm font-bold text-slate-400 select-none">
        :
      </span>

      {/* Menit */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => stepMinute(1)}
          aria-label="Tambah menit"
          className="p-0.5 rounded hover:bg-sky-100 text-slate-500 hover:text-[#0284c7] transition-colors cursor-pointer"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          aria-label="Menit"
          value={pad2(minutes)}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '');
            if (digits === '') {
              onChange(`${pad2(hours)}:00`);
              return;
            }
            const nextM = Math.min(59, Math.max(0, Number(digits)));
            onChange(`${pad2(hours)}:${pad2(nextM)}`);
          }}
          className="w-7 text-center font-mono text-xs font-bold text-[#29344a] bg-white border border-slate-200/80 rounded py-0.5 tabular-nums focus:outline-none focus:border-sky-400"
        />
        <button
          type="button"
          onClick={() => stepMinute(-1)}
          aria-label="Kurangi menit"
          className="p-0.5 rounded hover:bg-sky-100 text-slate-500 hover:text-[#0284c7] transition-colors cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <span className="text-[10px] font-semibold text-slate-400 ml-0.5 select-none">
        WIB
      </span>
    </div>
  );
}
