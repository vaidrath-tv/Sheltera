import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { INITIAL_SHELTER_STATE } from '../data/seedData';
import type {
  AdoptionApplication,
  AdoptionStatus,
  Animal,
  Donation,
  Expense,
  InventoryItem,
  MedicalRecord,
  NavTab,
  RescueRequest,
  RescueStatus,
  ShelterState,
  TaskStatus,
  ToastMessage,
  UserAccount,
  UserRole,
  Volunteer,
  VolunteerTask,
} from '../types/shelter';
import {
  generateId,
  isNearExpiry,
  isOverdueDate,
  isUpcomingSoon,
  REFERENCE_TODAY,
  ROLE_NAV_ACCESS,
} from '../utils/helpers';

const STORAGE_KEY = 'pawtrack_animalcare_state_v1';
const USER_STORAGE_KEY = 'pawtrack_animalcare_user_v1';
const SESSION_STORAGE_KEY = 'pawtrack_animalcare_session_v1';
const THEME_STORAGE_KEY = 'pawtrack_animalcare_theme_v1';

export interface AlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'Vaccination' | 'Inventory' | 'Adoption' | 'Rescue' | 'Task';
  title: string;
  detail: string;
  targetTab: NavTab;
  relatedId?: string;
}

interface ShelterContextValue {
  state: ShelterState;
  currentUser: UserAccount;
  isAuthenticated: boolean;
  darkMode: boolean;
  activeTab: NavTab;
  selectedAnimalId: string | null;
  toasts: ToastMessage[];
  alerts: AlertItem[];
  setActiveTab: (tab: NavTab) => void;
  setSelectedAnimalId: (id: string | null) => void;
  toggleDarkMode: () => void;
  addToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  dismissAlert: (id: string) => void;
  clearDismissedAlerts: () => void;
  // Auth
  loginWithCredentials: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => { ok: boolean; error?: string };
  switchDemoRole: (role: UserRole) => void;
  registerAccount: (data: Omit<UserAccount, 'id' | 'joinedDate'>) => { ok: boolean; error?: string };
  updateCurrentProfile: (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'department' | 'bio'>>) => void;
  logout: () => void;
  // Animals
  addAnimal: (animal: Omit<Animal, 'id' | 'timeline'>) => Animal;
  updateAnimal: (id: string, updates: Partial<Animal>) => void;
  deleteAnimal: (id: string) => void;
  // Rescues
  addRescue: (rescue: Omit<RescueRequest, 'id'>) => RescueRequest;
  updateRescueStatus: (id: string, status: RescueStatus, assignedTeam?: string) => void;
  intakeRescueToAnimal: (rescueId: string) => Animal | null;
  deleteRescue: (id: string) => void;
  // Medical
  addMedicalRecord: (record: Omit<MedicalRecord, 'id'>) => void;
  toggleMedicalComplete: (id: string) => void;
  deleteMedicalRecord: (id: string) => void;
  // Adoptions
  submitAdoption: (app: Omit<AdoptionApplication, 'id' | 'submittedDate' | 'status'>) => AdoptionApplication;
  updateAdoptionStatus: (
    id: string,
    status: AdoptionStatus,
    extra?: { visitDate?: string; reviewerNotes?: string }
  ) => void;
  // Inventory
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'history'>) => void;
  adjustInventoryStock: (id: string, delta: number, note: string) => void;
  deleteInventoryItem: (id: string) => void;
  // Volunteers & Tasks
  addVolunteer: (vol: Omit<Volunteer, 'id' | 'totalHours' | 'tasksCompleted' | 'attendance'>) => void;
  toggleVolunteerAttendance: (volunteerId: string) => void;
  addTask: (task: Omit<VolunteerTask, 'id'>) => void;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  deleteTask: (taskId: string) => void;
  // Donations & Expenses
  addDonation: (donation: Omit<Donation, 'id' | 'receiptCode'>) => Donation;
  addExpense: (expense: Omit<Expense, 'id'>) => void;
  // System
  resetDemoData: () => void;
}

const ShelterContext = createContext<ShelterContextValue | null>(null);

function loadState(): ShelterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShelterState;
      if (parsed && Array.isArray(parsed.animals) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_SHELTER_STATE;
}

