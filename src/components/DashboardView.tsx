import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  ArrowUpRight,
  AlertTriangle,
  Syringe,
  Package,
  HeartHandshake,
  Siren,
  Plus,
  Sparkles,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import { MONTHLY_TREND_BASE } from '../data/seedData';
import {
  formatCurrency,
  formatDateShort,
  getDaysUntil,
  isOverdueDate,
  ROLE_NAV_ACCESS,
} from '../utils/helpers';

const PIE_COLORS = ['#1B5E3F', '#D96B27', '#2E8B63', '#64748B', '#D97706'];

export function DashboardView() {
  const { state, currentUser, alerts, setActiveTab, setSelectedAnimalId } = useShelter();
  const allowedTabs = ROLE_NAV_ACCESS[currentUser.role];

  // Live computed metrics
  const metrics = useMemo(() => {
    const totalAnimals = state.animals.length;
    const adoptable = state.animals.filter((a) => a.status === 'Adoptable').length;
    const underTreatment = state.animals.filter((a) => a.status === 'Under Treatment').length;
    const rescued = state.animals.filter((a) => a.status === 'Rescued').length;
    const adopted = state.animals.filter((a) => a.status === 'Adopted').length;
    const inShelter = state.animals.filter(
      (a) => a.status !== 'Adopted' && a.status !== 'Fostered'
    ).length;
    const availableCapacity = Math.max(0, state.totalKennelCapacity - inShelter);
    const pendingAdoptions = state.adoptions.filter(
      (a) => a.status === 'Submitted' || a.status === 'Under Review'
    ).length;
    const decDonations = state.donations
      .filter((d) => d.date.startsWith('2026-12'))
      .reduce((sum, d) => sum + d.amount, 0);

    return {
      totalAnimals,
      adoptable,
      underTreatment,
      rescued,
      adopted,
      inShelter,
      availableCapacity,
      pendingAdoptions,
      decDonations,
    };
  }, [state]);

  // Species breakdown
  const speciesData = useMemo(() => {
    const counts: Record<string, number> = {};
    state.animals.forEach((a) => {
      counts[a.species] = (counts[a.species] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([species, count]) => ({ species, count }))
      .sort((a, b) => b.count - a.count);
  }, [state.animals]);

  // Health status breakdown
  const healthData = useMemo(() => {
    const counts: Record<string, number> = {};
    state.animals.forEach((a) => {
      counts[a.healthCondition] = (counts[a.healthCondition] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [state.animals]);

  // Intake vs adoption monthly trend including live Dec data
  const trendData = useMemo(() => {
    const decRescues = state.rescues.filter((r) => r.reportedDate.startsWith('2026-12')).length + 11;
    const decAdoptions =
      state.adoptions.filter((a) => a.status === 'Completed').length + 12;
    return [
      ...MONTHLY_TREND_BASE.map((m) => ({
        month: m.month,
        Intake: m.rescues,
        Adoptions: m.adoptions,
      })),
      { month: 'Dec', Intake: decRescues, Adoptions: decAdoptions },
    ];
  }, [state.rescues, state.adoptions]);

  // Upcoming & overdue vaccinations
  const vaccineQueue = useMemo(() => {
    return state.medicalRecords
      .filter((m) => m.type === 'Vaccination' && !m.completed && m.nextDueDate)
      .sort((a, b) => (a.nextDueDate || '').localeCompare(b.nextDueDate || ''))
      .slice(0, 5);
  }, [state.medicalRecords]);

  // Role-specific quick actions
  const primaryKpis = [
    {
      label: 'Total Animals',
      value: String(metrics.totalAnimals),
      sub: `${metrics.inShelter} currently on-site`,
      tab: 'animals' as const,
    },
    {
      label: 'Adoptable Now',
      value: String(metrics.adoptable),
      sub: `${metrics.pendingAdoptions} pending applications`,
      tab: 'adoptions' as const,
    },
    {
      label: 'Under Treatment',
      value: String(metrics.underTreatment),
      sub: `${vaccineQueue.filter((v) => isOverdueDate(v.nextDueDate)).length} overdue vaccines`,
      tab: 'medical' as const,
    },
    {
      label: 'Available Kennels',
      value: `${metrics.availableCapacity}/${state.totalKennelCapacity}`,
      sub: `${Math.round((metrics.inShelter / state.totalKennelCapacity) * 100)}% occupancy`,
      tab: 'animals' as const,
    },
    {
      label: 'Rescued Active',
      value: String(state.rescues.filter((r) => r.status !== 'Closed').length),
      sub: `${metrics.rescued} in intake observation`,
      tab: 'rescues' as const,
    },
    {
      label: 'Adopted Total',
      value: String(metrics.adopted),
      sub: 'Updated automatically',
      tab: 'adoptions' as const,
    },
    {
      label: 'Pending Adoptions',
      value: String(metrics.pendingAdoptions),
      sub: 'Awaiting review or visit',
      tab: 'adoptions' as const,
    },
    {
      label: 'December Donations',
      value: formatCurrency(metrics.decDonations),
      sub: `${state.donations.filter((d) => d.date.startsWith('2026-12')).length} contributions`,
      tab: 'donations' as const,
    },
  ];

  const myVolunteerTasks = useMemo(() => {
    if (currentUser.role !== 'Volunteer') return [];
    return state.tasks.filter(
      (t) =>
        t.assigneeName.toLowerCase() === currentUser.name.toLowerCase() || t.status !== 'Done'
    );
  }, [currentUser, state.tasks]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400">
            {currentUser.role} Workspace · {currentUser.department}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white mt-0.5 text-balance">
            Shelter Operations Overview
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Live kennel capacity, clinical schedules, active rescues, and adoption throughput.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {allowedTabs.includes('ai-assistant') && (
            <button
              type="button"
              onClick={() => setActiveTab('ai-assistant')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:border-[#1B5E3F] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-[#D96B27]" />
              Ask AnimalCare AI
            </button>
          )}
          {allowedTabs.includes('animals') && currentUser.role !== 'Volunteer' && (
            <button
              type="button"
              onClick={() => setActiveTab('animals')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#154B32] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Manage Animals
            </button>
          )}
        </div>
      </div>

      {/* Unified KPI Strip (Single elevation, crisp grid dividers) */}
      <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800">
          {primaryKpis.slice(0, 4).map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => allowedTabs.includes(kpi.tab) && setActiveTab(kpi.tab)}
              className="p-5 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {kpi.label}
                </span>
                {allowedTabs.includes(kpi.tab) && (
                  <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-white">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{kpi.sub}</p>
            </button>
          ))}
        </div>
        <div className="border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/30">
          {primaryKpis.slice(4, 8).map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => allowedTabs.includes(kpi.tab) && setActiveTab(kpi.tab)}
              className="px-5 py-3.5 text-left hover:bg-neutral-100/70 dark:hover:bg-neutral-800/40 transition-colors flex items-baseline justify-between gap-2"
            >
              <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {kpi.label}
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-white shrink-0">
                {kpi.value}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Volunteer Focus Panel if logged in as Volunteer */}
      {currentUser.role === 'Volunteer' && (
        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold">Your Daily Volunteer Assignments</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Open the Volunteers & Tasks board to check in/out and update task completion.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('volunteers')}
              className="px-3.5 py-1.5 rounded-lg bg-[#1B5E3F] text-white text-xs font-medium hover:bg-[#154B32]"
            >
              Open Task Board
            </button>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {myVolunteerTasks.slice(0, 5).map((task) => (
              <div key={task.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-neutral-900 dark:text-white">{task.title}</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {task.category} · {task.animalName || 'General Shelter'} · Due {task.dueDate}
                  </p>
                </div>
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300 shrink-0">
                  {task.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Analytics + Action Alerts Row */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Intake vs Adoption Trend */}
        <section className="lg:col-span-7 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-neutral-900 dark:text-white">
                Monthly Intake vs. Adoptions
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                6-month shelter inflow compared against finalized rehomings
              </p>
            </div>
            <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
              Jul – Dec 2026
            </span>
          </div>
          <div className="h-[250px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="intakeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1B5E3F" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1B5E3F" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="adoptionFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D96B27" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#D96B27" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.16)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#888" />
                <YAxis tick={{ fontSize: 12 }} stroke="#888" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid rgba(115,115,115,0.2)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="Intake"
                  stroke="#1B5E3F"
                  strokeWidth={2.2}
                  fill="url(#intakeFill)"
                />
                <Area
                  type="monotone"
                  dataKey="Adoptions"
                  stroke="#D96B27"
                  strokeWidth={2.2}
                  fill="url(#adoptionFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Priority Alerts Panel */}
        <section className="lg:col-span-5 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-base font-bold text-neutral-900 dark:text-white">
                Operational Alerts
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {alerts.length} active items requiring review
              </p>
            </div>
            <span className="text-xs font-mono text-red-600 dark:text-red-400 font-medium tabular-nums">
              {alerts.filter((a) => a.severity === 'critical').length} urgent
            </span>
          </div>

          {alerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <CheckCircle2 className="h-8 w-8 text-[#1B5E3F] dark:text-emerald-400 mb-2" />
              <p className="text-sm font-medium">All shelter alerts cleared</p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Vaccinations, inventory, and adoptions are up to date.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 overflow-y-auto max-h-[260px] pr-1">
              {alerts.slice(0, 7).map((alert) => {
                const Icon =
                  alert.category === 'Vaccination'
                    ? Syringe
                    : alert.category === 'Inventory'
                    ? Package
                    : alert.category === 'Adoption'
                    ? HeartHandshake
                    : Siren;
                const colorClass =
                  alert.severity === 'critical'
                    ? 'text-red-600 dark:text-red-400'
                    : alert.severity === 'warning'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[#1B5E3F] dark:text-emerald-400';

                return (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => {
                      if (allowedTabs.includes(alert.targetTab)) {
                        setActiveTab(alert.targetTab);
                      }
                    }}
                    className="w-full py-2.5 text-left flex items-start gap-3 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${colorClass}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                        {alert.title}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {alert.detail}
                      </p>
                    </div>
                    <span className={`text-[11px] font-medium shrink-0 ${colorClass}`}>
                      {alert.severity === 'critical'
                        ? 'Urgent'
                        : alert.severity === 'warning'
                        ? 'Due Soon'
                        : 'Pending'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Second Chart Row: Species Bar + Health Donut */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-neutral-900 dark:text-white">
            Animals by Species
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
            Current registry breakdown across all shelter wings
          </p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={speciesData} margin={{ top: 4, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(115,115,115,0.14)" />
                <XAxis dataKey="species" tick={{ fontSize: 12 }} stroke="#888" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#888" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid rgba(115,115,115,0.2)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Animals" fill="#1B5E3F" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-neutral-900 dark:text-white">
            Health Status Distribution
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
            Clinical triage state across all {state.animals.length} registered animals
          </p>
          <div className="h-[220px] w-full flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={healthData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {healthData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid rgba(115,115,115,0.2)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Bottom Operational Tables: Upcoming Vaccinations, Recent Rescues, Recent Adoptions */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Upcoming Vaccinations */}
        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold">Vaccination Schedule</h2>
            {allowedTabs.includes('medical') && (
              <button
                type="button"
                onClick={() => setActiveTab('medical')}
                className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline"
              >
                View Clinic
              </button>
            )}
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {vaccineQueue.map((rec) => {
              const days = getDaysUntil(rec.nextDueDate);
              const overdue = days !== null && days < 0;
              return (
                <div key={rec.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAnimalId(rec.animalId);
                        if (allowedTabs.includes('animals')) setActiveTab('animals');
                      }}
                      className="text-sm font-medium text-neutral-900 dark:text-white hover:text-[#1B5E3F] truncate block"
                    >
                      {rec.animalName}{' '}
                      <span className="font-mono text-xs text-neutral-400">{rec.animalId}</span>
                    </button>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {rec.title}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                      {formatDateShort(rec.nextDueDate)}
                    </p>
                    <p
                      className={`text-[11px] font-medium flex items-center justify-end gap-1 ${
                        overdue
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {overdue ? (
                        <>
                          <AlertTriangle className="h-3 w-3" /> {Math.abs(days!)}d overdue
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" /> In {days}d
                        </>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Rescue Activities */}
        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold">Recent Rescue Dispatches</h2>
            {allowedTabs.includes('rescues') && (
              <button
                type="button"
                onClick={() => setActiveTab('rescues')}
                className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline"
              >
                Rescue Map
              </button>
            )}
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {state.rescues.slice(0, 5).map((r) => (
              <div key={r.id} className="py-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                    {r.species} · {r.district}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {r.location}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`text-xs font-medium ${
                      r.urgency === 'Emergency'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {r.status}
                  </p>
                  <p className="text-[11px] font-mono text-neutral-400">{r.reportedDate}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Adoption Applications */}
        <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold">Recent Adoption Requests</h2>
            {allowedTabs.includes('adoptions') && (
              <button
                type="button"
                onClick={() => setActiveTab('adoptions')}
                className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline"
              >
                Manage All
              </button>
            )}
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {state.adoptions.slice(0, 5).map((app) => (
              <div key={app.id} className="py-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                    {app.applicantName}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    For {app.animalName} ({app.animalId}) · {app.homeType}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`text-xs font-medium ${
                      app.status === 'Approved' || app.status === 'Completed'
                        ? 'text-[#1B5E3F] dark:text-emerald-400'
                        : app.status === 'Rejected'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-[#D96B27]'
                    }`}
                  >
                    {app.status}
                  </p>
                  <p className="text-[11px] font-mono text-neutral-400">{app.submittedDate}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
