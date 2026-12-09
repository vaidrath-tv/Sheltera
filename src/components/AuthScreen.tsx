import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PawPrint,
  ArrowRight,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  Shield,
  Building2,
  Stethoscope,
  ClipboardList,
  HandHeart,
  Heart,
  KeyRound,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  Sparkles,
  Sun,
  Moon,
  ArrowLeft,
} from 'lucide-react';
import { useShelter } from '../context/ShelterContext';
import type { UserRole } from '../types/shelter';

const HERO_IMAGE = '/src/assets/images/shelter_login_hero_1796808571396.jpg';

const DEMO_ROLES: Array<{
  role: UserRole;
  shortLabel: string;
  email: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { role: 'Super Admin', shortLabel: 'Super Admin', email: 'superadmin@pawtrack.org', icon: Shield },
  {
    role: 'Shelter Administrator',
    shortLabel: 'Shelter Admin',
    email: 'admin@pawtrack.org',
    icon: Building2,
  },
  { role: 'Veterinarian', shortLabel: 'Veterinarian', email: 'vet@pawtrack.org', icon: Stethoscope },
  { role: 'Shelter Staff', shortLabel: 'Shelter Staff', email: 'staff@pawtrack.org', icon: ClipboardList },
  { role: 'Volunteer', shortLabel: 'Volunteer', email: 'volunteer@pawtrack.org', icon: HandHeart },
  { role: 'Adopter', shortLabel: 'Adopter', email: 'adopter@pawtrack.org', icon: Heart },
];