function loadInitialUser(users: UserAccount[]): UserAccount {
  try {
    const savedId = localStorage.getItem(USER_STORAGE_KEY);
    if (savedId) {
      const match = users.find((u) => u.id === savedId);
      if (match) return match;
    }
  } catch {
    // ignore
  }
  return users.find((u) => u.role === 'Shelter Administrator') || users[0];
}

export function ShelterProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ShelterState>(() => loadState());
  const [currentUser, setCurrentUser] = useState<UserAccount>(() =>
    loadInitialUser(loadState().users)
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SESSION_STORAGE_KEY) === 'remembered';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTabState] = useState<NavTab>('dashboard');
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [darkMode]);

  // Deep link support for QR Code scan (#animal=PT-001)
  useEffect(() => {
    const handleHash = () => {
      const match = window.location.hash.match(/animal=([A-Za-z0-9-]+)/);
      if (match && match[1]) {
        const animalId = match[1];
        setSelectedAnimalId(animalId);
        setActiveTabState((prev) => (prev === 'adoptions' ? 'adoptions' : 'animals'));
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setActiveTab = useCallback(
    (tab: NavTab) => {
      const allowed = ROLE_NAV_ACCESS[currentUser.role];
      if (!allowed.includes(tab)) {
        addToast('warning', `Your role (${currentUser.role}) does not have access to that module.`);
        return;
      }
      setActiveTabState(tab);
    },
    [currentUser.role, addToast]
  );

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  // Auth handlers
  const switchDemoRole = useCallback(
    (role: UserRole) => {
      const target = state.users.find((u) => u.role === role);
      if (!target) return;
      setCurrentUser(target);
      setIsAuthenticated(true);
      try {
        localStorage.setItem(USER_STORAGE_KEY, target.id);
      } catch {
        // ignore
      }
      const allowed = ROLE_NAV_ACCESS[role];
      if (!allowed.includes(activeTab)) {
        setActiveTabState(allowed[0]);
      } else if (role === 'Adopter') {
        setActiveTabState('adoptions');
      } else {
        setActiveTabState('dashboard');
      }
      addToast('info', `Signed in as ${target.name} (${target.role})`);
    },
    [state.users, activeTab, addToast]
  );

  const loginWithCredentials = useCallback(
    (email: string, password: string, rememberMe = true) => {
      const found = state.users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (!found) {
        return { ok: false, error: 'No account found with that email address.' };
      }
      if (password.trim().length < 2) {
        return { ok: false, error: 'Please enter a valid password (demo accounts accept "demo").' };
      }
      setCurrentUser(found);
      setIsAuthenticated(true);
      try {
        localStorage.setItem(USER_STORAGE_KEY, found.id);
        if (rememberMe) {
          localStorage.setItem(SESSION_STORAGE_KEY, 'remembered');
        } else {
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch {
        // ignore
      }
      setActiveTabState(ROLE_NAV_ACCESS[found.role][0]);
      addToast('success', `Welcome back, ${found.name}`);
      return { ok: true };
    },
    [state.users, addToast]
  );

  const registerAccount = useCallback(
    (data: Omit<UserAccount, 'id' | 'joinedDate'>) => {
      const exists = state.users.some(
        (u) => u.email.toLowerCase() === data.email.trim().toLowerCase()
      );
      if (exists) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const newUser: UserAccount = {
        ...data,
        id: generateId('USR', state.users.map((u) => u.id)),
        joinedDate: REFERENCE_TODAY,
      };
      setState((prev) => ({ ...prev, users: [...prev.users, newUser] }));
      setCurrentUser(newUser);
      setIsAuthenticated(true);
      localStorage.setItem(USER_STORAGE_KEY, newUser.id);
      setActiveTabState(ROLE_NAV_ACCESS[newUser.role][0]);
      addToast('success', `Account created for ${newUser.name} (${newUser.role})`);
      return { ok: true };
    },
    [state.users, addToast]
  );

  const updateCurrentProfile = useCallback(
    (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'department' | 'bio'>>) => {
      const updated = { ...currentUser, ...updates };
      setCurrentUser(updated);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? updated : u)),
      }));
      addToast('success', 'Profile updated.');
    },
    [currentUser, addToast]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    addToast('info', 'Signed out of PawTrack.');
  }, [addToast]);

  // Animals CRUD
  const addAnimal = useCallback(
    (data: Omit<Animal, 'id' | 'timeline'>) => {
      const id = generateId('PT', state.animals.map((a) => a.id));
      const created: Animal = {
        ...data,
        id,
        timeline: [
          {
            id: `TL-${Date.now()}`,
            date: data.rescueDate || REFERENCE_TODAY,
            type: 'Intake',
            title: `Registered at ${data.shelterZone || 'Shelter Intake'}`,
            description: `Condition at intake: ${data.conditionAtIntake}. Assigned kennel ${data.kennelNumber}.`,
            actor: currentUser.name,
          },
        ],
      };
      setState((prev) => ({ ...prev, animals: [created, ...prev.animals] }));
      addToast('success', `${created.name} (${created.id}) added to Animal Registry.`);
      return created;
    },
    [state.animals, currentUser.name, addToast]
  );

  const updateAnimal = useCallback(
    (id: string, updates: Partial<Animal>) => {
      setState((prev) => ({
        ...prev,
        animals: prev.animals.map((a) => {
          if (a.id !== id) return a;
          const statusChanged = updates.status && updates.status !== a.status;
          const timeline = statusChanged
            ? [
                ...a.timeline,
                {
                  id: `TL-${Date.now()}`,
                  date: REFERENCE_TODAY,
                  type: 'Status' as const,
                  title: `Status updated to ${updates.status}`,
                  description: `Updated by ${currentUser.name}.`,
                  actor: currentUser.name,
                },
              ]
            : a.timeline;
          return { ...a, ...updates, timeline };
        }),
      }));
      addToast('success', 'Animal record saved.');
    },
    [currentUser.name, addToast]
  );

  const deleteAnimal = useCallback(
    (id: string) => {
      const target = state.animals.find((a) => a.id === id);
      setState((prev) => ({
        ...prev,
        animals: prev.animals.filter((a) => a.id !== id),
        medicalRecords: prev.medicalRecords.filter((m) => m.animalId !== id),
      }));
      if (selectedAnimalId === id) setSelectedAnimalId(null);
      addToast('info', `${target?.name || id} removed from registry.`);
    },
    [state.animals, selectedAnimalId, addToast]
  );

  // Rescues CRUD
  const addRescue = useCallback(
    (data: Omit<RescueRequest, 'id'>) => {
      const id = generateId('RSC', state.rescues.map((r) => r.id));
      const created: RescueRequest = { ...data, id };
      setState((prev) => ({ ...prev, rescues: [created, ...prev.rescues] }));
      addToast('success', `Rescue request ${id} logged for ${created.district}.`);
      return created;
    },
    [state.rescues, addToast]
  );

  const updateRescueStatus = useCallback(
    (id: string, status: RescueStatus, assignedTeam?: string) => {
      setState((prev) => ({
        ...prev,
        rescues: prev.rescues.map((r) =>
          r.id === id
            ? { ...r, status, ...(assignedTeam !== undefined ? { assignedTeam } : {}) }
            : r
        ),
      }));
      addToast('success', `Rescue ${id} updated to ${status}.`);
    },
    [addToast]
  );

  const intakeRescueToAnimal = useCallback(
    (rescueId: string) => {
      const rescue = state.rescues.find((r) => r.id === rescueId);
      if (!rescue) return null;
      if (rescue.linkedAnimalId) {
        addToast('info', `Already admitted as ${rescue.linkedAnimalId}.`);
        return null;
      }
      const newAnimalId = generateId('PT', state.animals.map((a) => a.id));
      const newAnimal: Animal = {
        id: newAnimalId,
        name: `Rescue ${newAnimalId.split('-')[1]}`,
        species: rescue.species,
        breed: 'Mixed / Pending Vet Assessment',
        age: 'Unknown',
        ageGroup: 'Adult',
        gender: 'Female',
        color: 'Pending Intake Photo',
        weightKg: rescue.species === 'Cat' ? 4 : 14,
        photoUrl: rescue.photoUrl,
        rescueDate: rescue.reportedDate,
        rescueLocation: `${rescue.location}, ${rescue.district}`,
        conditionAtIntake: rescue.condition,
        healthCondition: rescue.urgency === 'Emergency' ? 'Under Observation' : 'Recovering',
        kennelNumber: `IN-${newAnimalId.slice(-2)}`,
        shelterZone: 'Intake Observation',
        status: 'Rescued',
        vaccinationStatus: 'Not Started',
        sterilized: false,
        specialMedicalRequirements: 'Initial veterinary triage pending',
        temperament: rescue.animalDescription,
        adoptionBio: 'Recently rescued and settling comfortably into shelter observation.',
        timeline: [
          {
            id: `TL-${Date.now()}`,
            date: rescue.reportedDate,
            type: 'Rescue',
            title: `Transferred from Rescue ${rescue.id}`,
            description: `Reported by ${rescue.reporterName} at ${rescue.location}. ${rescue.condition}`,
            actor: currentUser.name,
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        animals: [newAnimal, ...prev.animals],
        rescues: prev.rescues.map((r) =>
          r.id === rescueId
            ? { ...r, status: 'Transferred to Shelter', linkedAnimalId: newAnimalId }
            : r
        ),
      }));
      addToast('success', `Admitted rescue ${rescueId} into registry as ${newAnimalId}.`);
      return newAnimal;
    },
    [state.rescues, state.animals, currentUser.name, addToast]
  );

  const deleteRescue = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, rescues: prev.rescues.filter((r) => r.id !== id) }));
      addToast('info', `Rescue ${id} removed.`);
    },
    [addToast]
  );

  // Medical CRUD
  const addMedicalRecord = useCallback(
    (record: Omit<MedicalRecord, 'id'>) => {
      const id = generateId('MED', state.medicalRecords.map((m) => m.id));
      const newRecord: MedicalRecord = { ...record, id };
      setState((prev) => {
        const nextMedical = [newRecord, ...prev.medicalRecords];
        const nextAnimals = prev.animals.map((a) => {
          if (a.id !== record.animalId) return a;
          let vaccinationStatus = a.vaccinationStatus;
          if (record.type === 'Vaccination') {
            if (record.completed && (!record.nextDueDate || !isOverdueDate(record.nextDueDate))) {
              vaccinationStatus = isUpcomingSoon(record.nextDueDate, 14) ? 'Due Soon' : 'Up to Date';
            } else if (isOverdueDate(record.nextDueDate)) {
              vaccinationStatus = 'Overdue';
            }
          }
          const sterilized =
            a.sterilized ||
            (record.type === 'Surgery' &&
              /spay|neuter|steril/i.test(record.title) &&
              record.completed);
          return {
            ...a,
            vaccinationStatus,
            sterilized,
            timeline: [
              ...a.timeline,
              {
                id: `TL-${Date.now()}`,
                date: record.date,
                type: record.type === 'Vaccination' ? ('Vaccination' as const) : ('Medical' as const),
                title: record.title,
                description: record.diagnosisOrNotes,
                actor: record.vetName,
              },
            ],
          };
        });
        return { ...prev, medicalRecords: nextMedical, animals: nextAnimals };
      });
      addToast('success', `Medical record logged for ${record.animalName}.`);
    },
    [state.medicalRecords, addToast]
  );

  const toggleMedicalComplete = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.medicalRecords.find((m) => m.id === id);
        if (!target) return prev;
        const nextCompleted = !target.completed;
        const nextRecords = prev.medicalRecords.map((m) =>
          m.id === id ? { ...m, completed: nextCompleted } : m
        );
        const nextAnimals = prev.animals.map((a) => {
          if (a.id !== target.animalId || target.type !== 'Vaccination') return a;
          const pendingForAnimal = nextRecords.filter(
            (m) => m.animalId === a.id && m.type === 'Vaccination' && !m.completed
          );
          const hasOverdue = pendingForAnimal.some((m) => isOverdueDate(m.nextDueDate));
          const hasSoon = pendingForAnimal.some((m) => isUpcomingSoon(m.nextDueDate, 14));
          const nextVaxStatus: Animal['vaccinationStatus'] = hasOverdue
            ? 'Overdue'
            : hasSoon
            ? 'Due Soon'
            : 'Up to Date';
          return {
            ...a,
            vaccinationStatus: nextVaxStatus,
          };
        });
        return { ...prev, medicalRecords: nextRecords, animals: nextAnimals };
      });
      addToast('success', 'Medical record status updated.');
    },
    [addToast]
  );

  const deleteMedicalRecord = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        medicalRecords: prev.medicalRecords.filter((m) => m.id !== id),
      }));
      addToast('info', 'Medical record removed.');
    },
    [addToast]
  );

  // Adoptions CRUD
  const submitAdoption = useCallback(
    (app: Omit<AdoptionApplication, 'id' | 'submittedDate' | 'status'>) => {
      const id = generateId('ADP', state.adoptions.map((a) => a.id));
      const created: AdoptionApplication = {
        ...app,
        id,
        submittedDate: REFERENCE_TODAY,
        status: 'Submitted',
      };
      setState((prev) => ({ ...prev, adoptions: [created, ...prev.adoptions] }));
      addToast('success', `Adoption application ${id} submitted for ${created.animalName}.`);
      return created;
    },
    [state.adoptions, addToast]
  );

  const updateAdoptionStatus = useCallback(
    (
      id: string,
      status: AdoptionStatus,
      extra?: { visitDate?: string; reviewerNotes?: string }
    ) => {
      setState((prev) => {
        const target = prev.adoptions.find((a) => a.id === id);
        if (!target) return prev;
        const nextAdoptions = prev.adoptions.map((a) =>
          a.id === id
            ? {
                ...a,
                status,
                ...(extra?.visitDate !== undefined ? { visitDate: extra.visitDate } : {}),
                ...(extra?.reviewerNotes !== undefined
                  ? { reviewerNotes: extra.reviewerNotes }
                  : {}),
                ...(status === 'Completed' ? { adoptedDate: REFERENCE_TODAY } : {}),
              }
            : a
        );
        const nextAnimals =
          status === 'Completed'
            ? prev.animals.map((animal) =>
                animal.id === target.animalId
                  ? {
                      ...animal,
                      status: 'Adopted' as const,
                      kennelNumber: 'ADOPTED',
                      shelterZone: 'Rehomed',
                      timeline: [
                        ...animal.timeline,
                        {
                          id: `TL-${Date.now()}`,
                          date: REFERENCE_TODAY,
                          type: 'Adoption' as const,
                          title: `Adopted by ${target.applicantName}`,
                          description: `Application ${target.id} finalized and adoption certificate issued.`,
                          actor: currentUser.name,
                        },
                      ],
                    }
                  : animal
              )
            : prev.animals;

        return { ...prev, adoptions: nextAdoptions, animals: nextAnimals };
      });
      addToast(
        'success',
        status === 'Completed'
          ? 'Adoption finalized! Animal status updated to Adopted.'
          : `Application ${id} marked as ${status}.`
      );
    },
    [currentUser.name, addToast]
  );

  // Inventory CRUD
  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, 'id' | 'history'>) => {
      const id = generateId('INV', state.inventory.map((i) => i.id));
      const created: InventoryItem = {
        ...item,
        id,
        history: [
          {
            id: `ST-${Date.now()}`,
            date: REFERENCE_TODAY,
            type: 'Restock',
            amount: item.quantity,
            actor: currentUser.name,
            note: 'Initial stock entry',
          },
        ],
      };
      setState((prev) => ({ ...prev, inventory: [created, ...prev.inventory] }));
      addToast('success', `${created.name} added to inventory.`);
    },
    [state.inventory, currentUser.name, addToast]
  );

  const adjustInventoryStock = useCallback(
    (id: string, delta: number, note: string) => {
      setState((prev) => ({
        ...prev,
        inventory: prev.inventory.map((item) => {
          if (item.id !== id) return item;
          const nextQty = Math.max(0, item.quantity + delta);
          return {
            ...item,
            quantity: nextQty,
            history: [
              {
                id: `ST-${Date.now()}`,
                date: REFERENCE_TODAY,
                type: delta >= 0 ? 'Restock' : 'Usage',
                amount: Math.abs(delta),
                actor: currentUser.name,
                note: note || (delta >= 0 ? 'Stock replenishment' : 'Shelter usage logged'),
              },
              ...item.history,
            ],
          };
        }),
      }));
      addToast('success', delta >= 0 ? 'Stock increased.' : 'Usage recorded.');
    },
    [currentUser.name, addToast]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, inventory: prev.inventory.filter((i) => i.id !== id) }));
      addToast('info', 'Inventory item deleted.');
    },
    [addToast]
  );

  // Volunteers & Tasks CRUD
  const addVolunteer = useCallback(
    (vol: Omit<Volunteer, 'id' | 'totalHours' | 'tasksCompleted' | 'attendance'>) => {
      const id = generateId('VOL', state.volunteers.map((v) => v.id));
      const created: Volunteer = {
        ...vol,
        id,
        totalHours: 0,
        tasksCompleted: 0,
        attendance: [],
      };
      setState((prev) => ({ ...prev, volunteers: [created, ...prev.volunteers] }));
      addToast('success', `${created.name} registered as a volunteer.`);
    },
    [state.volunteers, addToast]
  );

  const toggleVolunteerAttendance = useCallback(
    (volunteerId: string) => {
      setState((prev) => ({
        ...prev,
        volunteers: prev.volunteers.map((v) => {
          if (v.id !== volunteerId) return v;
          if (v.status === 'On Shift') {
            const updatedAttendance = v.attendance.map((att, idx) =>
              idx === 0 && !att.checkOut ? { ...att, checkOut: '13:00', hours: 4 } : att
            );
            return {
              ...v,
              status: 'Active',
              totalHours: v.totalHours + 4,
              attendance: updatedAttendance,
            };
          }
          return {
            ...v,
            status: 'On Shift',
            attendance: [
              { id: `ATT-${Date.now()}`, date: REFERENCE_TODAY, checkIn: '09:00', hours: 0 },
              ...v.attendance,
            ],
          };
        }),
      }));
      addToast('success', 'Volunteer attendance updated.');
    },
    [addToast]
  );

  const addTask = useCallback(
    (task: Omit<VolunteerTask, 'id'>) => {
      const id = generateId('TSK', state.tasks.map((t) => t.id));
      setState((prev) => ({ ...prev, tasks: [{ ...task, id }, ...prev.tasks] }));
      addToast('success', `Task "${task.title}" assigned to ${task.assigneeName}.`);
    },
    [state.tasks, addToast]
  );

  const updateTaskStatus = useCallback(
    (taskId: string, status: TaskStatus) => {
      setState((prev) => {
        const existing = prev.tasks.find((t) => t.id === taskId);
        if (!existing) return prev;
        const deltaCompleted =
          existing.status !== 'Done' && status === 'Done'
            ? 1
            : existing.status === 'Done' && status !== 'Done'
            ? -1
            : 0;
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
          volunteers:
            deltaCompleted !== 0
              ? prev.volunteers.map((v) =>
                  v.id === existing.assigneeId
                    ? { ...v, tasksCompleted: Math.max(0, v.tasksCompleted + deltaCompleted) }
                    : v
                )
              : prev.volunteers,
        };
      });
    },
    []
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
      addToast('info', 'Task removed.');
    },
    [addToast]
  );

  // Donations & Expenses
  const addDonation = useCallback(
    (donation: Omit<Donation, 'id' | 'receiptCode'>) => {
      const id = generateId('DON', state.donations.map((d) => d.id));
      const receiptCode = `PT-REC-${REFERENCE_TODAY.replace(/-/g, '').slice(2)}${id.slice(-2)}`;
      const created: Donation = { ...donation, id, receiptCode };
      setState((prev) => ({ ...prev, donations: [created, ...prev.donations] }));
      addToast('success', `Donation ${receiptCode} logged from ${created.donorName}.`);
      return created;
    },
    [state.donations, addToast]
  );

  const addExpense = useCallback(
    (expense: Omit<Expense, 'id'>) => {
      const id = generateId('EXP', state.expenses.map((e) => e.id));
      setState((prev) => ({ ...prev, expenses: [{ ...expense, id }, ...prev.expenses] }));
      addToast('success', `Expense "${expense.title}" recorded.`);
    },
    [state.expenses, addToast]
  );

  const dismissAlert = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedAlerts: Array.from(new Set([...prev.dismissedAlerts, id])),
    }));
  }, []);

  const clearDismissedAlerts = useCallback(() => {
    setState((prev) => ({ ...prev, dismissedAlerts: [] }));
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_SHELTER_STATE);
    addToast('info', 'Shelter demo data restored to initial state.');
  }, [addToast]);

  // Live computed alerts across modules
  const alerts = useMemo<AlertItem[]>(() => {
    const list: AlertItem[] = [];

    // Overdue & upcoming vaccinations
    state.medicalRecords
      .filter((m) => m.type === 'Vaccination' && !m.completed && m.nextDueDate)
      .forEach((m) => {
        if (isOverdueDate(m.nextDueDate)) {
          list.push({
            id: `alert-med-${m.id}`,
            severity: 'critical',
            category: 'Vaccination',
            title: `Overdue vaccination: ${m.animalName} (${m.animalId})`,
            detail: `${m.title} was due ${m.nextDueDate}`,
            targetTab: 'medical',
            relatedId: m.animalId,
          });
        } else if (isUpcomingSoon(m.nextDueDate, 7)) {
          list.push({
            id: `alert-med-${m.id}`,
            severity: 'warning',
            category: 'Vaccination',
            title: `Upcoming vaccination: ${m.animalName} (${m.animalId})`,
            detail: `${m.title} due ${m.nextDueDate}`,
            targetTab: 'medical',
            relatedId: m.animalId,
          });
        }
      });

    // Low stock & near-expiry inventory
    state.inventory.forEach((item) => {
      if (item.quantity <= item.reorderLevel) {
        list.push({
          id: `alert-inv-low-${item.id}`,
          severity: 'critical',
          category: 'Inventory',
          title: `Low stock: ${item.name}`,
          detail: `${item.quantity} ${item.unit} remaining (reorder at ${item.reorderLevel})`,
          targetTab: 'inventory',
          relatedId: item.id,
        });
      }
      if (item.expiryDate && isNearExpiry(item.expiryDate, 30)) {
        list.push({
          id: `alert-inv-exp-${item.id}`,
          severity: 'warning',
          category: 'Inventory',
          title: `Expiring soon: ${item.name}`,
          detail: `Expires ${item.expiryDate} (${item.quantity} ${item.unit} on hand)`,
          targetTab: 'inventory',
          relatedId: item.id,
        });
      }
    });

    // Pending adoption applications
    state.adoptions
      .filter((a) => a.status === 'Submitted' || a.status === 'Under Review')
      .forEach((a) => {
        list.push({
          id: `alert-adp-${a.id}`,
          severity: 'info',
          category: 'Adoption',
          title: `Pending adoption for ${a.animalName}`,
          detail: `${a.applicantName} · ${a.status} (${a.submittedDate})`,
          targetTab: 'adoptions',
          relatedId: a.id,
        });
      });

    // Emergency/active rescues
    state.rescues
      .filter((r) => r.urgency === 'Emergency' && r.status !== 'Closed' && r.status !== 'Transferred to Shelter')
      .forEach((r) => {
        list.push({
          id: `alert-rsc-${r.id}`,
          severity: 'critical',
          category: 'Rescue',
          title: `Active emergency rescue: ${r.id}`,
          detail: `${r.species} at ${r.location} · ${r.status}`,
          targetTab: 'rescues',
          relatedId: r.id,
        });
      });

    return list.filter((a) => !state.dismissedAlerts.includes(a.id));
  }, [state.medicalRecords, state.inventory, state.adoptions, state.rescues, state.dismissedAlerts]);

  const value: ShelterContextValue = {
    state,
    currentUser,
    isAuthenticated,
    darkMode,
    activeTab,
    selectedAnimalId,
    toasts,
    alerts,
    setActiveTab,
    setSelectedAnimalId,
    toggleDarkMode,
    addToast,
    dismissToast,
    dismissAlert,
    clearDismissedAlerts,
    loginWithCredentials,
    switchDemoRole,
    registerAccount,
    updateCurrentProfile,
    logout,
    addAnimal,
    updateAnimal,
    deleteAnimal,
    addRescue,
    updateRescueStatus,
    intakeRescueToAnimal,
    deleteRescue,
    addMedicalRecord,
    toggleMedicalComplete,
    deleteMedicalRecord,
    submitAdoption,
    updateAdoptionStatus,
    addInventoryItem,
    adjustInventoryStock,
    deleteInventoryItem,
    addVolunteer,
    toggleVolunteerAttendance,
    addTask,
    updateTaskStatus,
    deleteTask,
    addDonation,
    addExpense,
    resetDemoData,
  };

  return <ShelterContext.Provider value={value}>{children}</ShelterContext.Provider>;
}

export function useShelter() {
  const ctx = useContext(ShelterContext);
  if (!ctx) throw new Error('useShelter must be used inside ShelterProvider');
  return ctx;
}
