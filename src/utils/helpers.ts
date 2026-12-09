import type { NavTab, UserRole, ShelterState } from '../types/shelter';

export const REFERENCE_TODAY = '2026-12-09';

export function getDaysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  const today = new Date(`${REFERENCE_TODAY}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isOverdueDate(dateStr?: string): boolean {
  const diff = getDaysUntil(dateStr);
  return diff !== null && diff < 0;
}

export function isUpcomingSoon(dateStr?: string, withinDays = 7): boolean {
  const diff = getDaysUntil(dateStr);
  return diff !== null && diff >= 0 && diff <= withinDays;
}

export function isNearExpiry(dateStr?: string, withinDays = 30): boolean {
  const diff = getDaysUntil(dateStr);
  return diff !== null && diff <= withinDays;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateShort(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function generateId(prefix: string, existingIds: string[]): string {
  const nums = existingIds
    .map((id) => Number.parseInt(id.replace(/\D/g, ''), 10))
    .filter((n) => !Number.isNaN(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `${prefix}-${String(next).padStart(3, '0')}`;
}

export function exportToCsv(filename: string, rows: Array<Record<string, unknown>>): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const ROLE_NAV_ACCESS: Record<UserRole, NavTab[]> = {
  'Super Admin': [
    'dashboard',
    'animals',
    'rescues',
    'medical',
    'adoptions',
    'volunteers',
    'inventory',
    'donations',
    'ai-assistant',
    'reports',
    'about',
  ],
  'Shelter Administrator': [
    'dashboard',
    'animals',
    'rescues',
    'medical',
    'adoptions',
    'volunteers',
    'inventory',
    'donations',
    'ai-assistant',
    'reports',
    'about',
  ],
  Veterinarian: ['dashboard', 'animals', 'medical', 'inventory', 'ai-assistant', 'reports', 'about'],
  'Shelter Staff': [
    'dashboard',
    'animals',
    'rescues',
    'volunteers',
    'inventory',
    'ai-assistant',
    'about',
  ],
  Volunteer: ['dashboard', 'volunteers', 'animals', 'about'],
  Adopter: ['adoptions', 'ai-assistant', 'about'],
};

export function canEditAnimals(role: UserRole): boolean {
  return ['Super Admin', 'Shelter Administrator', 'Veterinarian', 'Shelter Staff'].includes(role);
}

export function canManageAdoptions(role: UserRole): boolean {
  return ['Super Admin', 'Shelter Administrator'].includes(role);
}

export function canEditMedical(role: UserRole): boolean {
  return ['Super Admin', 'Shelter Administrator', 'Veterinarian'].includes(role);
}

export function canManageVolunteers(role: UserRole): boolean {
  return ['Super Admin', 'Shelter Administrator', 'Shelter Staff'].includes(role);
}

export function buildCompactShelterContext(state: ShelterState) {
  return {
    referenceDate: REFERENCE_TODAY,
    totalKennelCapacity: state.totalKennelCapacity,
    activeInShelterCount: state.animals.filter(
      (a) => a.status !== 'Adopted' && a.status !== 'Fostered'
    ).length,
    animals: state.animals.map((a) => ({
      id: a.id,
      name: a.name,
      species: a.species,
      breed: a.breed,
      age: a.age,
      gender: a.gender,
      status: a.status,
      healthCondition: a.healthCondition,
      vaccinationStatus: a.vaccinationStatus,
      sterilized: a.sterilized,
      kennel: a.kennelNumber,
      specialMedicalRequirements: a.specialMedicalRequirements,
      temperament: a.temperament,
    })),
    medicalRecords: state.medicalRecords.map((m) => ({
      id: m.id,
      animalId: m.animalId,
      animalName: m.animalName,
      type: m.type,
      title: m.title,
      date: m.date,
      nextDueDate: m.nextDueDate,
      completed: m.completed,
      priority: m.priority,
      notes: m.diagnosisOrNotes,
    })),
    rescues: state.rescues.map((r) => ({
      id: r.id,
      species: r.species,
      location: r.location,
      urgency: r.urgency,
      status: r.status,
      assignedTeam: r.assignedTeam,
      reportedDate: r.reportedDate,
    })),
    adoptions: state.adoptions.map((a) => ({
      id: a.id,
      animalId: a.animalId,
      animalName: a.animalName,
      applicantName: a.applicantName,
      status: a.status,
      submittedDate: a.submittedDate,
      visitDate: a.visitDate,
    })),
    inventory: state.inventory.map((i) => ({
      id: i.id,
      name: i.name,
      category: i.category,
      quantity: i.quantity,
      unit: i.unit,
      reorderLevel: i.reorderLevel,
      expiryDate: i.expiryDate,
    })),
    volunteers: state.volunteers.map((v) => ({
      id: v.id,
      name: v.name,
      status: v.status,
      skills: v.skills,
      availability: v.availability,
      totalHours: v.totalHours,
    })),
    tasks: state.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      assigneeName: t.assigneeName,
      animalName: t.animalName,
      dueDate: t.dueDate,
      status: t.status,
      priority: t.priority,
    })),
    donationsSummary: {
      totalMonetary: state.donations
        .filter((d) => d.type === 'Monetary')
        .reduce((acc, d) => acc + d.amount, 0),
      totalExpenses: state.expenses.reduce((acc, e) => acc + e.amount, 0),
      recentDonationsCount: state.donations.length,
    },
  };
}

export async function callAiEndpoint<T>(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `AI request failed with status ${res.status}`);
  }
  return data as T;
}
