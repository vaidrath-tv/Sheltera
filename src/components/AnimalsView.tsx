import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  QrCode,
  Sparkles,
  Printer,
  X,
  LayoutGrid,
  List,
  Upload,
  MapPin,
  Calendar,
  Stethoscope,
  ShieldCheck,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import type {
  Animal,
  AnimalSpecies,
  AnimalStatus,
  HealthCondition,
  VaccinationStatus,
} from '../types/shelter';
import { AnimalPortrait } from './AnimalPortrait';
import {
  callAiEndpoint,
  canEditAnimals,
  formatDateShort,
  REFERENCE_TODAY,
} from '../utils/helpers';

const SPECIES_LIST: AnimalSpecies[] = ['Dog', 'Cat', 'Rabbit', 'Bird', 'Cow', 'Horse', 'Other'];
const STATUS_LIST: AnimalStatus[] = [
  'Rescued',
  'Under Treatment',
  'Adoptable',
  'Adopted',
  'Fostered',
];
const HEALTH_LIST: HealthCondition[] = ['Healthy', 'Recovering', 'Under Observation', 'Critical'];
const VAX_LIST: VaccinationStatus[] = ['Up to Date', 'Due Soon', 'Overdue', 'Not Started'];

function statusColor(status: AnimalStatus): string {
  switch (status) {
    case 'Adoptable':
      return 'text-[#1B5E3F] dark:text-emerald-400';
    case 'Under Treatment':
      return 'text-red-600 dark:text-red-400';
    case 'Rescued':
      return 'text-[#D96B27] dark:text-orange-400';
    case 'Fostered':
      return 'text-sky-700 dark:text-sky-400';
    case 'Adopted':
      return 'text-neutral-500 dark:text-neutral-400';
  }
}

