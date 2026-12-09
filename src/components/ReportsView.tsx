import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, Printer, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import { MONTHLY_TREND_BASE } from '../data/seedData';
import { exportToCsv, formatCurrency, REFERENCE_TODAY } from '../utils/helpers';

export function ReportsView() {
  const { state, addToast } = useShelter();
  const [range, setRange] = useState<'3m' | '6m'>('6m');
  const [showSummary, setShowSummary] = useState(false);

  const trendSeries = useMemo(() => {
    const decRescues = state.rescues.filter((r) => r.reportedDate.startsWith('2026-12')).length + 11;
    const decAdoptions = state.adoptions.filter((a) => a.status === 'Completed').length + 12;
    const decDonations = state.donations
      .filter((d) => d.date.startsWith('2026-12'))
      .reduce((s, d) => s + d.amount, 0);
    const decExpenses = state.expenses
      .filter((e) => e.date.startsWith('2026-12'))
      .reduce((s, e) => s + e.amount, 0);

    const full = [
      ...MONTHLY_TREND_BASE.map((m) => ({
        month: m.month,
        Rescues: m.rescues,
        Adoptions: m.adoptions,
        SuccessRate: Math.round((m.adoptions / m.rescues) * 100),
        Donations: m.donations,
        Expenses: m.expenses,
      })),
      {
        month: 'Dec',
        Rescues: decRescues,
        Adoptions: decAdoptions,
        SuccessRate: Math.round((decAdoptions / Math.max(1, decRescues)) * 100),
        Donations: decDonations,
        Expenses: decExpenses,
      },
    ];
    return range === '3m' ? full.slice(-3) : full;
  }, [state, range]);

  const occupancyByZone = useMemo(() => {
    const map: Record<string, number> = {};
    state.animals
      .filter((a) => a.status !== 'Adopted' && a.status !== 'Fostered')
      .forEach((a) => {
        map[a.shelterZone] = (map[a.shelterZone] || 0) + 1;
      });
    return Object.entries(map).map(([zone, count]) => ({ zone, count }));
  }, [state.animals]);

  const medicalByType = useMemo(() => {
    const map: Record<string, number> = {};
    state.medicalRecords.forEach((m) => {
      map[m.type] = (map[m.type] || 0) + 1;
    });
    return Object.entries(map).map(([type, count]) => ({ type, count }));
  }, [state.medicalRecords]);

  const totalDonations = state.donations.reduce((s, d) => s + d.amount, 0);
  const totalExpenses = state.expenses.reduce((s, e) => s + e.amount, 0);
  const completedAdoptions = state.adoptions.filter((a) => a.status === 'Completed').length;
  const adoptionApprovalRate = Math.round(
    (state.adoptions.filter((a) => a.status === 'Approved' || a.status === 'Completed').length /
      Math.max(1, state.adoptions.length)) *
      100
  );

  const exportAnimals = () => {
    exportToCsv(
      'pawtrack-animals.csv',
      state.animals.map((a) => ({
        ID: a.id,
        Name: a.name,
        Species: a.species,
        Breed: a.breed,
        Age: a.age,
        Gender: a.gender,
        Status: a.status,
        Health: a.healthCondition,
        Vaccination: a.vaccinationStatus,
        Sterilized: a.sterilized ? 'Yes' : 'No',
        Kennel: a.kennelNumber,
        Zone: a.shelterZone,
        RescueDate: a.rescueDate,
        RescueLocation: a.rescueLocation,
      }))
    );
    addToast('success', 'Exported animals registry CSV.');
  };

  const exportAdoptions = () => {
    exportToCsv(
      'pawtrack-adoptions.csv',
      state.adoptions.map((a) => ({
        ApplicationID: a.id,
        AnimalID: a.animalId,
        AnimalName: a.animalName,
        Applicant: a.applicantName,
        Email: a.applicantEmail,
        Phone: a.applicantPhone,
        HomeType: a.homeType,
        Status: a.status,
        SubmittedDate: a.submittedDate,
        VisitDate: a.visitDate || '',
        AdoptedDate: a.adoptedDate || '',
      }))
    );
    addToast('success', 'Exported adoption applications CSV.');
  };

  const exportInventory = () => {
    exportToCsv(
      'pawtrack-inventory.csv',
      state.inventory.map((i) => ({
        ID: i.id,
        Item: i.name,
        Category: i.category,
        Quantity: i.quantity,
        Unit: i.unit,
        ReorderLevel: i.reorderLevel,
        ExpiryDate: i.expiryDate || '',
        Supplier: i.supplier,
        Location: i.location,
      }))
    );
    addToast('success', 'Exported inventory CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Reports & Analytics
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Monitor rescue efficiency, adoption success rates, shelter occupancy, and export operational CSV/PDF reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center p-1 bg-neutral-200/70 dark:bg-neutral-800 rounded-lg">
            <button
              type="button"
              onClick={() => setRange('3m')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                range === '3m'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Last 3 Months
            </button>
            <button
              type="button"
              onClick={() => setRange('6m')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                range === '6m'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Last 6 Months
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowSummary((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            {showSummary ? 'Hide Monthly Summary' : 'Monthly Summary (PDF)'}
          </button>
        </div>
      </div>

      {/* One-Click CSV Exports Bar */}
      <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2 text-sm font-medium">
          <FileSpreadsheet className="h-4 w-4 text-[#1B5E3F] dark:text-emerald-400" />
          <span>Export Live Operational Data (CSV)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportAnimals}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:border-[#1B5E3F]"
          >
            <Download className="h-3.5 w-3.5" /> Animals CSV
          </button>
          <button
            type="button"
            onClick={exportAdoptions}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:border-[#1B5E3F]"
          >
            <Download className="h-3.5 w-3.5" /> Adoptions CSV
          </button>
          <button
            type="button"
            onClick={exportInventory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:border-[#1B5E3F]"
          >
            <Download className="h-3.5 w-3.5" /> Inventory CSV
          </button>
        </div>
      </section>

      {/* Printable One-Click Monthly Executive Summary */}
      {showSummary && (
        <section className="bg-white dark:bg-[#141D1A] border-2 border-[#1B5E3F] rounded-xl p-6 space-y-5 print-container">
          <div className="flex items-start justify-between border-b border-neutral-200 dark:border-neutral-800 pb-4">
            <div>
              <p className="text-xs font-mono text-[#1B5E3F] dark:text-emerald-400">
                PawTrack · AnimalCare Executive Summary
              </p>
              <h2 className="font-display text-xl font-bold mt-0.5">
                Monthly Shelter Impact & Operations Report — December 2026
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">Generated {REFERENCE_TODAY}</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B5E3F] text-white text-xs font-medium no-print"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
          </div>

          <div className="grid sm:grid-cols-4 gap-4 text-sm">
            <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <p className="text-xs text-neutral-500">Total Animals Tracked</p>
              <p className="font-mono text-xl font-bold tabular-nums mt-1">{state.animals.length}</p>
            </div>
            <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <p className="text-xs text-neutral-500">Approval Rate</p>
              <p className="font-mono text-xl font-bold tabular-nums mt-1 text-[#1B5E3F] dark:text-emerald-400">
                {adoptionApprovalRate}%
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <p className="text-xs text-neutral-500">Donations Logged</p>
              <p className="font-mono text-xl font-bold tabular-nums mt-1">
                {formatCurrency(totalDonations)}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <p className="text-xs text-neutral-500">Total Volunteer Hours</p>
              <p className="font-mono text-xl font-bold tabular-nums mt-1">
                {state.volunteers.reduce((s, v) => s + v.totalHours, 0)}h
              </p>
            </div>
          </div>

          <div className="text-xs text-neutral-700 dark:text-neutral-300 space-y-1.5">
            <p className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E3F] shrink-0" />
              <strong>Clinical Care:</strong> {state.medicalRecords.length} veterinary records logged;{' '}
              {state.animals.filter((a) => a.sterilized).length} animals sterilized.
            </p>
            <p className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E3F] shrink-0" />
              <strong>Adoptions:</strong> {completedAdoptions} adoptions finalized in current cycle;{' '}
              {state.animals.filter((a) => a.status === 'Adoptable').length} animals currently ready for
              placement.
            </p>
            <p className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E3F] shrink-0" />
              <strong>Financial Balance:</strong> {formatCurrency(totalDonations)} total support vs.{' '}
              {formatCurrency(totalExpenses)} operating expenditure.
            </p>
          </div>
        </section>
      )}

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold">Rescue Volume & Adoption Trend</h2>
          <p className="text-xs text-neutral-500 mb-4">Monthly rescues compared to finalized adoptions</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendSeries} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.14)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#888" />
                <YAxis tick={{ fontSize: 12 }} stroke="#888" />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="Rescues" stroke="#1B5E3F" strokeWidth={2.4} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Adoptions" stroke="#D96B27" strokeWidth={2.4} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold">Adoption Success Rate (%)</h2>
          <p className="text-xs text-neutral-500 mb-4">Monthly ratio of adoptions to shelter intake</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendSeries} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.14)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#888" />
                <YAxis unit="%" tick={{ fontSize: 12 }} stroke="#888" />
                <Tooltip formatter={(val) => `${val}%`} contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="SuccessRate" name="Success Rate" fill="#2E8B63" radius={[6, 6, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold">Shelter Occupancy by Wing</h2>
          <p className="text-xs text-neutral-500 mb-4">Active on-site animals per care zone</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={occupancyByZone}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 24, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.14)" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} stroke="#888" />
                <YAxis type="category" dataKey="zone" tick={{ fontSize: 11 }} stroke="#888" width={115} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="count" name="Animals" fill="#1B5E3F" radius={[0, 6, 6, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold">Medical Procedures Breakdown</h2>
          <p className="text-xs text-neutral-500 mb-4">Clinical records by veterinary category</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={medicalByType} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.14)" />
                <XAxis dataKey="type" tick={{ fontSize: 11 }} stroke="#888" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#888" />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="count" name="Records" fill="#D96B27" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
