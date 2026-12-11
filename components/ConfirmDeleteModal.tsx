'use client';

import React from 'react';
import {AlertTriangle} from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  itemName: string;
  subtitle?: string;
  confirmLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}

export function ConfirmDeleteModal({
  isOpen,
  title,
  itemName,
  subtitle,
  confirmLabel = 'Ya, Hapus',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/80 text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3.5">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
          Anda yakin ingin menghapus{' '}
          <span className="font-semibold text-slate-800">{itemName}</span>?
        </p>
        {subtitle && (
          <p className="text-[11px] text-slate-400 mt-1.5 bg-slate-50 rounded-lg px-3 py-1.5 inline-block max-w-full truncate">
            {subtitle}
          </p>
        )}
        <div className="flex items-center justify-center gap-2.5 mt-5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="flex-1 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-rose-500 to-rose-600 hover:brightness-105 rounded-xl shadow-sm shadow-rose-500/25 transition-all disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Menghapus...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
