export type UserRole =
  | 'Super Admin'
  | 'Shelter Administrator'
  | 'Veterinarian'
  | 'Shelter Staff'
  | 'Volunteer'
  | 'Adopter';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string;
  department: string;
  joinedDate: string;
  bio: string;
}

export type AnimalSpecies = 'Dog' | 'Cat' | 'Rabbit' | 'Bird' | 'Cow' | 'Horse' | 'Other';

export type AnimalStatus =
  | 'Rescued'
  | 'Under Treatment'
  | 'Adoptable'
  | 'Adopted'
  | 'Fostered';

export type HealthCondition = 'Healthy' | 'Recovering' | 'Under Observation' | 'Critical';

export type VaccinationStatus = 'Up to Date' | 'Due Soon' | 'Overdue' | 'Not Started';

export interface TimelineEvent {
  id: string;
  date: string;
  type: 'Rescue' | 'Intake' | 'Medical' | 'Vaccination' | 'Status' | 'Adoption' | 'Note';
  title: string;
  description: string;
  actor: string;
}

export interface Animal {
  id: string;
  name: string;
  species: AnimalSpecies;
  breed: string;
  age: string;
  ageGroup: 'Young' | 'Adult' | 'Senior';
  gender: 'Male' | 'Female';
  color: string;
  weightKg: number;
  photoUrl?: string;
  illustrationKey?: string;
  rescueDate: string;
  rescueLocation: string;
  conditionAtIntake: string;
  healthCondition: HealthCondition;
  kennelNumber: string;
  shelterZone: string;
  status: AnimalStatus;
  vaccinationStatus: VaccinationStatus;
  sterilized: boolean;
  specialMedicalRequirements: string;
  temperament: string;
  adoptionBio: string;
  timeline: TimelineEvent[];
}

export type RescueStatus =
  | 'Reported'
  | 'Verified'
  | 'Assigned'
  | 'Rescue in Progress'
  | 'Rescued'
  | 'Transferred to Shelter'
  | 'Closed';

export interface RescueRequest {
  id: string;
  reportedDate: string;
  reporterName: string;
  reporterPhone: string;
  species: AnimalSpecies;
  animalDescription: string;
  condition: string;
  urgency: 'Emergency' | 'High' | 'Standard';
  location: string;
  district: string;
  mapX: number; // percentage 8..92 on rescue sector map
  mapY: number; // percentage 10..88 on rescue sector map
  photoUrl?: string;
  assignedTeam: string;
  status: RescueStatus;
  notes: string;
  linkedAnimalId?: string;
}

export type MedicalRecordType =
  | 'Vaccination'
  | 'Examination'
  | 'Treatment'
  | 'Medication'
  | 'Surgery'
  | 'Deworming'
  | 'Appointment';

export interface MedicalRecord {
  id: string;
  animalId: string;
  animalName: string;
  date: string;
  type: MedicalRecordType;
  title: string;
  vetName: string;
  diagnosisOrNotes: string;
  medication?: string;
  nextDueDate?: string;
  completed: boolean;
  priority: 'Routine' | 'Follow-up' | 'Emergency';
}

export type AdoptionStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Completed';

export interface AdoptionApplication {
  id: string;
  animalId: string;
  animalName: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  address: string;
  homeType: 'House with Yard' | 'Apartment' | 'Farm / Rural' | 'Townhouse';
  petExperience: string;
  reason: string;
  submittedDate: string;
  status: AdoptionStatus;
  visitDate?: string;
  reviewerNotes?: string;
  adoptedDate?: string;
}

export type InventoryCategory =
  | 'Animal Food'
  | 'Medicines'
  | 'Vaccines'
  | 'Medical Equipment'
  | 'Cleaning Supplies'
  | 'Other Supplies';

export interface StockTransaction {
  id: string;
  date: string;
  type: 'Restock' | 'Usage';
  amount: number;
  actor: string;
  note: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  reorderLevel: number;
  expiryDate?: string;
  supplier: string;
  location: string;
  history: StockTransaction[];
}

export interface AttendanceRecord {
  id: string;
  date: string;
  checkIn: string;
  checkOut?: string;
  hours: number;
}

export interface Volunteer {
  id: string;
  name: string;
  email: string;
  phone: string;
  skills: string[];
  availability: string;
  status: 'Active' | 'On Shift' | 'Inactive';
  joinedDate: string;
  totalHours: number;
  tasksCompleted: number;
  attendance: AttendanceRecord[];
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Done';
export type TaskCategory =
  | 'Feeding'
  | 'Cleaning'
  | 'Walking'
  | 'Vet Visit'
  | 'Rescue Assist'
  | 'Grooming';

export interface VolunteerTask {
  id: string;
  title: string;
  category: TaskCategory;
  assigneeId: string;
  assigneeName: string;
  animalId?: string;
  animalName?: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High';
  status: TaskStatus;
  notes?: string;
}

export interface Donation {
  id: string;
  donorName: string;
  donorEmail: string;
  type: 'Monetary' | 'In-Kind';
  amount: number; // Monetary USD or estimated value
  itemDescription?: string;
  date: string;
  purpose: string;
  paymentMethod: string;
  receiptCode: string;
}

export interface Expense {
  id: string;
  title: string;
  category: 'Veterinary' | 'Food & Nutrition' | 'Facility & Utilities' | 'Rescue Ops' | 'Supplies';
  amount: number;
  date: string;
  vendor: string;
  notes?: string;
}

export type NavTab =
  | 'dashboard'
  | 'animals'
  | 'rescues'
  | 'medical'
  | 'adoptions'
  | 'volunteers'
  | 'inventory'
  | 'donations'
  | 'ai-assistant'
  | 'reports'
  | 'about';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export interface ShelterState {
  users: UserAccount[];
  animals: Animal[];
  rescues: RescueRequest[];
  medicalRecords: MedicalRecord[];
  adoptions: AdoptionApplication[];
  volunteers: Volunteer[];
  tasks: VolunteerTask[];
  inventory: InventoryItem[];
  donations: Donation[];
  expenses: Expense[];
  dismissedAlerts: string[];
  totalKennelCapacity: number;
}