export function AuthScreen() {
  const { state, darkMode, toggleDarkMode, loginWithCredentials, registerAccount, switchDemoRole } =
    useShelter();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('admin@pawtrack.org');
  const [password, setPassword] = useState('demo');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [selectedDemoRole, setSelectedDemoRole] = useState<UserRole>('Shelter Administrator');
  const [copiedPwd, setCopiedPwd] = useState(false);

  // Registration fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('Adopter');

  // States
  const [submitting, setSubmitting] = useState(false);
  const [launchingRole, setLaunchingRole] = useState<UserRole | null>(null);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const liveStats = useMemo(() => {
    const adoptable = state.animals.filter((a) => a.status === 'Adoptable').length;
    const activeRescues = state.rescues.filter((r) => r.status !== 'Closed').length;
    return {
      totalAnimals: state.animals.length,
      adoptable,
      activeRescues,
      volunteers: state.volunteers.length,
    };
  }, [state.animals, state.rescues, state.volunteers]);

  const handleSelectDemoRole = (role: UserRole, demoEmail: string) => {
    setSelectedDemoRole(role);
    setEmail(demoEmail);
    setPassword('demo');
    setError('');
    setResetSent(false);
    if (mode !== 'login') {
      setMode('login');
    }
  };

  const handleQuickDemoLogin = (role: UserRole) => {
    if (submitting || launchingRole) return;
    setError('');
    setLaunchingRole(role);
    setTimeout(() => {
      switchDemoRole(role);
      setLaunchingRole(null);
    }, 360);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    setTimeout(() => {
      const result = loginWithCredentials(email, password, rememberMe);
      if (!result.ok && result.error) {
        setError(result.error);
      }
      setSubmitting(false);
    }, 380);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!name.trim() || !email.trim() || password.length < 4) {
      setError(
        'Please enter your full name, a valid email address, and a password of at least 4 characters.'
      );
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      const result = registerAccount({
        name: name.trim(),
        email: email.trim(),
        password,
        role: regRole,
        phone: phone.trim() || '+1 (555) 000-0199',
        department: regRole === 'Adopter' ? 'Public Adopter' : 'Shelter Team',
        bio: `Registered ${regRole} account.`,
      });
      if (!result.ok && result.error) {
        setError(result.error);
      }
      setSubmitting(false);
    }, 420);
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter the email address associated with your account.');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setResetSent(true);
    }, 320);
  };

  const handleCopyDemoPassword = () => {
    navigator.clipboard?.writeText('demo').catch(() => {});
    setCopiedPwd(true);
    setTimeout(() => setCopiedPwd(false), 1800);
  };

  const inputWrapperClass = (fieldName: string) =>
    `relative flex items-center rounded-xl border transition-all duration-200 ${
      focusedField === fieldName
        ? 'border-[#1C7653] bg-white dark:bg-[#16231E] ring-4 ring-[#1C7653]/12 shadow-xs'
        : 'border-[#103D2D]/14 dark:border-white/12 bg-[#F7F5EF]/75 dark:bg-white/[0.04] hover:border-[#103D2D]/30 dark:hover:border-white/25'
    }`;

  return (
    <div
      className="min-h-screen w-full flex flex-col lg:grid lg:grid-cols-12 bg-[#F7F5EF] dark:bg-[#0B1411] text-[#10261E] dark:text-[#F4F3EE] overflow-x-hidden"
      style={{ fontFamily: "'Manrope', 'DM Sans', system-ui, sans-serif" }}
    >
      {/* LEFT IMMERSIVE HERO SECTION */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative lg:col-span-6 xl:col-span-6 min-h-[290px] sm:min-h-[340px] lg:min-h-screen flex flex-col justify-between overflow-hidden bg-[#103D2D]"
      >
        {/* Full-bleed shelter photography */}
        {!heroImgFailed ? (
          <motion.img
            initial={{ scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            src={HERO_IMAGE}
            alt="Rescued golden retriever beside a compassionate shelter caregiver in a sunlit forest animal sanctuary"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#103D2D] via-[#15523C] to-[#1C7653]" />
        )}

        {/* Layered Deep Forest Green Editorial Gradient Overlay */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#09241B]/95 via-[#103D2D]/68 to-[#103D2D]/40"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0B2B20]/75 via-transparent to-[#103D2D]/35"
          aria-hidden="true"
        />

        {/* Subtle animated decorative ambient orbs */}
        <motion.div
          animate={{ y: [0, -14, 0], opacity: [0.22, 0.36, 0.22] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#E67E3B]/25 blur-3xl"
          aria-hidden="true"
        />
        <motion.div
          animate={{ y: [0, 12, 0], opacity: [0.2, 0.32, 0.2] }}
          transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="pointer-events-none absolute bottom-16 -left-12 h-72 w-72 rounded-full bg-[#1C7653]/35 blur-3xl"
          aria-hidden="true"
        />

        {/* Top Branding Bar */}
        <div className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8 lg:px-12 lg:pt-10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
              <PawPrint className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-white block leading-none">
                PawTrack
              </span>
              <span className="text-[11px] font-medium text-emerald-100/80 tracking-wide">
                AnimalCare Platform
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="lg:hidden p-2 rounded-xl bg-white/12 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 transition-colors"
            aria-label="Toggle color theme"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Center / Bottom Hero Content + Floating Glass Statistic Cards */}
        <div className="relative z-10 px-6 pb-7 pt-8 sm:px-10 sm:pb-10 lg:px-12 lg:pb-12 space-y-6 lg:space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-lg"
          >
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] xl:text-5xl font-extrabold text-white tracking-tight leading-[1.12] text-balance">
              Every Life Deserves a Second Chance.
            </h1>
            <p className="mt-3.5 sm:mt-4 text-sm sm:text-base text-emerald-50/85 leading-relaxed max-w-md">
              One intelligent platform connecting rescue teams, veterinarians, shelters and
              compassionate adopters.
            </p>
          </motion.div>

          {/* Animated Floating Glassmorphism Statistic Cards (hidden on very small screens to keep mobile compact) */}
          <div className="hidden sm:grid grid-cols-3 gap-3.5 max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: [0, -5, 0] }}
              transition={{
                opacity: { duration: 0.55, delay: 0.25 },
                y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-4 shadow-xl"
            >
              <p className="text-[11px] font-medium text-emerald-100/80">Animals in Care</p>
              <p className="mt-1.5 text-2xl font-extrabold text-white tabular-nums">
                {liveStats.totalAnimals}
              </p>
              <p className="mt-0.5 text-[11px] text-[#F5B07E] font-medium">
                {liveStats.adoptable} ready for adoption
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: [0, 5, 0] }}
              transition={{
                opacity: { duration: 0.55, delay: 0.35 },
                y: { duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 },
              }}
              className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-4 shadow-xl"
            >
              <p className="text-[11px] font-medium text-emerald-100/80">Active Rescues</p>
              <p className="mt-1.5 text-2xl font-extrabold text-white tabular-nums">
                {liveStats.activeRescues}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/90 font-medium">
                Live sector dispatch
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: [0, -4, 0] }}
              transition={{
                opacity: { duration: 0.55, delay: 0.45 },
                y: { duration: 5.8, repeat: Infinity, ease: 'easeInOut', delay: 1.1 },
              }}
              className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-4 shadow-xl"
            >
              <p className="text-[11px] font-medium text-emerald-100/80">Care Network</p>
              <p className="mt-1.5 text-2xl font-extrabold text-white tabular-nums">
                {liveStats.volunteers}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/90 font-medium">
                Verified volunteers
              </p>
            </motion.div>
          </div>

          <div className="hidden lg:flex items-center justify-between pt-4 border-t border-white/15 text-xs text-emerald-100/75 max-w-xl">
            <span>Centralized Veterinary & Adoption Operations</span>
            <span>UN SDG 3 · SDG 9 · SDG 15</span>
          </div>
        </div>
      </motion.section>

      {/* RIGHT AUTHENTICATION SECTION */}
      <section className="relative lg:col-span-6 xl:col-span-6 flex flex-col justify-center items-center px-4 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-10 bg-[#F7F5EF] dark:bg-[#0B1411]">
        {/* Ambient background accent gradient */}
        <div
          className="pointer-events-none absolute top-0 right-0 w-96 h-96 rounded-full bg-[#1C7653]/8 dark:bg-[#1C7653]/12 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-0 w-80 h-80 rounded-full bg-[#E67E3B]/8 dark:bg-[#E67E3B]/10 blur-3xl"
          aria-hidden="true"
        />

        {/* Desktop theme toggle */}
        <div className="hidden lg:flex absolute top-6 right-8 z-20">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2.5 rounded-xl bg-white/80 dark:bg-white/5 border border-[#103D2D]/10 dark:border-white/10 text-[#103D2D] dark:text-emerald-200 hover:border-[#1C7653] transition-colors shadow-xs"
            aria-label="Toggle light and dark theme"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-[460px] space-y-5"
        >
          {/* FLOATING AUTHENTICATION CARD */}
          <div className="bg-white/95 dark:bg-[#131F1B]/95 backdrop-blur-xl rounded-2xl border border-[#103D2D]/10 dark:border-white/10 shadow-[0_24px_60px_-18px_rgba(16,61,45,0.16)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.55)] p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {/* SIGN IN VIEW */}
              {mode === 'login' && (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="mb-6">
                    <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#103D2D] dark:text-white">
                      Welcome Back!
                    </h2>
                    <p className="text-sm text-[#4A6157] dark:text-neutral-400 mt-1">
                      Sign in to your PawTrack account.
                    </p>
                  </div>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-700 dark:text-red-300"
                    >
                      {error}
                    </motion.div>
                  )}

                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1.5"
                      >
                        Email address
                      </label>
                      <div className={inputWrapperClass('email')}>
                        <Mail
                          className={`h-4 w-4 ml-3.5 shrink-0 transition-colors ${
                            focusedField === 'email'
                              ? 'text-[#1C7653] dark:text-emerald-400'
                              : 'text-[#6A8177] dark:text-neutral-500'
                          }`}
                        />
                        <input
                          id="auth-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onFocus={() => setFocusedField('email')}
                          onBlur={() => setFocusedField(null)}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@shelter.org"
                          className="w-full px-3 py-3 text-sm bg-transparent text-[#10261E] dark:text-white placeholder:text-[#869B92] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1.5"
                      >
                        Password
                      </label>
                      <div className={inputWrapperClass('password')}>
                        <Lock
                          className={`h-4 w-4 ml-3.5 shrink-0 transition-colors ${
                            focusedField === 'password'
                              ? 'text-[#1C7653] dark:text-emerald-400'
                              : 'text-[#6A8177] dark:text-neutral-500'
                          }`}
                        />
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onFocus={() => setFocusedField('password')}
                          onBlur={() => setFocusedField(null)}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full px-3 py-3 text-sm bg-transparent text-[#10261E] dark:text-white placeholder:text-[#869B92] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          className="pr-3.5 pl-2 py-2 text-[#6A8177] hover:text-[#103D2D] dark:hover:text-white transition-colors"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4A6157] dark:text-neutral-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 rounded border-[#103D2D]/25 text-[#1C7653] focus:ring-[#1C7653]"
                        />
                        Remember me
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                          setResetSent(false);
                        }}
                        className="text-xs font-semibold text-[#1C7653] dark:text-emerald-400 hover:text-[#103D2D] dark:hover:text-emerald-300 transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <motion.button
                      type="submit"
                      disabled={submitting || Boolean(launchingRole)}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.99 }}
                      className="w-full mt-2 py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#103D2D] via-[#165940] to-[#1C7653] hover:from-[#0C3124] hover:to-[#186849] text-white text-sm font-bold shadow-[0_12px_28px_-8px_rgba(16,61,45,0.55)] transition-all flex items-center justify-center gap-2 disabled:opacity-70 whitespace-nowrap cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        <>
                          Sign In
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </motion.button>
                  </form>

                  <p className="mt-5 text-center text-xs text-[#4A6157] dark:text-neutral-400">
                    New to PawTrack?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                        setEmail('');
                        setPassword('');
                      }}
                      className="font-bold text-[#D96B27] hover:text-[#B85316] dark:text-[#F08C4B] transition-colors"
                    >
                      Create an account
                    </button>
                  </p>
                </motion.div>
              )}

              {/* REGISTER VIEW */}
              {mode === 'register' && (
                <motion.div
                  key="register"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="mb-5">
                    <h2 className="text-2xl font-extrabold tracking-tight text-[#103D2D] dark:text-white">
                      Create Your Account
                    </h2>
                    <p className="text-sm text-[#4A6157] dark:text-neutral-400 mt-1">
                      Register as an adopter, volunteer, or shelter team member.
                    </p>
                  </div>

                  {error && (
                    <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleRegister} className="space-y-3.5">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1">
                          Full Name
                        </label>
                        <div className={inputWrapperClass('reg-name')}>
                          <User className="h-4 w-4 ml-3 text-[#6A8177] shrink-0" />
                          <input
                            type="text"
                            required
                            value={name}
                            onFocus={() => setFocusedField('reg-name')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Jordan Alvarez"
                            className="w-full px-2.5 py-2.5 text-sm bg-transparent focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1">
                          Role
                        </label>
                        <select
                          value={regRole}
                          onChange={(e) => setRegRole(e.target.value as UserRole)}
                          className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#103D2D]/14 dark:border-white/12 bg-[#F7F5EF]/75 dark:bg-white/[0.04] focus:outline-none focus:border-[#1C7653]"
                        >
                          {DEMO_ROLES.map((r) => (
                            <option key={r.role} value={r.role} className="text-neutral-900">
                              {r.role}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1">
                        Email address
                      </label>
                      <div className={inputWrapperClass('reg-email')}>
                        <Mail className="h-4 w-4 ml-3 text-[#6A8177] shrink-0" />
                        <input
                          type="email"
                          required
                          value={email}
                          onFocus={() => setFocusedField('reg-email')}
                          onBlur={() => setFocusedField(null)}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full px-2.5 py-2.5 text-sm bg-transparent focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1">
                          Password
                        </label>
                        <div className={inputWrapperClass('reg-pwd')}>
                          <Lock className="h-4 w-4 ml-3 text-[#6A8177] shrink-0" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onFocus={() => setFocusedField('reg-pwd')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min. 4 chars"
                            className="w-full px-2.5 py-2.5 text-sm bg-transparent focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            className="pr-2.5 text-[#6A8177] hover:text-[#103D2D]"
                            aria-label="Toggle password visibility"
                          >
                            {showPassword ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1">
                          Phone (Optional)
                        </label>
                        <div className={inputWrapperClass('reg-phone')}>
                          <Phone className="h-4 w-4 ml-3 text-[#6A8177] shrink-0" />
                          <input
                            type="tel"
                            value={phone}
                            onFocus={() => setFocusedField('reg-phone')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+1 (555) 234-5678"
                            className="w-full px-2.5 py-2.5 text-sm bg-transparent focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      disabled={submitting}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.99 }}
                      className="w-full mt-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#103D2D] via-[#165940] to-[#1C7653] hover:from-[#0C3124] hover:to-[#186849] text-white text-sm font-bold shadow-[0_12px_28px_-8px_rgba(16,61,45,0.55)] transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        <>
                          Create Account
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </motion.button>
                  </form>

                  <p className="mt-5 text-center text-xs text-[#4A6157] dark:text-neutral-400">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                        const match = DEMO_ROLES.find((r) => r.role === selectedDemoRole);
                        if (match) {
                          setEmail(match.email);
                          setPassword('demo');
                        }
                      }}
                      className="font-bold text-[#1C7653] dark:text-emerald-400 hover:underline"
                    >
                      Sign in
                    </button>
                  </p>
                </motion.div>
              )}

              {/* FORGOT PASSWORD VIEW */}
              {mode === 'forgot' && (
                <motion.div
                  key="forgot"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setResetSent(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A6157] dark:text-neutral-400 hover:text-[#103D2D] dark:hover:text-white mb-4"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Sign In
                  </button>

                  <h2 className="text-2xl font-extrabold tracking-tight text-[#103D2D] dark:text-white">
                    Reset Password
                  </h2>
                  <p className="text-sm text-[#4A6157] dark:text-neutral-400 mt-1 mb-5">
                    Enter your PawTrack email and we will send recovery instructions.
                  </p>

                  {error && (
                    <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}

                  {resetSent ? (
                    <div className="p-4 rounded-xl bg-[#1C7653]/10 border border-[#1C7653]/25 flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#1C7653] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed">
                        <p className="font-bold text-[#103D2D] dark:text-white">
                          Recovery link prepared for {email}
                        </p>
                        <p className="text-[#4A6157] dark:text-neutral-300 mt-1">
                          In prototype mode, all pre-loaded demo accounts sign in with password{' '}
                          <span className="font-mono font-bold text-[#103D2D] dark:text-emerald-300">
                            demo
                          </span>
                          .
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleForgot} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#1E3B30] dark:text-neutral-300 mb-1.5">
                          Email address
                        </label>
                        <div className={inputWrapperClass('forgot-email')}>
                          <Mail className="h-4 w-4 ml-3.5 text-[#6A8177] shrink-0" />
                          <input
                            type="email"
                            required
                            value={email}
                            onFocus={() => setFocusedField('forgot-email')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@pawtrack.org"
                            className="w-full px-3 py-3 text-sm bg-transparent focus:outline-none"
                          />
                        </div>
                      </div>
                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.99 }}
                        className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#103D2D] to-[#1C7653] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer"
                      >
                        {submitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <KeyRound className="h-4 w-4" />
                        )}
                        Send Reset Instructions
                      </motion.button>
                    </form>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* COMPACT DEMO ROLE SELECTION: "Explore PawTrack Demo" */}
          <div className="bg-white/75 dark:bg-[#131F1B]/80 backdrop-blur-md rounded-2xl border border-[#103D2D]/10 dark:border-white/10 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#D96B27]" />
                <h3 className="text-xs font-bold text-[#103D2D] dark:text-white tracking-tight">
                  Explore PawTrack Demo
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCopyDemoPassword}
                className="inline-flex items-center gap-1.5 text-[11px] text-[#4A6157] dark:text-neutral-400 hover:text-[#103D2D] dark:hover:text-white transition-colors"
                title="Copy demo password"
              >
                <span>Demo password:</span>
                <span className="font-mono font-bold text-[#103D2D] dark:text-emerald-300">
                  demo
                </span>
                {copiedPwd ? (
                  <Check className="h-3 w-3 text-[#1C7653]" />
                ) : (
                  <Copy className="h-3 w-3 opacity-70" />
                )}
              </button>
            </div>

            {/* 6 Compact Selectable Role Tiles (Horizontally scrollable on small mobile, 3x2 grid on sm+) */}
            <div className="flex sm:grid sm:grid-cols-3 gap-2 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0 -mx-1 px-1">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedDemoRole === item.role;
                return (
                  <motion.button
                    key={item.role}
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSelectDemoRole(item.role, item.email)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all shrink-0 sm:shrink cursor-pointer ${
                      isSelected
                        ? 'bg-[#103D2D] text-white border-[#103D2D] shadow-sm'
                        : 'bg-[#F7F5EF]/80 dark:bg-white/[0.04] text-[#1E3B30] dark:text-neutral-200 border-[#103D2D]/10 dark:border-white/10 hover:border-[#1C7653]/60'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-[#F5B07E]' : 'text-[#1C7653] dark:text-emerald-400'
                      }`}
                    />
                    <span className="text-xs font-semibold whitespace-nowrap truncate">
                      {item.shortLabel}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* One-Click Launch Bar for Selected Demo Role */}
            <div className="mt-3 pt-3 border-t border-[#103D2D]/10 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-[#4A6157] dark:text-neutral-400 truncate">
                  Selected:{' '}
                  <span className="font-semibold text-[#103D2D] dark:text-white">
                    {selectedDemoRole}
                  </span>
                </p>
                <p className="text-[11px] font-mono text-[#6A8177] dark:text-neutral-500 truncate">
                  {DEMO_ROLES.find((r) => r.role === selectedDemoRole)?.email}
                </p>
              </div>
              <motion.button
                type="button"
                disabled={Boolean(launchingRole) || submitting}
                whileHover={{ x: 1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleQuickDemoLogin(selectedDemoRole)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E67E3B]/14 hover:bg-[#E67E3B]/22 text-[#B85316] dark:text-[#F5B07E] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {launchingRole ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Entering...
                  </>
                ) : (
                  <>
                    One-Click Login
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
