import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  PawPrint,
  Siren,
  Stethoscope,
  HeartHandshake,
  Users,
  Package,
  Coins,
  Sparkles,
  BarChart3,
  Globe2,
  Bell,
  Sun,
  Moon,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  UserCircle2,
  LogOut,
  CheckCheck,
} from 'lucide-react';
import { ShelterProvider, useShelter } from './context/ShelterContext';
import type { NavTab, UserRole } from './types/shelter';
import { ROLE_NAV_ACCESS } from './utils/helpers';
import { AuthScreen } from './components/AuthScreen';
import { ProfileModal } from './components/ProfileModal';
import { ToastContainer } from './components/ToastContainer';
import { DashboardView } from './components/DashboardView';
import { AnimalsView } from './components/AnimalsView';
import { RescuesView } from './components/RescuesView';
import { MedicalView } from './components/MedicalView';
import { AdoptionsView } from './components/AdoptionsView';
import { VolunteersView } from './components/VolunteersView';
import { InventoryView } from './components/InventoryView';
import { DonationsView } from './components/DonationsView';
import { AIAssistantView } from './components/AIAssistantView';
import { ReportsView } from './components/ReportsView';
import { AboutSDGView } from './components/AboutSDGView';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'animals', label: 'Animal Registry', icon: PawPrint },
  { id: 'rescues', label: 'Rescue Dispatch', icon: Siren },
  { id: 'medical', label: 'Medical & Vet', icon: Stethoscope },
  { id: 'adoptions', label: 'Adoptions', icon: HeartHandshake },
  { id: 'volunteers', label: 'Volunteers & Tasks', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'donations', label: 'Donations & Finance', icon: Coins },
  { id: 'ai-assistant', label: 'AnimalCare AI', icon: Sparkles },
  { id: 'reports', label: 'Reports & Export', icon: BarChart3 },
  { id: 'about', label: 'About & SDG', icon: Globe2 },
];

const QUICK_ROLES: UserRole[] = [
  'Super Admin',
  'Shelter Administrator',
  'Veterinarian',
  'Shelter Staff',
  'Volunteer',
  'Adopter',
];