export function AnimalsView() {
  const {
    state,
    currentUser,
    selectedAnimalId,
    setSelectedAnimalId,
    addAnimal,
    updateAnimal,
    deleteAnimal,
    addToast,
  } = useShelter();

  const editable = canEditAnimals(currentUser.role);

  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [ageFilter, setAgeFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [qrAnimal, setQrAnimal] = useState<Animal | null>(null);
  const [generatingBio, setGeneratingBio] = useState(false);

  // Form fields
  const [formState, setFormState] = useState({
    name: '',
    species: 'Dog' as AnimalSpecies,
    breed: '',
    age: '',
    ageGroup: 'Adult' as 'Young' | 'Adult' | 'Senior',
    gender: 'Male' as 'Male' | 'Female',
    color: '',
    weightKg: '12',
    photoUrl: '',
    rescueDate: REFERENCE_TODAY,
    rescueLocation: '',
    conditionAtIntake: '',
    healthCondition: 'Healthy' as HealthCondition,
    kennelNumber: '',
    shelterZone: 'Canine Wing A',
    status: 'Rescued' as AnimalStatus,
    vaccinationStatus: 'Not Started' as VaccinationStatus,
    sterilized: false,
    specialMedicalRequirements: 'None',
    temperament: '',
    adoptionBio: '',
  });
  const [formError, setFormError] = useState('');

  const filteredAnimals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.animals.filter((a) => {
      if (speciesFilter !== 'All' && a.species !== speciesFilter) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (ageFilter !== 'All' && a.ageGroup !== ageFilter) return false;
      if (q) {
        const hay = `${a.id} ${a.name} ${a.breed} ${a.species} ${a.kennelNumber} ${a.shelterZone}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [state.animals, search, speciesFilter, statusFilter, ageFilter]);

  const selectedAnimal = useMemo(
    () => state.animals.find((a) => a.id === selectedAnimalId) || null,
    [state.animals, selectedAnimalId]
  );

  const selectedAnimalMedical = useMemo(
    () =>
      selectedAnimal
        ? state.medicalRecords.filter((m) => m.animalId === selectedAnimal.id)
        : [],
    [state.medicalRecords, selectedAnimal]
  );

  const openAddForm = () => {
    setEditingAnimal(null);
    setFormError('');
    setFormState({
      name: '',
      species: 'Dog',
      breed: '',
      age: '2 years',
      ageGroup: 'Adult',
      gender: 'Male',
      color: '',
      weightKg: '15',
      photoUrl: '',
      rescueDate: REFERENCE_TODAY,
      rescueLocation: '',
      conditionAtIntake: '',
      healthCondition: 'Healthy',
      kennelNumber: `K-${String(state.animals.length + 1).padStart(2, '0')}`,
      shelterZone: 'Canine Wing A',
      status: 'Rescued',
      vaccinationStatus: 'Not Started',
      sterilized: false,
      specialMedicalRequirements: 'None',
      temperament: '',
      adoptionBio: '',
    });
    setFormOpen(true);
  };

  const openEditForm = (animal: Animal) => {
    setEditingAnimal(animal);
    setFormError('');
    setFormState({
      name: animal.name,
      species: animal.species,
      breed: animal.breed,
      age: animal.age,
      ageGroup: animal.ageGroup,
      gender: animal.gender,
      color: animal.color,
      weightKg: String(animal.weightKg),
      photoUrl: animal.photoUrl || '',
      rescueDate: animal.rescueDate,
      rescueLocation: animal.rescueLocation,
      conditionAtIntake: animal.conditionAtIntake,
      healthCondition: animal.healthCondition,
      kennelNumber: animal.kennelNumber,
      shelterZone: animal.shelterZone,
      status: animal.status,
      vaccinationStatus: animal.vaccinationStatus,
      sterilized: animal.sterilized,
      specialMedicalRequirements: animal.specialMedicalRequirements,
      temperament: animal.temperament,
      adoptionBio: animal.adoptionBio,
    });
    setFormOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setFormError('Please select an image smaller than 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormState((prev) => ({ ...prev, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAnimal = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!formState.name.trim() || !formState.breed.trim() || !formState.kennelNumber.trim()) {
      setFormError('Name, breed, and kennel number are required.');
      return;
    }
    const payload = {
      name: formState.name.trim(),
      species: formState.species,
      breed: formState.breed.trim(),
      age: formState.age.trim() || 'Unknown',
      ageGroup: formState.ageGroup,
      gender: formState.gender,
      color: formState.color.trim() || 'Mixed',
      weightKg: Math.max(0.05, Number(formState.weightKg) || 10),
      photoUrl: formState.photoUrl.trim() || undefined,
      rescueDate: formState.rescueDate,
      rescueLocation: formState.rescueLocation.trim() || 'Shelter Intake',
      conditionAtIntake: formState.conditionAtIntake.trim() || 'Standard intake examination',
      healthCondition: formState.healthCondition,
      kennelNumber: formState.kennelNumber.trim(),
      shelterZone: formState.shelterZone.trim() || 'General Wing',
      status: formState.status,
      vaccinationStatus: formState.vaccinationStatus,
      sterilized: formState.sterilized,
      specialMedicalRequirements: formState.specialMedicalRequirements.trim() || 'None',
      temperament: formState.temperament.trim() || 'Friendly, adjusting to shelter routine',
      adoptionBio:
        formState.adoptionBio.trim() ||
        `${formState.name.trim()} is a wonderful ${formState.breed.trim()} currently cared for at PawTrack Shelter.`,
    };

    if (editingAnimal) {
      updateAnimal(editingAnimal.id, payload);
    } else {
      const created = addAnimal(payload);
      setSelectedAnimalId(created.id);
    }
    setFormOpen(false);
  };

  const handleGenerateAiBio = async (animal: Animal) => {
    setGeneratingBio(true);
    try {
      const data = await callAiEndpoint<{ bio: string }>('/api/ai/generate-bio', {
        animal: {
          id: animal.id,
          name: animal.name,
          species: animal.species,
          breed: animal.breed,
          age: animal.age,
          gender: animal.gender,
          temperament: animal.temperament,
          rescueLocation: animal.rescueLocation,
          specialMedicalRequirements: animal.specialMedicalRequirements,
          sterilized: animal.sterilized,
        },
      });
      if (data.bio) {
        updateAnimal(animal.id, { adoptionBio: data.bio });
        addToast('success', `Generated fresh adoption bio for ${animal.name}.`);
      }
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to generate adoption bio.');
    } finally {
      setGeneratingBio(false);
    }
  };

  const qrUrl = qrAnimal
    ? `${window.location.origin}${window.location.pathname}#animal=${qrAnimal.id}`
    : '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Animal Registry
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {state.animals.length} registered animals · Search profiles, track history, generate QR ID cards, and update care status.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-1 bg-neutral-200/70 dark:bg-neutral-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
              aria-label="Table view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          {editable && (
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Register Animal
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID (PT-001), name, breed, or kennel..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={speciesFilter}
            onChange={(e) => setSpeciesFilter(e.target.value)}
            aria-label="Filter by species"
            className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
          >
            <option value="All">All Species</option>
            {SPECIES_LIST.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
          >
            <option value="All">All Statuses</option>
            {STATUS_LIST.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            value={ageFilter}
            onChange={(e) => setAgeFilter(e.target.value)}
            aria-label="Filter by age"
            className="px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
          >
            <option value="All">All Ages</option>
            <option value="Young">Young</option>
            <option value="Adult">Adult</option>
            <option value="Senior">Senior</option>
          </select>
          {(search || speciesFilter !== 'All' || statusFilter !== 'All' || ageFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSpeciesFilter('All');
                setStatusFilter('All');
                setAgeFilter('All');
              }}
              className="px-3 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredAnimals.length === 0 ? (
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-12 text-center">
          <p className="font-display text-base font-semibold">No animals match your filters</p>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Adjust your search criteria or register a new rescued animal.
          </p>
          {editable && (
            <button
              type="button"
              onClick={openAddForm}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B5E3F] text-white text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              Register Animal
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredAnimals.map((animal) => (
            <article
              key={animal.id}
              className="group bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden flex flex-col hover:border-[#1B5E3F]/60 transition-colors"
            >
              <button
                type="button"
                onClick={() => setSelectedAnimalId(animal.id)}
                className="text-left block w-full focus:outline-none"
              >
                <AnimalPortrait
                  name={animal.name}
                  species={animal.species}
                  photoUrl={animal.photoUrl}
                  illustrationKey={animal.illustrationKey}
                />
              </button>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAnimalId(animal.id)}
                    className="font-display text-base font-bold text-neutral-900 dark:text-white hover:text-[#1B5E3F] truncate text-left"
                  >
                    {animal.name}
                  </button>
                  <span className="font-mono text-xs text-neutral-400 shrink-0">{animal.id}</span>
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  {animal.breed} · {animal.age} · {animal.gender}
                </p>

                <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                  <span className={`font-semibold ${statusColor(animal.status)}`}>
                    {animal.status}
                  </span>
                  <span className="font-mono text-neutral-500 dark:text-neutral-400">
                    Kennel {animal.kennelNumber}
                  </span>
                </div>

                {animal.vaccinationStatus === 'Overdue' && (
                  <p className="mt-2 text-[11px] font-medium text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    Vaccination overdue
                  </p>
                )}

                <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAnimalId(animal.id)}
                    className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline"
                  >
                    View Profile
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQrAnimal(animal)}
                      className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white"
                      title="QR ID Card"
                      aria-label={`QR Code for ${animal.name}`}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                    </button>
                    {editable && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(animal)}
                          className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white"
                          title="Edit"
                          aria-label={`Edit ${animal.name}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(animal.id)}
                          className="p-1.5 rounded-md text-neutral-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600"
                          title="Delete"
                          aria-label={`Delete ${animal.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
                <th className="py-3 px-4 font-medium">ID</th>
                <th className="py-3 px-4 font-medium">Animal</th>
                <th className="py-3 px-4 font-medium">Species / Breed</th>
                <th className="py-3 px-4 font-medium">Kennel</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Vaccination</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredAnimals.map((animal) => (
                <tr
                  key={animal.id}
                  className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs text-neutral-500">{animal.id}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setSelectedAnimalId(animal.id)}
                      className="font-semibold text-neutral-900 dark:text-white hover:text-[#1B5E3F]"
                    >
                      {animal.name}
                    </button>
                    <span className="block text-xs text-neutral-500">
                      {animal.age} · {animal.gender}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                    {animal.species} · {animal.breed}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">{animal.kennelNumber}</td>
                  <td className={`py-3 px-4 text-xs font-semibold ${statusColor(animal.status)}`}>
                    {animal.status}
                  </td>
                  <td
                    className={`py-3 px-4 text-xs font-medium ${
                      animal.vaccinationStatus === 'Overdue'
                        ? 'text-red-600 dark:text-red-400'
                        : animal.vaccinationStatus === 'Due Soon'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {animal.vaccinationStatus}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedAnimalId(animal.id)}
                      className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline mr-3"
                    >
                      Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrAnimal(animal)}
                      className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 mr-3"
                    >
                      QR ID
                    </button>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => openEditForm(animal)}
                        className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Animal Detail Modal / Profile */}
      {selectedAnimal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedAnimalId(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-neutral-500">
                  {selectedAnimal.id} · {selectedAnimal.shelterZone} · Kennel {selectedAnimal.kennelNumber}
                </p>
                <h2 className="font-display text-xl font-bold">{selectedAnimal.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQrAnimal(selectedAnimal)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  QR ID Card
                </button>
                {editable && (
                  <button
                    type="button"
                    onClick={() => openEditForm(selectedAnimal)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedAnimalId(null)}
                  className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  aria-label="Close animal profile"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto grid md:grid-cols-12 gap-6">
              <div className="md:col-span-5 space-y-4">
                <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
                  <AnimalPortrait
                    name={selectedAnimal.name}
                    species={selectedAnimal.species}
                    photoUrl={selectedAnimal.photoUrl}
                    illustrationKey={selectedAnimal.illustrationKey}
                  />
                </div>
                <dl className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                  <div className="py-2 flex justify-between">
                    <dt className="text-neutral-500">Species & Breed</dt>
                    <dd className="font-medium text-right">
                      {selectedAnimal.species} · {selectedAnimal.breed}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-neutral-500">Age / Gender / Color</dt>
                    <dd className="font-medium text-right">
                      {selectedAnimal.age} · {selectedAnimal.gender} · {selectedAnimal.color}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-neutral-500">Weight</dt>
                    <dd className="font-mono font-medium tabular-nums">{selectedAnimal.weightKg} kg</dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-neutral-500">Shelter Status</dt>
                    <dd className={`font-semibold ${statusColor(selectedAnimal.status)}`}>
                      {selectedAnimal.status}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-neutral-500">Health & Sterilization</dt>
                    <dd className="font-medium">
                      {selectedAnimal.healthCondition} ·{' '}
                      {selectedAnimal.sterilized ? 'Sterilized' : 'Intact'}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-neutral-500">Vaccination Status</dt>
                    <dd
                      className={`font-semibold ${
                        selectedAnimal.vaccinationStatus === 'Overdue'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#1B5E3F] dark:text-emerald-400'
                      }`}
                    >
                      {selectedAnimal.vaccinationStatus}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="md:col-span-7 space-y-5">
                {/* Adoption Bio + AI Generator */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-display text-sm font-bold">Adoption Bio & Temperament</h3>
                    {editable && (
                      <button
                        type="button"
                        disabled={generatingBio}
                        onClick={() => handleGenerateAiBio(selectedAnimal)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D96B27]/12 text-[#B85316] dark:text-orange-300 text-xs font-medium hover:bg-[#D96B27]/20 transition-colors disabled:opacity-60"
                      >
                        {generatingBio ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {generatingBio ? 'Writing Bio...' : 'Generate AI Bio'}
                      </button>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {selectedAnimal.adoptionBio}
                  </p>
                  <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                    Temperament: {selectedAnimal.temperament}
                  </p>
                </div>

                {/* Rescue & Intake Info */}
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-neutral-500 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" /> Rescue Date
                    </p>
                    <p className="font-medium mt-0.5">{formatDateShort(selectedAnimal.rescueDate)}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" /> Rescue Location
                    </p>
                    <p className="font-medium mt-0.5">{selectedAnimal.rescueLocation}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-neutral-500 flex items-center gap-1.5">
                      <Stethoscope className="h-3.5 w-3.5" /> Intake Condition & Special Care
                    </p>
                    <p className="font-medium mt-0.5">
                      {selectedAnimal.conditionAtIntake} · Special requirements:{' '}
                      {selectedAnimal.specialMedicalRequirements}
                    </p>
                  </div>
                </div>

                {/* Medical Records Summary */}
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <h3 className="font-display text-sm font-bold mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#1B5E3F] dark:text-emerald-400" />
                    Clinical Records ({selectedAnimalMedical.length})
                  </h3>
                  {selectedAnimalMedical.length === 0 ? (
                    <p className="text-xs text-neutral-500">No medical entries logged yet.</p>
                  ) : (
                    <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                      {selectedAnimalMedical.map((m) => (
                        <div key={m.id} className="py-2 flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                              {m.type}: {m.title}
                            </p>
                            <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                              {m.diagnosisOrNotes}
                            </p>
                          </div>
                          <div className="text-right shrink-0 font-mono text-[11px] text-neutral-500">
                            <p>{m.date}</p>
                            {m.nextDueDate && <p>Due {m.nextDueDate}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timeline */}
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <h3 className="font-display text-sm font-bold mb-3">Full Event Timeline</h3>
                  <ol className="space-y-3 border-l border-neutral-200 dark:border-neutral-700 pl-4 ml-1">
                    {selectedAnimal.timeline.map((ev) => (
                      <li key={ev.id} className="relative">
                        <span className="h-2 w-2 rounded-full bg-[#1B5E3F] dark:bg-emerald-400 absolute -left-[20.5px] top-1.5" />
                        <p className="text-xs font-mono text-neutral-400">
                          {ev.date} · {ev.type} · {ev.actor}
                        </p>
                        <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                          {ev.title}
                        </p>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                          {ev.description}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Animal Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                {editingAnimal ? `Edit ${editingAnimal.name} (${editingAnimal.id})` : 'Register New Animal'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAnimal} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                  {formError}
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Species</label>
                  <select
                    value={formState.species}
                    onChange={(e) =>
                      setFormState({ ...formState, species: e.target.value as AnimalSpecies })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {SPECIES_LIST.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Breed *</label>
                  <input
                    type="text"
                    required
                    value={formState.breed}
                    onChange={(e) => setFormState({ ...formState, breed: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Age</label>
                  <input
                    type="text"
                    value={formState.age}
                    onChange={(e) => setFormState({ ...formState, age: e.target.value })}
                    placeholder="2 years"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Age Group</label>
                  <select
                    value={formState.ageGroup}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        ageGroup: e.target.value as 'Young' | 'Adult' | 'Senior',
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Young">Young</option>
                    <option value="Adult">Adult</option>
                    <option value="Senior">Senior</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Gender</label>
                  <select
                    value={formState.gender}
                    onChange={(e) =>
                      setFormState({ ...formState, gender: e.target.value as 'Male' | 'Female' })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formState.weightKg}
                    onChange={(e) => setFormState({ ...formState, weightKg: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Kennel / Cage *</label>
                  <input
                    type="text"
                    required
                    value={formState.kennelNumber}
                    onChange={(e) => setFormState({ ...formState, kennelNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Shelter Zone</label>
                  <input
                    type="text"
                    value={formState.shelterZone}
                    onChange={(e) => setFormState({ ...formState, shelterZone: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Color / Markings</label>
                  <input
                    type="text"
                    value={formState.color}
                    onChange={(e) => setFormState({ ...formState, color: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value as AnimalStatus })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Health Condition</label>
                  <select
                    value={formState.healthCondition}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        healthCondition: e.target.value as HealthCondition,
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {HEALTH_LIST.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Vaccination Status</label>
                  <select
                    value={formState.vaccinationStatus}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        vaccinationStatus: e.target.value as VaccinationStatus,
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {VAX_LIST.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Rescue Date</label>
                  <input
                    type="date"
                    value={formState.rescueDate}
                    onChange={(e) => setFormState({ ...formState, rescueDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Rescue Location</label>
                  <input
                    type="text"
                    value={formState.rescueLocation}
                    onChange={(e) =>
                      setFormState({ ...formState, rescueLocation: e.target.value })
                    }
                    placeholder="Street, park, or district"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>

              {/* Photo URL or Local File Preview */}
              <div className="grid sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-8">
                  <label className="block text-xs font-medium mb-1">
                    Photograph URL (or upload file)
                  </label>
                  <input
                    type="text"
                    value={formState.photoUrl}
                    onChange={(e) => setFormState({ ...formState, photoUrl: e.target.value })}
                    placeholder="Paste image URL or upload file..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Condition at Intake</label>
                  <input
                    type="text"
                    value={formState.conditionAtIntake}
                    onChange={(e) =>
                      setFormState({ ...formState, conditionAtIntake: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Special Medical Requirements
                  </label>
                  <input
                    type="text"
                    value={formState.specialMedicalRequirements}
                    onChange={(e) =>
                      setFormState({ ...formState, specialMedicalRequirements: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Temperament</label>
                <input
                  type="text"
                  value={formState.temperament}
                  onChange={(e) => setFormState({ ...formState, temperament: e.target.value })}
                  placeholder="Gentle, playful, good with kids..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Adoption Bio</label>
                <textarea
                  rows={2}
                  value={formState.adoptionBio}
                  onChange={(e) => setFormState({ ...formState, adoptionBio: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.sterilized}
                  onChange={(e) => setFormState({ ...formState, sterilized: e.target.checked })}
                  className="rounded border-neutral-300 text-[#1B5E3F] focus:ring-[#1B5E3F]"
                />
                Spayed / Neutered (Sterilized)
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
                  {editingAnimal ? 'Save Changes' : 'Save Animal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold">Delete animal record?</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              This will permanently remove{' '}
              <span className="font-mono font-semibold">{confirmDeleteId}</span> and its associated
              medical records from local storage.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteAnimal(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable QR Code & Shelter ID Card Modal */}
      {qrAnimal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setQrAnimal(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden print-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#1B5E3F] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] opacity-80">PawTrack AnimalCare Shelter ID</p>
                <h3 className="font-display text-lg font-bold">
                  {qrAnimal.name} · {qrAnimal.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrAnimal(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 no-print"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-24 shrink-0 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700">
                  <AnimalPortrait
                    name={qrAnimal.name}
                    species={qrAnimal.species}
                    photoUrl={qrAnimal.photoUrl}
                    illustrationKey={qrAnimal.illustrationKey}
                    aspectClass="aspect-square"
                  />
                </div>
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-sm text-neutral-900 dark:text-white">
                    {qrAnimal.breed}
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-400">
                    {qrAnimal.species} · {qrAnimal.age} · {qrAnimal.gender}
                  </p>
                  <p className="font-mono text-neutral-600 dark:text-neutral-400">
                    Kennel: {qrAnimal.kennelNumber} ({qrAnimal.shelterZone})
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-400">
                    Vaccination: {qrAnimal.vaccinationStatus} ·{' '}
                    {qrAnimal.sterilized ? 'Sterilized' : 'Not Sterilized'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center py-4 border-y border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 rounded-lg">
                <div className="p-3 bg-white rounded-lg border border-neutral-200">
                  <QRCodeSVG value={qrUrl} size={148} fgColor="#164A32" />
                </div>
                <p className="mt-2.5 text-[11px] font-mono text-neutral-500 text-center break-all px-3">
                  Scan to open live shelter profile ({qrAnimal.id})
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 no-print">
                <button
                  type="button"
                  onClick={() => {
                    window.location.hash = `animal=${qrAnimal.id}`;
                    setQrAnimal(null);
                  }}
                  className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline"
                >
                  Test Profile Deep-Link
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print ID Card
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
