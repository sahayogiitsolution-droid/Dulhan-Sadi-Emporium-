import React, { useState } from 'react';
import { KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ActiveSessionRole } from '../../types/erp';

interface StaffPinModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (role: ActiveSessionRole) => void;
}

export const StaffPinModal: React.FC<StaffPinModalProps> = ({ open, onClose, onSuccess }) => {
  const { activeTenant, session, isAuthenticated, switchSessionByPin } = useERP();
  const [pinMode, setPinMode] = useState<'staff' | 'owner'>('staff');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const targetLen = pinMode === 'staff' ? 4 : 6;

  const handleDigit = (d: string) => {
    setError('');
    if (pin.length < targetLen) {
      const next = pin + d;
      setPin(next);
      if (next.length === targetLen) {
        const res = switchSessionByPin(next);
        if (res.ok) {
          setPin('');
          if (res.role && onSuccess) {
            onSuccess(res.role);
          }
          onClose();
        } else {
          setError(res.error || 'Invalid PIN');
          setTimeout(() => setPin(''), 400);
        }
      }
    }
  };

  const handleModeSwitch = (mode: 'staff' | 'owner') => {
    setPinMode(mode);
    setPin('');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {activeTenant.shopName} · ERP Access
              </h2>
              <p className="text-[11px] text-slate-500">
                Authorized Staff &amp; Owner Login Gate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPin('');
              setError('');
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode Selector: 4-Digit Staff vs 6-Digit Owner/Admin */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => handleModeSwitch('staff')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                pinMode === 'staff'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Staff (4-Digit PIN)</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('owner')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                pinMode === 'owner'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Owner (6-Digit PIN)</span>
            </button>
          </div>

          <div className="text-center">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {pinMode === 'staff'
                ? 'Enter your 4-Digit Staff PIN (Cashier / Tailor / Stock / Manager)'
                : 'Enter your 6-Digit Owner or Super Admin PIN'}
            </p>
            {isAuthenticated && (
              <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                Current Active Session: {session.name} ({session.role})
              </p>
            )}
          </div>

          {/* PIN Dots */}
          <div className="flex items-center justify-center gap-2.5">
            {Array.from({ length: targetLen }).map((_, idx) => (
              <div
                key={idx}
                className={`h-11 w-10 rounded-lg border flex items-center justify-center font-mono text-lg font-bold transition ${
                  pin.length > idx
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-400'
                }`}
              >
                {pin.length > idx ? '•' : ''}
              </div>
            ))}
          </div>

          {error && (
            <p className="text-center text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 py-2 px-3 rounded-lg border border-red-200 dark:border-red-900">
              {error}
            </p>
          )}

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-base font-bold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition cursor-pointer shadow-2xs"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError('');
              }}
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-base font-bold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition cursor-pointer shadow-2xs"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((p) => p.slice(0, -1))}
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
