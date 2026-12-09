import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Plus,
  CheckCircle2,
  Clock,
  UserPlus,
  X,
  ArrowRight,
  Trash2,
  LogIn,
  LogOut,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import type { TaskCategory, TaskStatus } from '../types/shelter';
import { canManageVolunteers, REFERENCE_TODAY } from '../utils/helpers';

const COLUMNS: TaskStatus[] = ['To Do', 'In Progress', 'Done'];
const TASK_CATEGORIES: TaskCategory[] = [
  'Feeding',
  'Cleaning',
  'Walking',
  'Vet Visit',
  'Rescue Assist',
  'Grooming',
];

export function VolunteersView() {
  const {
    state,
    currentUser,
    addVolunteer,
    toggleVolunteerAttendance,
    addTask,
    updateTaskStatus,
    deleteTask,
    addToast,
  } = useShelter();

  const canManage = canManageVolunteers(currentUser.role);
  const [subTab, setSubTab] = useState<'board' | 'roster'>('board');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [volModalOpen, setVolModalOpen] = useState(false);

  const [taskForm, setTaskForm] = useState({
    title: '',
    category: 'Feeding' as TaskCategory,
    assigneeId: state.volunteers[0]?.id || '',
    animalId: '',
    dueDate: REFERENCE_TODAY,
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
    notes: '',
  });

  const [volForm, setVolForm] = useState({
    name: '',
    email: '',
    phone: '',
    skillsText: 'Dog Walking, Kennel Care',
    availability: 'Weekends',
  });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const vol = state.volunteers.find((v) => v.id === taskForm.assigneeId);
    if (!taskForm.title.trim() || !vol) {
      addToast('error', 'Please enter a task title and assign a volunteer.');
      return;
    }
    const animal = state.animals.find((a) => a.id === taskForm.animalId);
    addTask({
      title: taskForm.title.trim(),
      category: taskForm.category,
      assigneeId: vol.id,
      assigneeName: vol.name,
      animalId: animal?.id,
      animalName: animal?.name,
      dueDate: taskForm.dueDate,
      priority: taskForm.priority,
      status: 'To Do',
      notes: taskForm.notes.trim() || undefined,
    });
    setTaskModalOpen(false);
    setTaskForm((prev) => ({ ...prev, title: '', notes: '', animalId: '' }));
  };

  const handleCreateVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volForm.name.trim() || !volForm.email.trim()) {
      addToast('error', 'Name and email are required.');
      return;
    }
    addVolunteer({
      name: volForm.name.trim(),
      email: volForm.email.trim(),
      phone: volForm.phone.trim() || '+1 (555) 000-0100',
      skills: volForm.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      availability: volForm.availability.trim() || 'Flexible',
      status: 'Active',
      joinedDate: REFERENCE_TODAY,
    });
    setVolModalOpen(false);
    setVolForm({
      name: '',
      email: '',
      phone: '',
      skillsText: 'Dog Walking, Kennel Care',
      availability: 'Weekends',
    });
  };

  const performanceData = state.volunteers.map((v) => ({
    name: v.name.split(' ')[0],
    Hours: v.totalHours,
    Tasks: v.tasksCompleted,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Volunteers & Daily Task Board
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {state.volunteers.length} volunteers ·{' '}
            {state.volunteers.filter((v) => v.status === 'On Shift').length} currently checked in ·{' '}
            {state.tasks.filter((t) => t.status !== 'Done').length} open tasks today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center p-1 bg-neutral-200/70 dark:bg-neutral-800 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('board')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                subTab === 'board'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Daily Task Board
            </button>
            <button
              type="button"
              onClick={() => setSubTab('roster')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                subTab === 'roster'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Volunteers & Attendance
            </button>
          </div>
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => setVolModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-xs font-medium hover:border-[#1B5E3F] whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add Volunteer
              </button>
              <button
                type="button"
                onClick={() => setTaskModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-xs font-medium whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Assign Task
              </button>
            </>
          )}
        </div>
      </div>

      {/* SUBTAB 1: DAILY TASK BOARD */}
      {subTab === 'board' && (
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          {COLUMNS.map((col) => {
            const colTasks = state.tasks.filter((t) => t.status === col);
            return (
              <section
                key={col}
                className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/70 dark:bg-neutral-900/40">
                  <h2 className="font-display text-sm font-bold">{col}</h2>
                  <span className="font-mono text-xs text-neutral-500 tabular-nums">
                    {colTasks.length}
                  </span>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {colTasks.length === 0 ? (
                    <div className="p-8 text-center text-xs text-neutral-500">
                      No tasks in {col}.
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const nextStatus: TaskStatus =
                        col === 'To Do' ? 'In Progress' : col === 'In Progress' ? 'Done' : 'To Do';

                      return (
                        <div key={task.id} className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateTaskStatus(task.id, col === 'Done' ? 'To Do' : 'Done')
                                }
                                className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                                  col === 'Done'
                                    ? 'bg-[#1B5E3F] border-[#1B5E3F] text-white'
                                    : 'border-neutral-300 dark:border-neutral-600 hover:border-[#1B5E3F]'
                                }`}
                                aria-label="Toggle task complete"
                              >
                                {col === 'Done' && <CheckCircle2 className="h-3 w-3" />}
                              </button>
                              <div>
                                <p
                                  className={`text-sm font-semibold ${
                                    col === 'Done'
                                      ? 'line-through text-neutral-400'
                                      : 'text-neutral-900 dark:text-white'
                                  }`}
                                >
                                  {task.title}
                                </p>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                                  {task.category} · {task.assigneeName}
                                  {task.animalName ? ` · ${task.animalName}` : ''}
                                </p>
                              </div>
                            </div>
                            {canManage && (
                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                className="text-neutral-400 hover:text-red-600 p-1"
                                aria-label="Delete task"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          {task.notes && (
                            <p className="text-xs text-neutral-600 dark:text-neutral-400 pl-6">
                              {task.notes}
                            </p>
                          )}

                          <div className="flex items-center justify-between pl-6 pt-1 text-[11px]">
                            <span className="font-mono text-neutral-500 flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {task.dueDate} ·{' '}
                              <span
                                className={
                                  task.priority === 'High'
                                    ? 'text-red-600 dark:text-red-400 font-semibold'
                                    : 'text-neutral-500'
                                }
                              >
                                {task.priority}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => updateTaskStatus(task.id, nextStatus)}
                              className="inline-flex items-center gap-1 font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline"
                            >
                              Move to {nextStatus}
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* SUBTAB 2: VOLUNTEER ROSTER, ATTENDANCE & PERFORMANCE */}
      {subTab === 'roster' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
                    <th className="py-3 px-4 font-medium">Volunteer</th>
                    <th className="py-3 px-4 font-medium">Skills & Availability</th>
                    <th className="py-3 px-4 font-medium text-right">Hours</th>
                    <th className="py-3 px-4 font-medium text-right">Tasks</th>
                    <th className="py-3 px-4 font-medium text-right">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {state.volunteers.map((v) => (
                    <tr key={v.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/30">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-neutral-900 dark:text-white">{v.name}</p>
                        <p className="text-xs text-neutral-500">
                          {v.phone} · {v.email}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <p className="text-neutral-800 dark:text-neutral-200">
                          {v.skills.join(' · ')}
                        </p>
                        <p className="text-neutral-500 mt-0.5">{v.availability}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-right tabular-nums">
                        {v.totalHours}h
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-right tabular-nums">
                        {v.tasksCompleted}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleVolunteerAttendance(v.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            v.status === 'On Shift'
                              ? 'bg-[#D96B27]/12 text-[#B85316] dark:text-orange-300 hover:bg-[#D96B27]/20'
                              : 'bg-[#1B5E3F]/10 text-[#1B5E3F] dark:text-emerald-300 hover:bg-[#1B5E3F]/20'
                          }`}
                        >
                          {v.status === 'On Shift' ? (
                            <>
                              <LogOut className="h-3.5 w-3.5" /> Check Out
                            </>
                          ) : (
                            <>
                              <LogIn className="h-3.5 w-3.5" /> Check In
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="lg:col-span-4 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
              <h2 className="font-display text-base font-bold">Volunteer Hours Leaderboard</h2>
              <p className="text-xs text-neutral-500 mb-4">
                Cumulative logged hours across active sanctuary volunteers
              </p>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={performanceData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.14)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#888" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#888" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid rgba(115,115,115,0.2)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="Hours" fill="#1B5E3F" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Assign Task Modal */}
      {taskModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setTaskModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Assign Volunteer Task</h2>
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="e.g., Afternoon courtyard walk for Biscuit"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    value={taskForm.category}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, category: e.target.value as TaskCategory })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {TASK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Assign To</label>
                  <select
                    value={taskForm.assigneeId}
                    onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    {state.volunteers.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Animal (Optional)</label>
                  <select
                    value={taskForm.animalId}
                    onChange={(e) => setTaskForm({ ...taskForm, animalId: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="">General Shelter</option>
                    {state.animals.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Due Date</label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Priority</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        priority: e.target.value as 'Low' | 'Medium' | 'High',
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Instructions / Notes</label>
                <textarea
                  rows={2}
                  value={taskForm.notes}
                  onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1B5E3F] text-white text-sm font-medium"
                >
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register Volunteer Modal */}
      {volModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setVolModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Register Volunteer</h2>
              <button
                type="button"
                onClick={() => setVolModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateVolunteer} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={volForm.name}
                    onChange={(e) => setVolForm({ ...volForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={volForm.email}
                    onChange={(e) => setVolForm({ ...volForm, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Phone</label>
                  <input
                    type="tel"
                    value={volForm.phone}
                    onChange={(e) => setVolForm({ ...volForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Availability</label>
                  <input
                    type="text"
                    value={volForm.availability}
                    onChange={(e) => setVolForm({ ...volForm, availability: e.target.value })}
                    placeholder="Sat & Sun Mornings"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Skills (comma-separated)</label>
                <input
                  type="text"
                  value={volForm.skillsText}
                  onChange={(e) => setVolForm({ ...volForm, skillsText: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setVolModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1B5E3F] text-white text-sm font-medium"
                >
                  Register Volunteer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
