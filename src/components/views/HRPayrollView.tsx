import React, { useState } from 'react';
import {
  CalendarCheck,
  DollarSign,
  KeyRound,
  Plus,
  Printer,
  Shield,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import {
  AttendanceStatus,
  Employee,
  EmployeeRole,
  PayrollRecord,
  PermissionKey,
} from '../../types/erp';
import { currentMonthYM, formatINR, todayYMD, uid } from '../../utils/format';

export const HRPayrollView: React.FC = () => {
  const {
    state,
    activeTenant,
    hasPermission,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    upsertAttendance,
    recordSalaryAdvance,
    upsertPayrollRecord,
    toggleRolePermission,
  } = useERP();

  const [subTab, setSubTab] = useState<'directory' | 'attendance' | 'payroll' | 'rbac'>(
    'directory'
  );
  const [selectedDate, setSelectedDate] = useState(todayYMD());
  const [selectedMonth, setSelectedMonth] = useState(currentMonthYM());

  // Add / Edit Employee Modal with Details Tab support
  const [editingEmp, setEditingEmp] = useState<Partial<Employee> | null>(null);
  const [modalActiveTab, setModalActiveTab] = useState<'basic' | 'details'>('basic');

  const [printingSlip, setPrintingSlip] = useState<{
    employee: Employee;
    record: PayrollRecord;
  } | null>(null);

  // Bonus & Advance inputs per employee for live payroll calculator
  const [bonusMap, setBonusMap] = useState<Record<string, number>>({});
  const [deductAdvanceMap, setDeductAdvanceMap] = useState<Record<string, number>>({});

  if (!hasPermission('employees_payroll')) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm font-semibold text-slate-900">
          Employee &amp; Payroll Module Restricted
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Switch to Owner (PIN 1111) or Store Manager (PIN 2222) using the Staff PIN button in the top bar.
        </p>
      </div>
    );
  }

  const roles: EmployeeRole[] = [
    'Owner',
    'Store Manager',
    'Cashier',
    'Salesman',
    'Tailor / Master',
    'Stock Manager',
  ];

  const allPermissions: { key: PermissionKey; label: string }[] = [
    { key: 'pos_billing', label: 'POS & Barcode Billing' },
    { key: 'view_cost_margin', label: 'View Purchase Cost & Profit Margins' },
    { key: 'inventory_manage', label: 'Dual Inventory, Rolls & Barcode Labels' },
    { key: 'purchase_grn', label: 'Purchase Entry (GRN) & Suppliers' },
    { key: 'alterations', label: 'Tailor Alterations & OTP Delivery' },
    { key: 'exchanges', label: 'Exchanges & Credit Notes' },
    { key: 'customers_khata', label: 'Customer Khata & Loyalty 360°' },
    { key: 'employees_payroll', label: 'Employee Directory, Attendance & Payroll' },
    { key: 'reports_financial', label: 'Financial P&L, GST & Dead-Stock Reports' },
    { key: 'settings_tenant', label: 'Shop GST Slabs & Role Permissions' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Employee Directory, Attendance, Payroll &amp; Staff PIN RBAC
          </h1>
          <p className="text-xs text-slate-500">
            Salesmen &amp; Tailors sync automatically with POS Billing and Alteration Slips
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setModalActiveTab('basic');
            setEditingEmp({
              empCode: `EMP-${101 + state.employees.length}`,
              name: '',
              phone: '',
              email: '',
              role: 'Salesman',
              branchId: state.branches[0]?.id || 'br-main',
              joiningDate: todayYMD(),
              shiftStart: '10:00',
              shiftEnd: '20:30',
              pin: String(Math.floor(1000 + Math.random() * 9000)),
              baseSalary: 18000,
              commissionPercent: 2.5,
              monthlyTarget: 120000,
              advanceBalance: 0,
              bankOrUpi: '',
              idProof: 'Aadhaar Verified',
              active: true,
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {(
          [
            { id: 'directory', label: 'Employee Directory & PINs', icon: KeyRound },
            { id: 'attendance', label: 'Daily Attendance & Shift Logs', icon: CalendarCheck },
            { id: 'payroll', label: 'Payroll, Commissions & Salary Slips', icon: DollarSign },
            { id: 'rbac', label: 'Role Permissions (RBAC Matrix)', icon: Shield },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              subTab === t.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* 1. EMPLOYEE DIRECTORY */}
      {subTab === 'directory' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="py-2.5 px-4 font-medium">Employee / ID</th>
                <th className="py-2.5 px-4 font-medium">Designation &amp; Branch</th>
                <th className="py-2.5 px-4 font-medium">Shift &amp; Staff PIN</th>
                <th className="py-2.5 px-4 font-medium text-right">Base Salary</th>
                <th className="py-2.5 px-4 font-medium text-right">Comm % / Target</th>
                <th className="py-2.5 px-4 font-medium text-right">Advance Balance</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.employees.map((emp) => {
                const branch = state.branches.find((b) => b.id === emp.branchId);
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{emp.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {emp.empCode} · {emp.phone}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{emp.role}</p>
                      <p className="text-[11px] text-slate-500">{branch?.name}</p>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <p className="text-slate-800">
                        {emp.shiftStart} – {emp.shiftEnd}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5">
                          {emp.role === 'Owner' ? '6-Digit PIN:' : '4-Digit PIN:'} {emp.pin}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextPin =
                              emp.role === 'Owner'
                                ? String(Math.floor(100000 + Math.random() * 900000))
                                : String(Math.floor(1000 + Math.random() * 9000));
                            updateEmployee(emp.id, { pin: nextPin });
                          }}
                          className="text-[10px] font-sans font-semibold text-slate-600 hover:text-indigo-600 underline cursor-pointer"
                          title="Generate new random PIN"
                        >
                          Reset PIN
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                      {formatINR(emp.baseSalary)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      <p className="text-slate-800">{emp.commissionPercent}%</p>
                      <p className="text-[11px] text-slate-400">
                        Target {formatINR(emp.monthlyTarget)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      <span
                        className={
                          emp.advanceBalance > 0
                            ? 'font-semibold text-amber-700'
                            : 'text-slate-400'
                        }
                      >
                        {formatINR(emp.advanceBalance)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setModalActiveTab('basic');
                            setEditingEmp(emp);
                          }}
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          Edit / Set PIN
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateEmployee(emp.id, { active: !emp.active })
                          }
                          className={`text-xs font-medium cursor-pointer ${
                            emp.active ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {emp.active ? 'Active' : 'Inactive'}
                        </button>
                        {emp.role !== 'Owner' && (
                          <button
                            type="button"
                            onClick={() => deleteEmployee(emp.id)}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Delete Employee"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 2. DAILY ATTENDANCE & SHIFT REGISTER */}
      {subTab === 'attendance' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-700">Attendance Date:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                state.employees
                  .filter((e) => e.active)
                  .forEach((emp) => {
                    upsertAttendance({
                      id: uid('att'),
                      employeeId: emp.id,
                      date: selectedDate,
                      status: 'present',
                      checkIn: emp.shiftStart,
                      checkOut: emp.shiftEnd,
                      notes: 'Marked present',
                    });
                  });
              }}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Mark All Active Present
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-4 font-medium">Staff Member</th>
                  <th className="py-2.5 px-4 font-medium">Status Toggle</th>
                  <th className="py-2.5 px-4 font-medium">Check-In / Check-Out</th>
                  <th className="py-2.5 px-4 font-medium">Shift Notes</th>
                  <th className="py-2.5 px-4 font-medium text-right">Monthly Tally (P / L / HD / A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.employees.map((emp) => {
                  const rec = state.attendance.find(
                    (a) => a.employeeId === emp.id && a.date === selectedDate
                  ) || {
                    id: uid('att'),
                    employeeId: emp.id,
                    date: selectedDate,
                    status: 'present' as AttendanceStatus,
                    checkIn: emp.shiftStart,
                    checkOut: emp.shiftEnd,
                    notes: '',
                  };

                  const empLogs = state.attendance.filter((a) => a.employeeId === emp.id);
                  const pCount = empLogs.filter((a) => a.status === 'present').length;
                  const lCount = empLogs.filter((a) => a.status === 'late').length;
                  const hdCount = empLogs.filter((a) => a.status === 'half-day').length;
                  const aCount = empLogs.filter((a) => a.status === 'absent').length;

                  const statuses: { id: AttendanceStatus; label: string }[] = [
                    { id: 'present', label: 'Present' },
                    { id: 'late', label: 'Late' },
                    { id: 'half-day', label: 'Half-Day' },
                    { id: 'leave', label: 'Paid Leave' },
                    { id: 'absent', label: 'Absent' },
                  ];

                  return (
                    <tr key={emp.id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{emp.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {emp.role} · Shift {emp.shiftStart}–{emp.shiftEnd}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex rounded-md bg-slate-100 p-0.5 gap-0.5">
                          {statuses.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                upsertAttendance({
                                  ...rec,
                                  status: st.id,
                                })
                              }
                              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                                rec.status === st.id
                                  ? st.id === 'absent'
                                    ? 'bg-red-600 text-white'
                                    : st.id === 'half-day' || st.id === 'late'
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-slate-900 text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono">
                          <input
                            type="text"
                            value={rec.checkIn}
                            onChange={(e) =>
                              upsertAttendance({ ...rec, checkIn: e.target.value })
                            }
                            className="w-16 rounded border border-slate-300 px-1.5 py-1 text-xs"
                          />
                          <span>–</span>
                          <input
                            type="text"
                            value={rec.checkOut}
                            onChange={(e) =>
                              upsertAttendance({ ...rec, checkOut: e.target.value })
                            }
                            className="w-16 rounded border border-slate-300 px-1.5 py-1 text-xs"
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={rec.notes}
                          placeholder="Shift note..."
                          onChange={(e) =>
                            upsertAttendance({ ...rec, notes: e.target.value })
                          }
                          className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700">
                        {pCount}P · {lCount}L · {hdCount}HD · {aCount}A
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. PAYROLL, ADVANCES & COMMISSION CALCULATOR */}
      {subTab === 'payroll' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-700">Payroll Month:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <p className="text-xs text-slate-500">
              Automatically combines earned base salary (deducting half-days &amp; unpaid absences) + live POS invoice commissions.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-4 font-medium">Employee</th>
                  <th className="py-2.5 px-4 font-medium text-right">Earned Base</th>
                  <th className="py-2.5 px-4 font-medium text-right">POS Sales &amp; Comm.</th>
                  <th className="py-2.5 px-4 font-medium text-right">Bonus (₹)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Advance Ded. (₹)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Net Payable</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions &amp; Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.employees.map((emp) => {
                  const empAtt = state.attendance.filter((a) => a.employeeId === emp.id);
                  const halfDays = empAtt.filter((a) => a.status === 'half-day').length;
                  const absentDays = empAtt.filter((a) => a.status === 'absent').length;
                  const presentDays =
                    26 - absentDays;
                  const dailyRate = emp.baseSalary / 30;
                  const baseEarned = Math.round(
                    Math.max(0, emp.baseSalary - absentDays * dailyRate - halfDays * 0.5 * dailyRate)
                  );

                  // Live POS sales by this employee
                  const empSales = state.invoices
                    .filter((i) => i.status === 'completed' && i.salesmanId === emp.id)
                    .reduce((s, i) => s + i.grandTotal, 0);
                  const commissionEarned = Math.round((empSales * emp.commissionPercent) / 100);

                  const existingPay = state.payroll.find(
                    (p) => p.employeeId === emp.id && p.month === selectedMonth
                  );
                  const bonus = bonusMap[emp.id] ?? existingPay?.bonus ?? 0;
                  const advDeduct =
                    deductAdvanceMap[emp.id] ??
                    existingPay?.advanceDeducted ??
                    Math.min(emp.advanceBalance, 1500);

                  const netPayable = Math.max(
                    0,
                    baseEarned + commissionEarned + bonus - advDeduct
                  );

                  const currentRecord: PayrollRecord = {
                    id: existingPay?.id || uid('pay'),
                    employeeId: emp.id,
                    month: selectedMonth,
                    baseSalaryEarned: baseEarned,
                    commissionEarned,
                    bonus,
                    advanceDeducted: advDeduct,
                    netPayable,
                    status: existingPay?.status || 'draft',
                    paidDate: existingPay?.paidDate,
                    presentDays,
                    halfDays,
                    absentDays,
                    totalSales: empSales,
                  };

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{emp.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {emp.role} · Base {formatINR(emp.baseSalary)} ({halfDays} HD, {absentDays} Abs)
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-900">
                        {formatINR(baseEarned)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        <p className="font-semibold text-emerald-700">
                          +{formatINR(commissionEarned)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Sales {formatINR(empSales)} ({emp.commissionPercent}%)
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <input
                          type="number"
                          value={bonus}
                          onChange={(e) =>
                            setBonusMap((prev) => ({
                              ...prev,
                              [emp.id]: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-20 rounded border border-slate-300 px-1.5 py-1 text-right font-mono text-xs"
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex flex-col items-end gap-1">
                          <input
                            type="number"
                            value={advDeduct}
                            max={emp.advanceBalance}
                            onChange={(e) =>
                              setDeductAdvanceMap((prev) => ({
                                ...prev,
                                [emp.id]: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-20 rounded border border-slate-300 px-1.5 py-1 text-right font-mono text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => recordSalaryAdvance(emp.id, 1000)}
                            className="text-[10px] text-amber-700 hover:underline cursor-pointer"
                          >
                            +₹1,000 Advance (Bal: {formatINR(emp.advanceBalance)})
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        {formatINR(netPayable)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              upsertPayrollRecord({
                                ...currentRecord,
                                status: 'paid',
                                paidDate: todayYMD(),
                              })
                            }
                            className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                              currentRecord.status === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            }`}
                          >
                            {currentRecord.status === 'paid' ? 'Paid' : 'Pay Now'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPrintingSlip({ employee: emp, record: currentRecord })
                            }
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Slip</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. RBAC PERMISSION CUSTOMIZER */}
      {subTab === 'rbac' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="py-2.5 px-4 font-medium">Module / Capability</th>
                {roles.map((r) => (
                  <th key={r} className="py-2.5 px-3 font-medium text-center">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allPermissions.map((p) => (
                <tr key={p.key} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-4 font-medium text-slate-900">{p.label}</td>
                  {roles.map((r) => {
                    const checked = (state.rolePermissions[r] || []).includes(p.key);
                    return (
                      <td key={r} className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={r === 'Owner' && p.key === 'settings_tenant'}
                          onChange={() => toggleRolePermission(r, p.key)}
                          className="cursor-pointer"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Employee Modal with Details Tab */}
      {editingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                {editingEmp.id ? 'Edit Staff Admission & Profile' : 'New Staff Admission & Details'}
              </h3>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded">
                <button
                  type="button"
                  onClick={() => setModalActiveTab('basic')}
                  className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                    modalActiveTab === 'basic' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Basic Info &amp; Salary
                </button>
                <button
                  type="button"
                  onClick={() => setModalActiveTab('details')}
                  className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                    modalActiveTab === 'details' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Details &amp; Identity (KYC)
                </button>
              </div>
            </div>

            {/* Tab 1: Basic Info & Salary */}
            {modalActiveTab === 'basic' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editingEmp.name || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, name: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Role / Designation</label>
                  <select
                    value={editingEmp.role || 'Salesman'}
                    onChange={(e) =>
                      setEditingEmp({ ...editingEmp, role: e.target.value as EmployeeRole })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={editingEmp.phone || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, phone: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">
                    {editingEmp.role === 'Owner' ? '6-Digit Owner PIN' : '4-Digit Staff PIN'}
                  </label>
                  <input
                    type="text"
                    maxLength={editingEmp.role === 'Owner' ? 6 : 4}
                    value={editingEmp.pin || ''}
                    onChange={(e) => {
                      const maxLen = editingEmp.role === 'Owner' ? 6 : 4;
                      setEditingEmp({
                        ...editingEmp,
                        pin: e.target.value.replace(/[^0-9]/g, '').slice(0, maxLen),
                      });
                    }}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Base Monthly Salary (₹)</label>
                  <input
                    type="number"
                    value={editingEmp.baseSalary || 0}
                    onChange={(e) =>
                      setEditingEmp({ ...editingEmp, baseSalary: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Sales Commission (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={editingEmp.commissionPercent || 0}
                    onChange={(e) =>
                      setEditingEmp({
                        ...editingEmp,
                        commissionPercent: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>
            )}

            {/* Tab 2: Details & Identity (KYC) */}
            {modalActiveTab === 'details' && (
              <div className="grid grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                <div>
                  <label className="block text-slate-600 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={editingEmp.email || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, email: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                    placeholder="staff@vastraloom.in"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={editingEmp.joiningDate || todayYMD()}
                    onChange={(e) => setEditingEmp({ ...editingEmp, joiningDate: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Shift Start Time</label>
                  <input
                    type="text"
                    value={editingEmp.shiftStart || '10:00'}
                    onChange={(e) => setEditingEmp({ ...editingEmp, shiftStart: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Shift End Time</label>
                  <input
                    type="text"
                    value={editingEmp.shiftEnd || '20:30'}
                    onChange={(e) => setEditingEmp({ ...editingEmp, shiftEnd: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Monthly Sales Target (₹)</label>
                  <input
                    type="number"
                    value={editingEmp.monthlyTarget || 0}
                    onChange={(e) =>
                      setEditingEmp({
                        ...editingEmp,
                        monthlyTarget: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Bank Account / UPI Payout ID</label>
                  <input
                    type="text"
                    value={editingEmp.bankOrUpi || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, bankOrUpi: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-slate-600 mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={editingEmp.address || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, address: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                    placeholder="Flat 402, Ring Road Residency, Surat"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Emergency Contact Phone</label>
                  <input
                    type="text"
                    value={editingEmp.emergencyContact || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, emergencyContact: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                    placeholder="9825011992 (Relative)"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">ID Proof &amp; Aadhaar Number</label>
                  <input
                    type="text"
                    value={editingEmp.idProof || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, idProof: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                    placeholder="Aadhaar: 4821 9102 3349"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Staff Photo (Device Upload)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        setEditingEmp({ ...editingEmp, staffImage: String(reader.result || '') });
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="w-full text-[11px] text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs file:font-medium file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
                  />
                  {editingEmp.staffImage && (
                    <img
                      src={editingEmp.staffImage}
                      alt="Staff preview"
                      referrerPolicy="no-referrer"
                      className="mt-1.5 h-10 w-10 rounded-full object-cover border border-slate-300"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Aadhaar Card Document / Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        setEditingEmp({ ...editingEmp, aadhaarImage: String(reader.result || '') });
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="w-full text-[11px] text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs file:font-medium file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
                  />
                  {editingEmp.aadhaarImage && (
                    <img
                      src={editingEmp.aadhaarImage}
                      alt="Aadhaar preview"
                      referrerPolicy="no-referrer"
                      className="mt-1.5 h-10 w-14 rounded object-cover border border-slate-300"
                    />
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-200">
              <span className="text-[11px] text-slate-500">
                {modalActiveTab === 'basic' ? 'Step 1 of 2: Basic & Salary' : 'Step 2 of 2: Details & KYC'}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEmp(null)}
                  className="rounded border border-slate-300 px-3 py-1.5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!editingEmp.name?.trim()) return;
                    if (editingEmp.id) {
                      updateEmployee(editingEmp.id, editingEmp);
                    } else {
                      addEmployee({
                        ...(editingEmp as Employee),
                        id: uid('emp'),
                      });
                    }
                    setEditingEmp(null);
                  }}
                  className="inline-flex items-center gap-1 rounded bg-slate-900 px-4 py-1.5 font-medium text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save Staff Admission</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Salary Slip Modal */}
      {printingSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="no-print flex items-center justify-between border-b border-slate-200 px-5 py-3 bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">
                Salary Slip · {printingSlip.employee.name} ({printingSlip.record.month})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Salary Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintingSlip(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div id="print-area" className="p-6 text-xs space-y-4">
              <div className="flex justify-between items-start border-b border-slate-300 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{activeTenant.shopName}</h2>
                  <p className="text-slate-600">{activeTenant.address}</p>
                  <p className="font-mono text-slate-500">GSTIN: {activeTenant.gstin}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">PAYSLIP · {printingSlip.record.month}</p>
                  <p className="text-slate-500 capitalize">Status: {printingSlip.record.status}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-b border-slate-200 pb-3">
                <div>
                  <p className="text-slate-500">Employee Name &amp; ID</p>
                  <p className="font-semibold text-slate-900">
                    {printingSlip.employee.name} ({printingSlip.employee.empCode})
                  </p>
                  <p className="text-slate-600">{printingSlip.employee.role}</p>
                </div>
                <div className="text-right font-mono">
                  <p className="text-slate-500 font-sans">Bank / UPI &amp; Attendance</p>
                  <p>{printingSlip.employee.bankOrUpi}</p>
                  <p>
                    Present: {printingSlip.record.presentDays}d · Half-Days:{' '}
                    {printingSlip.record.halfDays} · Absent: {printingSlip.record.absentDays}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 font-mono">
                <div className="flex justify-between">
                  <span className="font-sans text-slate-600">
                    Earned Base Salary (Base {formatINR(printingSlip.employee.baseSalary)})
                  </span>
                  <span>{formatINR(printingSlip.record.baseSalaryEarned)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-600">
                    POS Sales Commission ({printingSlip.employee.commissionPercent}% on{' '}
                    {formatINR(printingSlip.record.totalSales)})
                  </span>
                  <span>+{formatINR(printingSlip.record.commissionEarned)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-600">Festival / Target Incentive Bonus</span>
                  <span>+{formatINR(printingSlip.record.bonus)}</span>
                </div>
                <div className="flex justify-between text-red-600">
                  <span className="font-sans">Less: Salary Advance Deduction</span>
                  <span>-{formatINR(printingSlip.record.advanceDeducted)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold text-slate-900">
                  <span className="font-sans">Net Salary Disbursed</span>
                  <span>{formatINR(printingSlip.record.netPayable)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