function ShelterWorkspace() {
  const {
    state,
    currentUser,
    isAuthenticated,
    darkMode,
    activeTab,
    alerts,
    setActiveTab,
    setSelectedAnimalId,
    toggleDarkMode,
    switchDemoRole,
    dismissAlert,
    clearDismissedAlerts,
    logout,
  } = useShelter();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  const allowedTabs = ROLE_NAV_ACCESS[currentUser.role];
  const visibleNavItems = NAV_ITEMS.filter((item) => allowedTabs.includes(item.id));

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const matches: Array<{ id: string; title: string; subtitle: string; action: () => void }> = [];

    if (allowedTabs.includes('animals')) {
      state.animals
        .filter((a) => `${a.id} ${a.name} ${a.breed} ${a.species}`.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((a) =>
          matches.push({
            id: `sr-a-${a.id}`,
            title: `${a.name} (${a.id})`,
            subtitle: `${a.species} · ${a.breed} · ${a.status}`,
            action: () => {
              setSelectedAnimalId(a.id);
              setActiveTab('animals');
              setGlobalQuery('');
            },
          })
        );
    }

    if (allowedTabs.includes('rescues')) {
      state.rescues
        .filter((r) => `${r.id} ${r.location} ${r.district} ${r.species}`.toLowerCase().includes(q))
        .slice(0, 2)
        .forEach((r) =>
          matches.push({
            id: `sr-r-${r.id}`,
            title: `Rescue ${r.id} · ${r.district}`,
            subtitle: `${r.species} · ${r.status}`,
            action: () => {
              setActiveTab('rescues');
              setGlobalQuery('');
            },
          })
        );
    }

    if (allowedTabs.includes('inventory')) {
      state.inventory
        .filter((i) => `${i.name} ${i.category}`.toLowerCase().includes(q))
        .slice(0, 2)
        .forEach((i) =>
          matches.push({
            id: `sr-i-${i.id}`,
            title: i.name,
            subtitle: `Inventory · ${i.quantity} ${i.unit}`,
            action: () => {
              setActiveTab('inventory');
              setGlobalQuery('');
            },
          })
        );
    }

    return matches;
  }, [globalQuery, state, allowedTabs, setActiveTab, setSelectedAnimalId]);

  if (!isAuthenticated) {
    return (
      <>
        <AuthScreen />
        <ToastContainer />
      </>
    );
  }

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Dashboard';

  const renderMainContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'animals':
        return <AnimalsView />;
      case 'rescues':
        return <RescuesView />;
      case 'medical':
        return <MedicalView />;
      case 'adoptions':
        return <AdoptionsView />;
      case 'volunteers':
        return <VolunteersView />;
      case 'inventory':
        return <InventoryView />;
      case 'donations':
        return <DonationsView />;
      case 'ai-assistant':
        return <AIAssistantView />;
      case 'reports':
        return <ReportsView />;
      case 'about':
        return <AboutSDGView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F6F7F6] dark:bg-[#0D1311] text-neutral-900 dark:text-neutral-100">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Collapsible Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-40 h-screen bg-white dark:bg-[#111916] border-r border-neutral-200 dark:border-neutral-800 flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[252px]'
        } ${
          mobileMenuOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar Brand */}
        <div className="h-16 px-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab(allowedTabs[0])}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <div className="h-8 w-8 rounded-lg bg-[#1B5E3F] text-white flex items-center justify-center shrink-0">
              <PawPrint className="h-4 w-4" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap truncate">
                PawTrack
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1B5E3F] text-white'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 hover:text-neutral-900 dark:hover:text-white'
                } ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Quick Demo Role Switcher in Sidebar Footer */}
        <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2 shrink-0">
          {!sidebarCollapsed && (
            <div>
              <label className="block text-[11px] font-medium text-neutral-500 mb-1 px-1">
                Active Role (Demo Switcher)
              </label>
              <select
                value={currentUser.role}
                onChange={(e) => switchDemoRole(e.target.value as UserRole)}
                aria-label="Switch demo role"
                className="w-full px-2.5 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200"
              >
                {QUICK_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2 min-w-0 text-left hover:text-[#1B5E3F] dark:hover:text-emerald-400"
            >
              <UserCircle2 className="h-5 w-5 text-neutral-500 shrink-0" />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{currentUser.name}</p>
                  <p className="text-[11px] text-neutral-500 truncate">{currentUser.role}</p>
                </div>
              )}
            </button>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={logout}
                className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                title="Sign Out / Auth Screen"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#111916]/90 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm font-medium text-neutral-500 dark:text-neutral-400 flex items-center gap-2 truncate">
              <span className="hidden sm:inline">PawTrack</span>
              <span className="hidden sm:inline text-neutral-300 dark:text-neutral-700">/</span>
              <span className="text-neutral-900 dark:text-white font-semibold truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          {/* Search Box */}
          <div className="relative flex-1 max-w-md hidden md:block">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Jump to animal, rescue ID, or supply..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-lg overflow-hidden z-50 divide-y divide-neutral-100 dark:divide-neutral-800">
                {searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={res.action}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/70 transition-colors"
                  >
                    <p className="text-sm font-medium text-neutral-900 dark:text-white">
                      {res.title}
                    </p>
                    <p className="text-xs text-neutral-500">{res.subtitle}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              aria-label="Toggle dark mode"
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Interactive Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Open notifications"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D96B27] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {alerts.length > 9 ? '9+' : alerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-sm font-bold">Notification Center</h3>
                        <p className="text-[11px] text-neutral-500">
                          {alerts.length} active shelter reminders
                        </p>
                      </div>
                      {state.dismissedAlerts.length > 0 && (
                        <button
                          type="button"
                          onClick={clearDismissedAlerts}
                          className="text-[11px] font-medium text-[#1B5E3F] dark:text-emerald-400 hover:underline"
                        >
                          Restore dismissed
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
                      {alerts.length === 0 ? (
                        <div className="p-6 text-center text-xs text-neutral-500">
                          <CheckCheck className="h-6 w-6 mx-auto text-[#1B5E3F] mb-1.5" />
                          All notifications cleared.
                        </div>
                      ) : (
                        alerts.map((al) => (
                          <div
                            key={al.id}
                            className="p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-900/40 flex items-start justify-between gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (allowedTabs.includes(al.targetTab)) {
                                  setActiveTab(al.targetTab);
                                }
                                setNotifOpen(false);
                              }}
                              className="text-left flex-1 min-w-0"
                            >
                              <p
                                className={`text-[11px] font-semibold ${
                                  al.severity === 'critical'
                                    ? 'text-red-600 dark:text-red-400'
                                    : al.severity === 'warning'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-[#1B5E3F] dark:text-emerald-400'
                                }`}
                              >
                                {al.category}
                              </p>
                              <p className="text-xs font-medium text-neutral-900 dark:text-white truncate">
                                {al.title}
                              </p>
                              <p className="text-[11px] text-neutral-500 truncate">{al.detail}</p>
                            </button>
                            <button
                              type="button"
                              onClick={() => dismissAlert(al.id)}
                              className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                              aria-label="Dismiss alert"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="ml-1 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:border-[#1B5E3F] text-xs font-medium transition-colors whitespace-nowrap"
            >
              <span className="hidden sm:inline">{currentUser.name}</span>
              <span className="text-neutral-400 hidden md:inline">·</span>
              <span className="text-[#1B5E3F] dark:text-emerald-400">{currentUser.role}</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderMainContent()}
        </main>
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ShelterProvider>
      <ShelterWorkspace />
    </ShelterProvider>
  );
}
