import React, { useMemo, useState } from 'react';
import {
  Plus,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Stethoscope,
  Loader2,
  X,
  Trash2,
  Clock,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import type { MedicalRecordType } from '../types/shelter';
import {
  callAiEndpoint,
  canEditMedical,
  formatDateShort,
  getDaysUntil,
  isOverdueDate,
  isUpcomingSoon,
  REFERENCE_TODAY,
} from '../utils/helpers';

const RECORD_TYPES: MedicalRecordType[] = [
  'Vaccination',
  'Examination',
  'Treatment',
  'Medication',
  'Surgery',
  'Deworming',
  'Appointment',
];

export function MedicalView() {
  const {
    state,
    currentUser,
    addMedicalRecord,
    toggleMedicalComplete,
    deleteMedicalRecord,
    addToast,
  } = useShelter();

  const canEdit = canEditMedical(currentUser.role);

  const [tab, setTab] = useState<'all' | 'vaccines' | 'treatments' | 'appointments'>('all');
  const [animalFilter, setAnimalFilter] = useState<string>('All');
  const [formOpen, setFormOpen] = useState(false);

  // AI Clinical Helper state
  const [aiAnimalId, setAiAnimalId] = useState(state.animals[0]?.id || '');
  const [symptoms, setSymptoms] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // New medical record form
  const [form, setForm] = useState({
    animalId: state.animals[0]?.id || '',
    type: 'Vaccination' as MedicalRecordType,
    title: '',
    date: REFERENCE_TODAY,
    nextDueDate: '',
    medication: '',
    diagnosisOrNotes: '',
    priority: 'Routine' as 'Routine' | 'Follow-up' | 'Emergency',
    completed: true,
  });

  const overdueVaccines = useMemo(
    () =>
      state.medicalRecords.filter(
        (m) => m.type === 'Vaccination' && !m.completed && isOverdueDate(m.nextDueDate)
      ),
    [state.medicalRecords]
  );

  const upcomingVaccines = useMemo(
    () =>
      state.medicalRecords.filter(
        (m) => m.type === 'Vaccination' && !m.completed && isUpcomingSoon(m.nextDueDate, 14)
      ),
    [state.medicalRecords]
  );

  const filteredRecords = useMemo(() => {
    return state.medicalRecords.filter((rec) => {
      if (animalFilter !== 'All' && rec.animalId !== animalFilter) return false;
      if (tab === 'vaccines') return rec.type === 'Vaccination';
      if (tab === 'treatments')
        return ['Treatment', 'Medication', 'Surgery', 'Deworming'].includes(rec.type);
      if (tab === 'appointments') return rec.type === 'Appointment' || rec.type === 'Examination';
      return true;
    });
  }, [state.medicalRecords, tab, animalFilter]);

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const animal = state.animals.find((a) => a.id === form.animalId);
    if (!animal || !form.title.trim()) {
      addToast('error', 'Please select an animal and enter a clinical title.');
      return;
    }
    addMedicalRecord({
      animalId: animal.id,
      animalName: animal.name,
      date: form.date,
      type: form.type,
      title: form.title.trim(),
      vetName: currentUser.role === 'Veterinarian' ? currentUser.name : 'Dr. Marcus Vance',
      diagnosisOrNotes: form.diagnosisOrNotes.trim() || 'Routine clinical entry.',
      medication: form.medication.trim() || undefined,
      nextDueDate: form.nextDueDate || undefined,
      completed: form.completed,
      priority: form.priority,
    });
    setFormOpen(false);
    setForm((prev) => ({
      ...prev,
      title: '',
      nextDueDate: '',
      medication: '',
      diagnosisOrNotes: '',
    }));
  };

  const runClinicalAi = async (mode: 'summarize-history' | 'risk-note') => {
    const animal = state.animals.find((a) => a.id === aiAnimalId);
    if (!animal) return;
    if (mode === 'risk-note' && !symptoms.trim()) {
      addToast('warning', 'Enter clinical symptoms first to generate a health-risk note.');
      return;
    }
    setAiLoading(true);
    setAiResult('');
    try {
      const records = state.medicalRecords.filter((m) => m.animalId === animal.id);
      const data = await callAiEndpoint<{ analysis: string }>('/api/ai/medical-risk', {
        mode,
        animal,
        records,
        symptoms: symptoms.trim(),
      });
      setAiResult(data.analysis);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Clinical AI request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Veterinary & Medical Records
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Track vaccinations, treatments, surgeries, deworming, sterilization status, and vet appointments.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Medical Record
          </button>
        )}
      </div>

      {/* Auto-flagged Clinical KPI Strip */}
      <div className="grid sm:grid-cols-4 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
        <div className="p-4">
          <p className="text-xs text-neutral-500">Overdue Vaccinations</p>
          <p className="font-display text-2xl font-bold tabular-nums text-red-600 dark:text-red-400 mt-1">
            {overdueVaccines.length}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Auto-flagged past due date</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Due Within 14 Days</p>
          <p className="font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {upcomingVaccines.length}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Upcoming scheduled boosters</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Under Active Treatment</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">
            {state.animals.filter((a) => a.status === 'Under Treatment').length}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Clinic recovery patients</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Sterilized Animals</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#1B5E3F] dark:text-emerald-400 mt-1">
            {state.animals.filter((a) => a.sterilized).length}/{state.animals.length}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Spay / neuter coverage</p>
        </div>
      </div>

      {/* Main Split: Medical Ledger + AI Clinical Assistant */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Clinical Records Table */}
        <section className="lg:col-span-8 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg">
              {(
                [
                  ['all', 'All Records'],
                  ['vaccines', 'Vaccinations'],
                  ['treatments', 'Treatments & Surgery'],
                  ['appointments', 'Exams & Visits'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    tab === key
                      ? 'bg-white dark:bg-[#1C2824] text-neutral-900 dark:text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <select
              value={animalFilter}
              onChange={(e) => setAnimalFilter(e.target.value)}
              aria-label="Filter by animal"
              className="px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
            >
              <option value="All">All Animals</option>
              {state.animals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.id})
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filteredRecords.length === 0 ? (
              <div className="p-10 text-center text-sm text-neutral-500">
                No medical records match the current filter.
              </div>
            ) : (
              filteredRecords.map((rec) => {
                const days = getDaysUntil(rec.nextDueDate);
                const overdue = !rec.completed && days !== null && days < 0;
                const dueSoon = !rec.completed && days !== null && days >= 0 && days <= 14;

                return (
                  <div
                    key={rec.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-neutral-50/70 dark:hover:bg-neutral-900/30 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => toggleMedicalComplete(rec.id)}
                          className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            rec.completed
                              ? 'bg-[#1B5E3F] border-[#1B5E3F] text-white'
                              : 'border-neutral-300 dark:border-neutral-600 hover:border-[#1B5E3F]'
                          }`}
                          aria-label={rec.completed ? 'Mark incomplete' : 'Mark completed'}
                        >
                          {rec.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      <div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          <span className="font-mono font-medium text-neutral-700 dark:text-neutral-300">
                            {rec.animalId}
                          </span>{' '}
                          · {rec.animalName} · {rec.type} · {rec.vetName}
                        </p>
                        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mt-0.5">
                          {rec.title}
                        </h3>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                          {rec.diagnosisOrNotes}
                        </p>
                        {rec.medication && (
                          <p className="text-xs font-mono text-[#1B5E3F] dark:text-emerald-400 mt-1">
                            Rx: {rec.medication}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                      <span className="font-mono text-xs text-neutral-500">
                        {formatDateShort(rec.date)}
                      </span>
                      {rec.nextDueDate && (
                        <span
                          className={`text-xs font-medium inline-flex items-center gap-1 ${
                            overdue
                              ? 'text-red-600 dark:text-red-400'
                              : dueSoon
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-neutral-500'
                          }`}
                        >
                          {overdue ? (
                            <>
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Overdue ({rec.nextDueDate})
                            </>
                          ) : dueSoon ? (
                            <>
                              <Clock className="h-3.5 w-3.5" />
                              Due {rec.nextDueDate}
                            </>
                          ) : (
                            <>Next: {rec.nextDueDate}</>
                          )}
                        </span>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => deleteMedicalRecord(rec.id)}
                          className="text-neutral-400 hover:text-red-600 p-1"
                          aria-label="Delete medical record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Gemini Clinical Decision Support */}
        <section className="lg:col-span-4 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-[#1B5E3F] dark:text-emerald-400" />
            <h2 className="font-display text-base font-bold">Veterinary AI Notes</h2>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Powered by Gemini API. Summarize an animal&apos;s medical history or generate a structured health-risk triage note from intake symptoms.
          </p>

          <div>
            <label className="block text-xs font-medium mb-1">Select Patient</label>
            <select
              value={aiAnimalId}
              onChange={(e) => setAiAnimalId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
            >
              {state.animals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.id}) — {a.species}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={aiLoading}
            onClick={() => runClinicalAi('summarize-history')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:border-[#1B5E3F] transition-colors disabled:opacity-60"
          >
            {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[#D96B27]" />}
            Summarize Medical History
          </button>

          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 space-y-2.5">
            <label className="block text-xs font-medium">
              Observed Symptoms (for Health-Risk Note)
            </label>
            <textarea
              rows={3}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="e.g., Mild lethargy, nasal discharge, reduced appetite for 24 hours, temp 39.4°C..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => runClinicalAi('risk-note')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium transition-colors disabled:opacity-60"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate Health-Risk Note
            </button>
          </div>

          {aiResult && (
            <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto">
              {aiResult}
            </div>
          )}
        </section>
      </div>

      {/* Add Medical Record Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Log Clinical Record</h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddRecord} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Animal *</label>
                  <select
                    value={form.animalId}
                    onChange={(e) => setForm({ ...form, animalId: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {state.animals.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Record Type</label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as MedicalRecordType })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {RECORD_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Title / Procedure *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., DHPP Booster, Spay Surgery, Deworming Dose"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Next Due Date</label>
                  <input
                    type="date"
                    value={form.nextDueDate}
                    onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority: e.target.value as 'Routine' | 'Follow-up' | 'Emergency',
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Routine">Routine</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Medication / Dosage (Optional)</label>
                <input
                  type="text"
                  value={form.medication}
                  onChange={(e) => setForm({ ...form, medication: e.target.value })}
                  placeholder="e.g., Amoxicillin 125mg BID x 7 days"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Veterinary Notes</label>
                <textarea
                  rows={3}
                  value={form.diagnosisOrNotes}
                  onChange={(e) => setForm({ ...form, diagnosisOrNotes: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.completed}
                  onChange={(e) => setForm({ ...form, completed: e.target.checked })}
                  className="rounded border-neutral-300 text-[#1B5E3F]"
                />
                Procedure / Dose already administered
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-sm font-medium"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
