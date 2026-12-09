import React, { useMemo, useState } from 'react';
import {
  Search,
  Heart,
  Sparkles,
  FileCheck2,
  Printer,
  Calendar,
  X,
  Loader2,
  CheckCircle2,
  PawPrint,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import type { AdoptionApplication, AdoptionStatus, Animal } from '../types/shelter';
import { AnimalPortrait } from './AnimalPortrait';
import {
  callAiEndpoint,
  canManageAdoptions,
  formatDateShort,
  REFERENCE_TODAY,
} from '../utils/helpers';

const ADOPTION_STATUSES: AdoptionStatus[] = [
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
  'Completed',
];

export function AdoptionsView() {
  const { state, currentUser, submitAdoption, updateAdoptionStatus, addToast } = useShelter();
  const isManager = canManageAdoptions(currentUser.role);

  const [activeSubTab, setActiveSubTab] = useState<'gallery' | 'applications'>(
    isManager ? 'gallery' : 'gallery'
  );
  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Application form modal
  const [applyingAnimal, setApplyingAnimal] = useState<Animal | null>(null);
  const [appForm, setAppForm] = useState({
    applicantName: currentUser.role === 'Adopter' ? currentUser.name : '',
    applicantEmail: currentUser.role === 'Adopter' ? currentUser.email : '',
    applicantPhone: currentUser.role === 'Adopter' ? currentUser.phone : '',
    address: '',
    homeType: 'House with Yard' as AdoptionApplication['homeType'],
    petExperience: '',
    reason: '',
  });

  // Certificate modal
  const [certificateApp, setCertificateApp] = useState<AdoptionApplication | null>(null);

  // Visit scheduling & review state
  const [visitEdits, setVisitEdits] = useState<Record<string, string>>({});
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});

  // AI Adopter Matchmaker
  const [matchOpen, setMatchOpen] = useState(false);
  const [matchPrefs, setMatchPrefs] = useState('');
  const [matchResult, setMatchResult] = useState('');
  const [matchLoading, setMatchLoading] = useState(false);

  const adoptableAnimals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.animals.filter((a) => {
      if (a.status !== 'Adoptable') return false;
      if (speciesFilter !== 'All' && a.species !== speciesFilter) return false;
      if (q) {
        return `${a.name} ${a.breed} ${a.species} ${a.temperament}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [state.animals, search, speciesFilter]);

  const visibleApplications = useMemo(() => {
    let list = state.adoptions;
    if (!isManager) {
      list = list.filter(
        (a) =>
          a.applicantEmail.toLowerCase() === currentUser.email.toLowerCase() ||
          a.applicantName.toLowerCase() === currentUser.name.toLowerCase()
      );
    }
    if (statusFilter !== 'All') {
      list = list.filter((a) => a.status === statusFilter);
    }
    return list;
  }, [state.adoptions, isManager, currentUser, statusFilter]);

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingAnimal) return;
    if (
      !appForm.applicantName.trim() ||
      !appForm.applicantEmail.trim() ||
      !appForm.applicantPhone.trim() ||
      !appForm.address.trim() ||
      !appForm.reason.trim()
    ) {
      addToast('error', 'Please complete all required application fields.');
      return;
    }
    submitAdoption({
      animalId: applyingAnimal.id,
      animalName: applyingAnimal.name,
      ...appForm,
    });
    setApplyingAnimal(null);
    setActiveSubTab('applications');
  };

  const handleAiMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchPrefs.trim()) {
      addToast('warning', 'Describe your home and lifestyle first.');
      return;
    }
    setMatchLoading(true);
    setMatchResult('');
    try {
      const data = await callAiEndpoint<{ recommendations: string }>('/api/ai/adoption-match', {
        preferences: matchPrefs.trim(),
        adoptableAnimals: state.animals
          .filter((a) => a.status === 'Adoptable')
          .map((a) => ({
            id: a.id,
            name: a.name,
            species: a.species,
            breed: a.breed,
            age: a.age,
            temperament: a.temperament,
            specialMedicalRequirements: a.specialMedicalRequirements,
            bio: a.adoptionBio,
          })),
      });
      setMatchResult(data.recommendations);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Adoption matchmaker failed.');
    } finally {
      setMatchLoading(false);
    }
  };

  const certificateAnimal = certificateApp
    ? state.animals.find((a) => a.id === certificateApp.animalId)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {isManager ? 'Adoption Portal & Applications' : 'Adopt a Companion'}
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {adoptableAnimals.length} animals currently ready for adoption · Submit applications,
            schedule shelter visits, and generate official adoption certificates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMatchOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-xs font-medium hover:border-[#D96B27] whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D96B27]" />
            AI Adoption Matcher
          </button>
          <div className="flex items-center p-1 bg-neutral-200/70 dark:bg-neutral-800 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveSubTab('gallery')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeSubTab === 'gallery'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Public Gallery ({state.animals.filter((a) => a.status === 'Adoptable').length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('applications')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeSubTab === 'applications'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {isManager ? 'Applications' : 'My Applications'} ({visibleApplications.length})
            </button>
          </div>
        </div>
      </div>

      {/* Optional AI Adoption Matchmaker Drawer */}
      {matchOpen && (
        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D96B27]" />
                AnimalCare AI Adopter Matchmaker
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Tell us about your home, schedule, and preferences to receive tailored recommendations from our live adoptable roster.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMatchOpen(false)}
              className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form onSubmit={handleAiMatch} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={matchPrefs}
              onChange={(e) => setMatchPrefs(e.target.value)}
              placeholder="e.g., Quiet apartment, work from home, first-time pet parent looking for a calm affectionate cat or small dog..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
            />
            <button
              type="submit"
              disabled={matchLoading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-sm font-medium disabled:opacity-60 whitespace-nowrap"
            >
              {matchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Find Matches
            </button>
          </form>
          {matchResult && (
            <div className="p-4 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-sm leading-relaxed whitespace-pre-wrap">
              {matchResult}
            </div>
          )}
        </section>
      )}

      {/* TAB 1: PUBLIC ADOPTION GALLERY */}
      {activeSubTab === 'gallery' && (
        <>
          <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search adoptable animals by name, breed, or temperament..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {['All', 'Dog', 'Cat', 'Rabbit', 'Bird', 'Horse'].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeciesFilter(sp)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    speciesFilter === sp
                      ? 'bg-[#1B5E3F] text-white'
                      : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          {adoptableAnimals.length === 0 ? (
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-12 text-center">
              <p className="font-display text-base font-semibold">No adoptable animals match that filter</p>
              <p className="text-sm text-neutral-500 mt-1">Try switching species or clearing your search query.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {adoptableAnimals.map((animal) => (
                <article
                  key={animal.id}
                  className="group bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <AnimalPortrait
                    name={animal.name}
                    species={animal.species}
                    photoUrl={animal.photoUrl}
                    illustrationKey={animal.illustrationKey}
                  />
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white">
                        {animal.name}
                      </h2>
                      <span className="font-mono text-xs text-neutral-400">{animal.id}</span>
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {animal.breed} · {animal.age} · {animal.gender} ·{' '}
                      {animal.sterilized ? 'Sterilized' : 'Intact'}
                    </p>
                    <p className="mt-3 text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed line-clamp-3">
                      {animal.adoptionBio}
                    </p>
                    <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                      Temperament: {animal.temperament}
                    </p>
                    <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-neutral-100 dark:border-neutral-800">
                      <span className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400">
                        {animal.vaccinationStatus === 'Up to Date'
                          ? 'Vaccinated & Ready'
                          : `Vaccine: ${animal.vaccinationStatus}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setApplyingAnimal(animal)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D96B27] hover:bg-[#C05B1D] text-white text-xs font-medium transition-colors whitespace-nowrap"
                      >
                        <Heart className="h-3.5 w-3.5" />
                        Apply to Adopt
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: ADOPTION APPLICATIONS & WORKFLOW */}
      {activeSubTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['All', ...ADOPTION_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#1B5E3F] text-white'
                    : 'bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {visibleApplications.length === 0 ? (
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center">
              <p className="font-display text-base font-semibold">No adoption applications yet</p>
              <p className="text-sm text-neutral-500 mt-1">
                Browse the Public Gallery to submit an application for an adoptable animal.
              </p>
              <button
                type="button"
                onClick={() => setActiveSubTab('gallery')}
                className="mt-4 px-4 py-2 rounded-lg bg-[#1B5E3F] text-white text-xs font-medium"
              >
                Browse Adoptable Animals
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleApplications.map((app) => {
                const visitValue = visitEdits[app.id] ?? app.visitDate ?? '';
                const noteValue = noteEdits[app.id] ?? app.reviewerNotes ?? '';

                return (
                  <article
                    key={app.id}
                    className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-neutral-500">
                          {app.id} · Submitted {formatDateShort(app.submittedDate)} · Animal:{' '}
                          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                            {app.animalName} ({app.animalId})
                          </span>
                        </p>
                        <h3 className="font-display text-lg font-bold mt-0.5">
                          {app.applicantName}
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          {app.applicantEmail} · {app.applicantPhone} · {app.homeType} · {app.address}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-semibold ${
                            app.status === 'Completed' || app.status === 'Approved'
                              ? 'text-[#1B5E3F] dark:text-emerald-400'
                              : app.status === 'Rejected'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-[#D96B27]'
                          }`}
                        >
                          {app.status}
                        </span>
                        {(app.status === 'Approved' || app.status === 'Completed') && (
                          <button
                            type="button"
                            onClick={() => setCertificateApp(app)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:border-[#1B5E3F]"
                          >
                            <FileCheck2 className="h-3.5 w-3.5 text-[#1B5E3F] dark:text-emerald-400" />
                            Adoption Certificate
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 text-xs bg-neutral-50 dark:bg-neutral-900/50 p-3.5 rounded-lg border border-neutral-200/70 dark:border-neutral-800">
                      <div>
                        <p className="font-semibold text-neutral-600 dark:text-neutral-400">
                          Pet Care Experience
                        </p>
                        <p className="mt-1 text-neutral-800 dark:text-neutral-200">
                          {app.petExperience}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-neutral-600 dark:text-neutral-400">
                          Reason for Adopting
                        </p>
                        <p className="mt-1 text-neutral-800 dark:text-neutral-200">{app.reason}</p>
                      </div>
                    </div>

                    {isManager ? (
                      <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
                        <div className="flex flex-wrap items-end gap-3 flex-1">
                          <div>
                            <label className="block text-[11px] text-neutral-500 mb-1">
                              Shelter Visit Date
                            </label>
                            <input
                              type="date"
                              value={visitValue}
                              onChange={(e) =>
                                setVisitEdits((prev) => ({ ...prev, [app.id]: e.target.value }))
                              }
                              className="px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                            />
                          </div>
                          <div className="flex-1 min-w-[200px]">
                            <label className="block text-[11px] text-neutral-500 mb-1">
                              Reviewer Notes
                            </label>
                            <input
                              type="text"
                              value={noteValue}
                              onChange={(e) =>
                                setNoteEdits((prev) => ({ ...prev, [app.id]: e.target.value }))
                              }
                              placeholder="Home check notes, references..."
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateAdoptionStatus(app.id, 'Under Review', {
                                visitDate: visitValue,
                                reviewerNotes: noteValue,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800"
                          >
                            Schedule Visit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateAdoptionStatus(app.id, 'Approved', {
                                visitDate: visitValue,
                                reviewerNotes: noteValue,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#1B5E3F]/12 text-[#1B5E3F] dark:text-emerald-300 text-xs font-semibold hover:bg-[#1B5E3F]/20"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateAdoptionStatus(app.id, 'Rejected', {
                                visitDate: visitValue,
                                reviewerNotes: noteValue,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium"
                          >
                            Reject
                          </button>
                          {app.status !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateAdoptionStatus(app.id, 'Completed', {
                                  visitDate: visitValue,
                                  reviewerNotes: noteValue,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Mark Adopted
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      (app.visitDate || app.reviewerNotes) && (
                        <div className="text-xs text-neutral-600 dark:text-neutral-400 flex flex-wrap gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                          {app.visitDate && (
                            <span className="inline-flex items-center gap-1 font-medium text-[#1B5E3F] dark:text-emerald-400">
                              <Calendar className="h-3.5 w-3.5" />
                              Visit Scheduled: {formatDateShort(app.visitDate)}
                            </span>
                          )}
                          {app.reviewerNotes && <span>Shelter Note: {app.reviewerNotes}</span>}
                        </div>
                      )
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Apply to Adopt Modal */}
      {applyingAnimal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setApplyingAnimal(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-neutral-500">
                  Adoption Application · {applyingAnimal.id}
                </p>
                <h2 className="font-display text-lg font-bold">
                  Apply to Adopt {applyingAnimal.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApplyingAnimal(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitApplication} className="p-6 overflow-y-auto space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={appForm.applicantName}
                    onChange={(e) => setAppForm({ ...appForm, applicantName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={appForm.applicantPhone}
                    onChange={(e) => setAppForm({ ...appForm, applicantPhone: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={appForm.applicantEmail}
                    onChange={(e) => setAppForm({ ...appForm, applicantEmail: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Home Type</label>
                  <select
                    value={appForm.homeType}
                    onChange={(e) =>
                      setAppForm({
                        ...appForm,
                        homeType: e.target.value as AdoptionApplication['homeType'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="House with Yard">House with Yard</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Townhouse">Townhouse</option>
                    <option value="Farm / Rural">Farm / Rural</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Home Address *</label>
                <input
                  type="text"
                  required
                  value={appForm.address}
                  onChange={(e) => setAppForm({ ...appForm, address: e.target.value })}
                  placeholder="Street, city, apartment/unit"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Experience with Pets *</label>
                <textarea
                  rows={2}
                  required
                  value={appForm.petExperience}
                  onChange={(e) => setAppForm({ ...appForm, petExperience: e.target.value })}
                  placeholder="Previous pets, daily schedule, household members..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Why would you like to adopt {applyingAnimal.name}? *
                </label>
                <textarea
                  rows={2}
                  required
                  value={appForm.reason}
                  onChange={(e) => setAppForm({ ...appForm, reason: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setApplyingAnimal(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#D96B27] hover:bg-[#C05B1D] text-white text-sm font-medium"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Adoption Certificate & Agreement Modal */}
      {certificateApp && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setCertificateApp(null)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-[#141D1A] border-2 border-[#1B5E3F] rounded-xl shadow-2xl overflow-hidden print-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-8 space-y-6">
              <div className="flex items-start justify-between border-b border-neutral-200 dark:border-neutral-700 pb-5">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#1B5E3F] text-white flex items-center justify-center">
                    <PawPrint className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[#1B5E3F] dark:text-emerald-400">
                      PawTrack · AnimalCare Sanctuary
                    </p>
                    <h2 className="font-display text-2xl font-bold tracking-tight">
                      Certificate of Adoption & Agreement
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCertificateApp(null)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 no-print"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                This certifies that{' '}
                <strong className="text-neutral-900 dark:text-white">
                  {certificateApp.applicantName}
                </strong>{' '}
                has been approved to provide a safe, compassionate permanent home for{' '}
                <strong className="text-neutral-900 dark:text-white">
                  {certificateApp.animalName}
                </strong>{' '}
                (<span className="font-mono">{certificateApp.animalId}</span>).
              </p>

              <div className="grid sm:grid-cols-2 gap-4 text-xs bg-neutral-50 dark:bg-neutral-900/60 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800">
                <div className="space-y-1">
                  <p className="font-semibold text-[#1B5E3F] dark:text-emerald-400">Animal Record</p>
                  <p>Name: {certificateApp.animalName} ({certificateApp.animalId})</p>
                  <p>
                    Species / Breed:{' '}
                    {certificateAnimal
                      ? `${certificateAnimal.species} · ${certificateAnimal.breed}`
                      : 'Registered Shelter Animal'}
                  </p>
                  <p>
                    Health & Sterilization:{' '}
                    {certificateAnimal
                      ? `${certificateAnimal.vaccinationStatus} · ${
                          certificateAnimal.sterilized ? 'Sterilized' : 'Follow-up scheduled'
                        }`
                      : 'Cleared by Clinic'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-[#1B5E3F] dark:text-emerald-400">Adopter Details</p>
                  <p>Adopter: {certificateApp.applicantName}</p>
                  <p>Address: {certificateApp.address}</p>
                  <p>Contact: {certificateApp.applicantPhone} · {certificateApp.applicantEmail}</p>
                  <p className="font-mono">
                    Certificate Date: {formatDateShort(certificateApp.adoptedDate || REFERENCE_TODAY)}
                  </p>
                </div>
              </div>

              <div className="text-xs text-neutral-600 dark:text-neutral-400 space-y-1.5">
                <p className="font-semibold text-neutral-800 dark:text-neutral-200">
                  Care Commitment Terms:
                </p>
                <p>
                  1. Provide nutritious food, fresh water, indoor shelter, and timely preventive
                  veterinary care.
                </p>
                <p>
                  2. Keep identification and microchip registration updated, and contact PawTrack
                  Sanctuary if living circumstances ever change.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6 text-xs">
                <div className="border-t border-neutral-300 dark:border-neutral-700 pt-2">
                  <p className="font-semibold">{certificateApp.applicantName}</p>
                  <p className="text-neutral-500">Adopter Signature</p>
                </div>
                <div className="border-t border-neutral-300 dark:border-neutral-700 pt-2">
                  <p className="font-semibold">Elena Morales, Shelter Administrator</p>
                  <p className="text-neutral-500">PawTrack AnimalCare Authorized Signatory</p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 no-print">
                <button
                  type="button"
                  onClick={() => setCertificateApp(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
