import React, { useState } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ActiveSessionRole } from '../../types/erp';

interface StaffPinModalProps {
  open: boolean;
  onClose: () => void;
}

export const StaffPinModal: React.FC<StaffPinModalProps> = ({ open, onClose }) => {
  const { state, session, switchSessionByPin, switchRoleDirect } = useERP();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleDigit = (d: string) => {
    setError('');
    if (pin.length < 4) {
      const next = pin + d;
      setPin(next);
      if (next.length === 4) {
        const res = switchSessionByPin(next);
        if (res.ok) {
          setPin('');
          onClose();
        } else {
          setError(res.error || 'Invalid PIN');
          setTimeout(() => setPin(''), 350);
        }
      }
    }
  };

  const quickRoles: { role: ActiveSessionRole; pinHint: string; desc: string }[] = [
    { role: 'Owner', pinHint: '1111', desc: 'Full access, margins, payroll & settings' },
    { role: 'Cashier', pinHint: '3333', desc: 'POS, returns, alterations, khata (hides cost/payroll)' },
    { role: 'Stock Manager', pinHint: '8888', desc: 'Inventory, rolls, GRN, barcodes, audits' },
    { role: 'Tailor / Master', pinHint: '6666', desc: 'Alteration workflow & OTP delivery' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-slate-700" />
            <h2 className="text-base font-semibold text-slate-900">Switch Staff Session &amp; Role</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* PIN Pad */}
          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Enter 4-Digit Staff PIN</p>
            <p className="mt-1 text-xs text-slate-500">
              Active: <span className="font-medium text-slate-900">{session.name}</span> · {session.role}
            </p>

            <div className="mt-4 flex items-center justify-center gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`h-11 w-11 rounded-md border flex items-center justify-center font-mono text-lg font-semibold ${
                    pin.length > idx
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-400'
                  }`}
                >
                  {pin.length > idx ? '•' : ''}
                </div>
              ))}
            </div>

            {error && <p className="mt-2.5 text-center text-xs font-medium text-red-600">{error}</p>}

            <div className="mt-5 grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-11 rounded-md border border-slate-200 bg-white font-mono text-base font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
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
                className="h-11 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-11 rounded-md border border-slate-200 bg-white font-mono text-base font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setPin((p) => p.slice(0, -1))}
                className="h-11 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>

          {/* Quick Role Directory for Testing RBAC */}
          <div className="p-6 bg-slate-50/70">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <ShieldCheck className="w-4 h-4 text-slate-600" />
              <span>Quick Switch &amp; Staff PIN Directory</span>
            </div>
            <div className="mt-3 space-y-2">
              {quickRoles.map((item) => {
                const isActive = session.role === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => {
                      switchRoleDirect(item.role);
                      onClose();
                    }}
                    className={`w-full text-left rounded-md border px-3.5 py-2.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{item.role}</span>
                      <span
                        className={`font-mono text-xs ${
                          isActive ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        PIN {item.pinHint}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-xs ${
                        isActive ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-600 mb-1.5">Active Staff PINs</p>
              <div className="max-h-28 overflow-y-auto space-y-1 text-xs text-slate-600">
                {state.employees
                  .filter((e) => e.active)
                  .map((e) => (
                    <div key={e.id} className="flex items-center justify-between font-mono">
                      <span className="font-sans truncate pr-2">
                        {e.name} · {e.role}
                      </span>
                      <span className="text-slate-800">{e.pin}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
