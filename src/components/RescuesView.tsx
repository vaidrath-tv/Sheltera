import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  Sparkles,
  ArrowRight,
  Phone,
  Users,
  X,
  Loader2,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import type { AnimalSpecies, RescueRequest, RescueStatus } from '../types/shelter';
import { callAiEndpoint, REFERENCE_TODAY } from '../utils/helpers';

const RESCUE_STATUSES: RescueStatus[] = [
  'Reported',
  'Verified',
  'Assigned',
  'Rescue in Progress',
  'Rescued',
  'Transferred to Shelter',
  'Closed',
];

const RESCUE_TEAMS = [
  'Unassigned',
  'Rescue Unit Alpha',
  'Rescue Unit Bravo',
  'Feline Response Van',
  'Small Animal Team',
  'Large Animal Trailer',
];

const SPECIES: AnimalSpecies[] = ['Dog', 'Cat', 'Rabbit', 'Bird', 'Cow', 'Horse', 'Other'];

export function RescuesView() {
  const {
    state,
    addRescue,
    updateRescueStatus,
    intakeRescueToAnimal,
    deleteRescue,
    setSelectedAnimalId,
    setActiveTab,
    addToast,
  } = useShelter();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(state.rescues[0]?.id || null);
  const [formOpen, setFormOpen] = useState(false);
  const [triageOutput, setTriageOutput] = useState<Record<string, string>>({});
  const [triageLoading, setTriageLoading] = useState(false);

  const [form, setForm] = useState({
    reporterName: '',
    reporterPhone: '',
    species: 'Dog' as AnimalSpecies,
    animalDescription: '',
    condition: '',
    urgency: 'High' as 'Emergency' | 'High' | 'Standard',
    location: '',
    district: 'Central District',
    mapX: 48,
    mapY: 46,
    assignedTeam: 'Unassigned',
    notes: '',
  });

  const filteredRescues = useMemo(() => {
    if (statusFilter === 'All') return state.rescues;
    return state.rescues.filter((r) => r.status === statusFilter);
  }, [state.rescues, statusFilter]);

  const selectedRescue = useMemo(
    () => state.rescues.find((r) => r.id === selectedId) || filteredRescues[0] || null,
    [state.rescues, selectedId, filteredRescues]
  );

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!formOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setForm((prev) => ({
      ...prev,
      mapX: Math.min(92, Math.max(8, x)),
      mapY: Math.min(88, Math.max(10, y)),
    }));
  };

  const handleCreateRescue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.reporterName.trim() || !form.location.trim() || !form.animalDescription.trim()) {
      addToast('error', 'Reporter name, location, and animal description are required.');
      return;
    }
    const created = addRescue({
      ...form,
      reportedDate: REFERENCE_TODAY,
      status: form.assignedTeam !== 'Unassigned' ? 'Assigned' : 'Reported',
    });
    setSelectedId(created.id);
    setFormOpen(false);
    setForm({
      reporterName: '',
      reporterPhone: '',
      species: 'Dog',
      animalDescription: '',
      condition: '',
      urgency: 'High',
      location: '',
      district: 'Central District',
      mapX: 48,
      mapY: 46,
      assignedTeam: 'Unassigned',
      notes: '',
    });
  };

  const handleAiTriage = async (rescue: RescueRequest) => {
    setTriageLoading(true);
    try {
      const data = await callAiEndpoint<{ triage: string }>('/api/ai/rescue-triage', { rescue });
      setTriageOutput((prev) => ({ ...prev, [rescue.id]: data.triage }));
      addToast('success', `AI triage brief generated for ${rescue.id}.`);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to run AI rescue triage.');
    } finally {
      setTriageLoading(false);
    }
  };

  const urgencyColor = (u: RescueRequest['urgency']) =>
    u === 'Emergency'
      ? 'text-red-600 dark:text-red-400'
      : u === 'High'
      ? 'text-[#D96B27] dark:text-orange-400'
      : 'text-[#1B5E3F] dark:text-emerald-400';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Rescue Operations & Dispatch Map
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Track field calls from initial report through shelter transfer, assign teams, and run Gemini triage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D96B27] hover:bg-[#C05B1D] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Log Rescue Call
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {['All', ...RESCUE_STATUSES].map((st) => {
          const count =
            st === 'All'
              ? state.rescues.length
              : state.rescues.filter((r) => r.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-[#1B5E3F] text-white'
                  : 'bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-[#1B5E3F]'
              }`}
            >
              {st} <span className="font-mono opacity-75 ml-1">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Sector Map + Selected Dispatch Card */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Sector Map */}
        <section className="lg:col-span-7 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-base font-bold">Live Rescue Sector Map</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Sample municipal dispatch map · Click any pin to inspect field details
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-neutral-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Emergency
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D96B27]" /> High
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1B5E3F]" /> Standard / Closed
              </span>
            </div>
          </div>

          <div
            onClick={handleMapClick}
            className="relative w-full h-[320px] rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-[#EAF0EC] dark:bg-[#121D19] select-none"
          >
            {/* Clean stylized SVG city map */}
            <svg
              viewBox="0 0 600 340"
              className="w-full h-full object-cover"
              aria-hidden="true"
            >
              {/* Parks & green spaces */}
              <rect x="20" y="18" width="140" height="80" rx="14" className="fill-emerald-700/12 dark:fill-emerald-400/10" />
              <rect x="400" y="30" width="160" height="90" rx="16" className="fill-emerald-700/12 dark:fill-emerald-400/10" />
              <rect x="45" y="190" width="110" height="95" rx="14" className="fill-emerald-700/12 dark:fill-emerald-400/10" />
              {/* River */}
              <path
                d="M0 118 Q150 92, 290 132 T600 108"
                fill="none"
                stroke="#7CB4C9"
                strokeOpacity="0.45"
                strokeWidth="22"
                strokeLinecap="round"
              />
              {/* Arterial roads */}
              <g stroke="currentColor" className="text-neutral-400/40 dark:text-neutral-600/50" strokeWidth="2.5">
                <line x1="0" y1="175" x2="600" y2="175" />
                <line x1="0" y1="265" x2="600" y2="255" />
                <line x1="185" y1="0" x2="185" y2="340" />
                <line x1="330" y1="0" x2="345" y2="340" />
                <line x1="470" y1="0" x2="465" y2="340" />
              </g>
              {/* District labels */}
              <g className="fill-neutral-500/75 dark:fill-neutral-400/60 text-[10px] font-medium">
                <text x="28" y="36">North Riverfront</text>
                <text x="415" y="48">East Meadow</text>
                <text x="250" y="168">Central District</text>
                <text x="58" y="210">West Garden</text>
                <text x="205" y="295">South Docklands</text>
                <text x="380" y="295">South Metro</text>
              </g>
              {/* Shelter HQ marker */}
              <g transform="translate(300, 175)">
                <circle r="11" fill="#1B5E3F" opacity="0.2" />
                <circle r="5" fill="#1B5E3F" />
                <text x="10" y="4" className="fill-[#1B5E3F] dark:fill-emerald-300 text-[10px] font-bold">
                  PawTrack HQ
                </text>
              </g>
            </svg>

            {/* Rescue Pins */}
            {filteredRescues.map((rescue) => {
              const active = selectedRescue?.id === rescue.id;
              const pinBg =
                rescue.status === 'Closed'
                  ? 'bg-neutral-500'
                  : rescue.urgency === 'Emergency'
                  ? 'bg-red-600'
                  : rescue.urgency === 'High'
                  ? 'bg-[#D96B27]'
                  : 'bg-[#1B5E3F]';

              return (
                <button
                  key={rescue.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(rescue.id);
                  }}
                  style={{ left: `${rescue.mapX}%`, top: `${rescue.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono font-semibold text-white shadow-md transition-transform ${pinBg} ${
                    active ? 'scale-110 ring-2 ring-white dark:ring-neutral-900 z-10' : 'hover:scale-105'
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  {rescue.id.split('-')[1]}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Rescue Inspector */}
        <section className="lg:col-span-5 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
          {!selectedRescue ? (
            <div className="flex-1 flex items-center justify-center text-sm text-neutral-500">
              Select a rescue call from the map or list to manage dispatch.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-neutral-500">
                    {selectedRescue.id} · {selectedRescue.reportedDate} ·{' '}
                    <span className={`font-semibold ${urgencyColor(selectedRescue.urgency)}`}>
                      {selectedRescue.urgency} Priority
                    </span>
                  </p>
                  <h2 className="font-display text-lg font-bold mt-0.5">
                    {selectedRescue.species} — {selectedRescue.district}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {selectedRescue.location}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRescue(selectedRescue.id)}
                  className="p-1.5 rounded-md text-neutral-400 hover:text-red-600"
                  title="Delete rescue record"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="text-sm space-y-1.5 bg-neutral-50 dark:bg-neutral-900/60 p-3.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800">
                <p className="font-medium text-neutral-900 dark:text-neutral-100">
                  {selectedRescue.animalDescription}
                </p>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Condition: {selectedRescue.condition}
                </p>
                <p className="text-xs text-neutral-500 flex items-center gap-1.5 pt-1">
                  <Phone className="h-3.5 w-3.5" />
                  Reporter: {selectedRescue.reporterName} ({selectedRescue.reporterPhone})
                </p>
              </div>

              {/* Status & Team Controls */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">
                    Rescue Status
                  </label>
                  <select
                    value={selectedRescue.status}
                    onChange={(e) =>
                      updateRescueStatus(selectedRescue.id, e.target.value as RescueStatus)
                    }
                    className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {RESCUE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">
                    Assigned Team
                  </label>
                  <select
                    value={selectedRescue.assignedTeam}
                    onChange={(e) =>
                      updateRescueStatus(selectedRescue.id, selectedRescue.status, e.target.value)
                    }
                    className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {RESCUE_TEAMS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {selectedRescue.linkedAnimalId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnimalId(selectedRescue.linkedAnimalId!);
                      setActiveTab('animals');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-[#1B5E3F] dark:text-emerald-300 text-xs font-medium border border-emerald-200 dark:border-emerald-900"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Admitted as {selectedRescue.linkedAnimalId}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => intakeRescueToAnimal(selectedRescue.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium"
                  >
                    Intake to Animal Registry
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  disabled={triageLoading}
                  onClick={() => handleAiTriage(selectedRescue)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:border-[#D96B27] disabled:opacity-60"
                >
                  {triageLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#D96B27]" />
                  )}
                  AI Triage Brief
                </button>
              </div>

              {triageOutput[selectedRescue.id] && (
                <div className="p-3.5 rounded-lg bg-[#1B5E3F]/5 dark:bg-emerald-950/30 border border-[#1B5E3F]/20 text-xs leading-relaxed whitespace-pre-wrap text-neutral-800 dark:text-neutral-200 max-h-48 overflow-y-auto">
                  {triageOutput[selectedRescue.id]}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Rescue Dispatch Table */}
      <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
              <th className="py-3 px-4 font-medium">ID</th>
              <th className="py-3 px-4 font-medium">Animal & Condition</th>
              <th className="py-3 px-4 font-medium">Location</th>
              <th className="py-3 px-4 font-medium">Urgency</th>
              <th className="py-3 px-4 font-medium">Team</th>
              <th className="py-3 px-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filteredRescues.map((r) => (
              <tr
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`cursor-pointer transition-colors ${
                  selectedRescue?.id === r.id
                    ? 'bg-[#1B5E3F]/5 dark:bg-emerald-950/20'
                    : 'hover:bg-neutral-50 dark:hover:bg-neutral-900/40'
                }`}
              >
                <td className="py-3 px-4 font-mono text-xs text-neutral-500">{r.id}</td>
                <td className="py-3 px-4">
                  <p className="font-medium text-neutral-900 dark:text-white">
                    {r.species} · {r.animalDescription}
                  </p>
                  <p className="text-xs text-neutral-500 truncate max-w-md">{r.condition}</p>
                </td>
                <td className="py-3 px-4 text-xs text-neutral-600 dark:text-neutral-400">
                  {r.location}
                  <span className="block text-neutral-400">{r.district}</span>
                </td>
                <td className={`py-3 px-4 text-xs font-semibold ${urgencyColor(r.urgency)}`}>
                  {r.urgency}
                </td>
                <td className="py-3 px-4 text-xs text-neutral-600 dark:text-neutral-300">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-neutral-400" />
                    {r.assignedTeam}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs font-medium">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Log Rescue Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Register Rescue Request</h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateRescue} className="p-6 overflow-y-auto space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Reporter Name *</label>
                  <input
                    type="text"
                    required
                    value={form.reporterName}
                    onChange={(e) => setForm({ ...form, reporterName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Reporter Phone</label>
                  <input
                    type="tel"
                    value={form.reporterPhone}
                    onChange={(e) => setForm({ ...form, reporterPhone: e.target.value })}
                    placeholder="+1 (555) 390-0000"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Species</label>
                  <select
                    value={form.species}
                    onChange={(e) => setForm({ ...form, species: e.target.value as AnimalSpecies })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {SPECIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Urgency</label>
                  <select
                    value={form.urgency}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        urgency: e.target.value as 'Emergency' | 'High' | 'Standard',
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Emergency">Emergency</option>
                    <option value="High">High</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Assign Team</label>
                  <select
                    value={form.assignedTeam}
                    onChange={(e) => setForm({ ...form, assignedTeam: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {RESCUE_TEAMS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Rescue Location *</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Street address or landmark"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">District</label>
                  <select
                    value={form.district}
                    onChange={(e) => {
                      const d = e.target.value;
                      const coords: Record<string, [number, number]> = {
                        'North Riverfront': [26, 24],
                        'East Meadow': [74, 30],
                        'Central District': [50, 48],
                        'West Garden': [20, 62],
                        'South Docklands': [38, 78],
                        'South Metro': [68, 76],
                      };
                      const [mx, my] = coords[d] || [50, 50];
                      setForm({ ...form, district: d, mapX: mx, mapY: my });
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="North Riverfront">North Riverfront</option>
                    <option value="East Meadow">East Meadow</option>
                    <option value="Central District">Central District</option>
                    <option value="West Garden">West Garden</option>
                    <option value="South Docklands">South Docklands</option>
                    <option value="South Metro">South Metro</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Animal Description *</label>
                <input
                  type="text"
                  required
                  value={form.animalDescription}
                  onChange={(e) => setForm({ ...form, animalDescription: e.target.value })}
                  placeholder="e.g., Young black dog sheltering near park bench"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Observed Condition</label>
                <textarea
                  rows={2}
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  placeholder="Visible injuries, mobility, temperament..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>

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
                  className="px-5 py-2 rounded-lg bg-[#D96B27] hover:bg-[#C05B1D] text-white text-sm font-medium"
                >
                  Dispatch Rescue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
