import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Plus, Download, X, Receipt, HeartHandshake } from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import { MONTHLY_TREND_BASE } from '../data/seedData';
import type { Expense } from '../types/shelter';
import { exportToCsv, formatCurrency, formatDateShort, REFERENCE_TODAY } from '../utils/helpers';

export function DonationsView() {
  const { state, addDonation, addExpense, addToast } = useShelter();
  const [donModalOpen, setDonModalOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [activeLedger, setActiveLedger] = useState<'donations' | 'expenses'>('donations');

  const [donForm, setDonForm] = useState({
    donorName: '',
    donorEmail: '',
    type: 'Monetary' as 'Monetary' | 'In-Kind',
    amount: '250',
    itemDescription: '',
    date: REFERENCE_TODAY,
    purpose: 'General Shelter Care & Food',
    paymentMethod: 'Simulated Card',
  });

  const [expForm, setExpForm] = useState({
    title: '',
    category: 'Veterinary' as Expense['category'],
    amount: '320',
    date: REFERENCE_TODAY,
    vendor: '',
    notes: '',
  });

  const totals = useMemo(() => {
    const monetary = state.donations
      .filter((d) => d.type === 'Monetary')
      .reduce((s, d) => s + d.amount, 0);
    const inKind = state.donations
      .filter((d) => d.type === 'In-Kind')
      .reduce((s, d) => s + d.amount, 0);
    const expenses = state.expenses.reduce((s, e) => s + e.amount, 0);
    return { monetary, inKind, expenses, net: monetary - expenses };
  }, [state.donations, state.expenses]);

  const financeChart = useMemo(() => {
    const decDonations = state.donations
      .filter((d) => d.date.startsWith('2026-12'))
      .reduce((s, d) => s + d.amount, 0);
    const decExpenses = state.expenses
      .filter((e) => e.date.startsWith('2026-12'))
      .reduce((s, e) => s + e.amount, 0);
    return [
      ...MONTHLY_TREND_BASE.map((m) => ({
        month: m.month,
        Donations: m.donations,
        Expenses: m.expenses,
      })),
      { month: 'Dec', Donations: decDonations, Expenses: decExpenses },
    ];
  }, [state.donations, state.expenses]);

  const handleLogDonation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!donForm.donorName.trim()) {
      addToast('error', 'Donor name is required.');
      return;
    }
    addDonation({
      donorName: donForm.donorName.trim(),
      donorEmail: donForm.donorEmail.trim() || 'supporter@example.com',
      type: donForm.type,
      amount: Math.max(1, Number(donForm.amount) || 0),
      itemDescription: donForm.type === 'In-Kind' ? donForm.itemDescription.trim() : undefined,
      date: donForm.date,
      purpose: donForm.purpose.trim() || 'General Shelter Fund',
      paymentMethod:
        donForm.type === 'In-Kind' ? 'In-Kind Drop-off' : donForm.paymentMethod,
    });
    setDonModalOpen(false);
    setDonForm({
      donorName: '',
      donorEmail: '',
      type: 'Monetary',
      amount: '250',
      itemDescription: '',
      date: REFERENCE_TODAY,
      purpose: 'General Shelter Care & Food',
      paymentMethod: 'Simulated Card',
    });
  };

  const handleLogExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.title.trim() || !expForm.vendor.trim()) {
      addToast('error', 'Expense title and vendor are required.');
      return;
    }
    addExpense({
      title: expForm.title.trim(),
      category: expForm.category,
      amount: Math.max(1, Number(expForm.amount) || 0),
      date: expForm.date,
      vendor: expForm.vendor.trim(),
      notes: expForm.notes.trim() || undefined,
    });
    setExpModalOpen(false);
    setExpForm({
      title: '',
      category: 'Veterinary',
      amount: '320',
      date: REFERENCE_TODAY,
      vendor: '',
      notes: '',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Donations & Shelter Finances
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Log monetary and in-kind contributions, monitor clinic & feed expenses, and export ledgers.
            Prototype mode uses simulated payment receipts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'pawtrack-donations.csv',
                state.donations.map((d) => ({
                  ID: d.id,
                  Receipt: d.receiptCode,
                  Date: d.date,
                  Donor: d.donorName,
                  Type: d.type,
                  AmountUSD: d.amount,
                  Purpose: d.purpose,
                  Items: d.itemDescription || '',
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-xs font-medium hover:border-[#1B5E3F]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setExpModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-xs font-medium hover:border-[#D96B27]"
          >
            <Receipt className="h-3.5 w-3.5" />
            Log Expense
          </button>
          <button
            type="button"
            onClick={() => setDonModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            Record Donation
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid sm:grid-cols-4 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
        <div className="p-4">
          <p className="text-xs text-neutral-500">Monetary Donations</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#1B5E3F] dark:text-emerald-400 mt-1">
            {formatCurrency(totals.monetary)}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">
            {state.donations.filter((d) => d.type === 'Monetary').length} receipts logged
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">In-Kind Supplies Value</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">
            {formatCurrency(totals.inKind)}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Food, blankets & shelter gear</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Operating Expenses</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#D96B27] mt-1">
            {formatCurrency(totals.expenses)}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">{state.expenses.length} recorded bills</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Net Operating Surplus</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">
            {formatCurrency(totals.net)}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Available care reserve</p>
        </div>
      </div>

      {/* Chart */}
      <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
        <h2 className="font-display text-base font-bold">Monthly Donations vs. Expenses</h2>
        <p className="text-xs text-neutral-500 mb-4">6-month financial overview (USD)</p>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={financeChart} margin={{ top: 4, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.14)" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#888" />
              <YAxis tick={{ fontSize: 12 }} stroke="#888" />
              <Tooltip
                formatter={(val) => formatCurrency(Number(val))}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid rgba(115,115,115,0.2)',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Donations" fill="#1B5E3F" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Expenses" fill="#D96B27" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Ledger Toggle & Table */}
      <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveLedger('donations')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                activeLedger === 'donations'
                  ? 'bg-white dark:bg-[#1C2824] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500'
              }`}
            >
              Donations ({state.donations.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveLedger('expenses')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                activeLedger === 'expenses'
                  ? 'bg-white dark:bg-[#1C2824] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500'
              }`}
            >
              Expenses ({state.expenses.length})
            </button>
          </div>
          <span className="text-xs text-neutral-500 inline-flex items-center gap-1.5">
            <HeartHandshake className="h-3.5 w-3.5 text-[#1B5E3F] dark:text-emerald-400" />
            Simulated prototype receipts
          </span>
        </div>

        <div className="overflow-x-auto">
          {activeLedger === 'donations' ? (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
                  <th className="py-3 px-4 font-medium">Receipt</th>
                  <th className="py-3 px-4 font-medium">Donor</th>
                  <th className="py-3 px-4 font-medium">Purpose / Items</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Amount / Est. Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {state.donations.map((d) => (
                  <tr key={d.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/30">
                    <td className="py-3 px-4 font-mono text-xs text-neutral-500">{d.receiptCode}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-neutral-900 dark:text-white">{d.donorName}</p>
                      <p className="text-xs text-neutral-500">{d.donorEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="text-neutral-800 dark:text-neutral-200">{d.purpose}</p>
                      {d.itemDescription && (
                        <p className="text-neutral-500 mt-0.5">{d.itemDescription}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600 dark:text-neutral-400">
                      {d.type} · {d.paymentMethod}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-neutral-500">
                      {formatDateShort(d.date)}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm font-semibold text-right tabular-nums text-[#1B5E3F] dark:text-emerald-400">
                      {formatCurrency(d.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
                  <th className="py-3 px-4 font-medium">ID</th>
                  <th className="py-3 px-4 font-medium">Expense</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Vendor</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {state.expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/30">
                    <td className="py-3 px-4 font-mono text-xs text-neutral-500">{e.id}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-neutral-900 dark:text-white">{e.title}</p>
                      {e.notes && <p className="text-xs text-neutral-500">{e.notes}</p>}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600 dark:text-neutral-400">
                      {e.category}
                    </td>
                    <td className="py-3 px-4 text-xs">{e.vendor}</td>
                    <td className="py-3 px-4 font-mono text-xs text-neutral-500">
                      {formatDateShort(e.date)}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm font-semibold text-right tabular-nums text-[#D96B27]">
                      -{formatCurrency(e.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Log Donation Modal */}
      {donModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDonModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Record Donation (Simulated)</h2>
              <button
                type="button"
                onClick={() => setDonModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleLogDonation} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Donor Name *</label>
                  <input
                    type="text"
                    required
                    value={donForm.donorName}
                    onChange={(e) => setDonForm({ ...donForm, donorName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Donor Email</label>
                  <input
                    type="email"
                    value={donForm.donorEmail}
                    onChange={(e) => setDonForm({ ...donForm, donorEmail: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Donation Type</label>
                  <select
                    value={donForm.type}
                    onChange={(e) =>
                      setDonForm({ ...donForm, type: e.target.value as 'Monetary' | 'In-Kind' })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Monetary">Monetary</option>
                    <option value="In-Kind">In-Kind Items</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    {donForm.type === 'Monetary' ? 'Amount (USD)' : 'Estimated Value (USD)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={donForm.amount}
                    onChange={(e) => setDonForm({ ...donForm, amount: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={donForm.date}
                    onChange={(e) => setDonForm({ ...donForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              {donForm.type === 'In-Kind' ? (
                <div>
                  <label className="block text-xs font-medium mb-1">Donated Items Description</label>
                  <input
                    type="text"
                    value={donForm.itemDescription}
                    onChange={(e) => setDonForm({ ...donForm, itemDescription: e.target.value })}
                    placeholder="e.g., 10 bags dry dog food, 8 fleece blankets"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium mb-1">Simulated Payment Method</label>
                  <select
                    value={donForm.paymentMethod}
                    onChange={(e) => setDonForm({ ...donForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Simulated Card">Simulated Card</option>
                    <option value="Simulated Bank Transfer">Simulated Bank Transfer</option>
                    <option value="Simulated Check">Simulated Check</option>
                    <option value="Cash at Shelter Desk">Cash at Shelter Desk</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium mb-1">Campaign / Purpose</label>
                <input
                  type="text"
                  value={donForm.purpose}
                  onChange={(e) => setDonForm({ ...donForm, purpose: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setDonModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1B5E3F] text-white text-sm font-medium"
                >
                  Log Donation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Expense Modal */}
      {expModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setExpModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Record Shelter Expense</h2>
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleLogExpense} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={expForm.title}
                  onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    value={expForm.category}
                    onChange={(e) =>
                      setExpForm({ ...expForm, category: e.target.value as Expense['category'] })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Veterinary">Veterinary</option>
                    <option value="Food & Nutrition">Food & Nutrition</option>
                    <option value="Facility & Utilities">Facility & Utilities</option>
                    <option value="Rescue Ops">Rescue Ops</option>
                    <option value="Supplies">Supplies</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Amount (USD)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={expForm.amount}
                    onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={expForm.date}
                    onChange={(e) => setExpForm({ ...expForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Vendor *</label>
                <input
                  type="text"
                  required
                  value={expForm.vendor}
                  onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Notes</label>
                <input
                  type="text"
                  value={expForm.notes}
                  onChange={(e) => setExpForm({ ...expForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setExpModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#D96B27] text-white text-sm font-medium"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
