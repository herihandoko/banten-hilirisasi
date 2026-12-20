import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import {
  authenticateDemoUser,
  DEMO_ACCOUNTS,
  type AuthUser,
  type DemoAccount,
} from '@/services/authStore';
import { PemprovLogo } from '@/components/PemprovLogo';
import { BantenLandmarkArt } from '@/components/BantenLandmarkArt';

interface LoginViewProps {
  onLogin: (user: AuthUser, rememberMe: boolean) => void;
  accounts?: DemoAccount[];
  isDark: boolean;
  onToggleTheme: () => void;
}

export function LoginView({
  onLogin,
  accounts = DEMO_ACCOUNTS,
  isDark,
  onToggleTheme,
}: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    window.setTimeout(() => {
      const result = authenticateDemoUser(email, password, accounts);
      if (result.error || !result.user) {
        setError(result.error ?? 'Gagal masuk ke sistem.');
        setIsSubmitting(false);
        return;
      }
      onLogin(result.user, rememberMe);
    }, 320);
  };

  const handleQuickFill = (account: DemoAccount) => {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FB] bg-grid-subtle text-slate-900 dark:bg-[#060E1A] dark:text-slate-100 lg:grid lg:grid-cols-12">
      {/* Left Brand Showcase Panel */}
      <aside className="sidebar-surface relative hidden flex-col justify-between overflow-hidden border-r border-slate-800/40 text-slate-100 lg:col-span-5 lg:flex">
        {/* Delicate sweeping coastal contour lines (no squares/grid) */}
        <svg
          viewBox="0 0 600 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full select-none"
          aria-hidden="true"
        >
          <path
            d="M-80 180C80 110 210 240 370 165C500 105 580 155 680 115"
            stroke="#9CC2B8"
            strokeOpacity="0.09"
            strokeWidth="1"
          />
          <path
            d="M-80 235C95 165 235 290 395 220C520 165 595 210 680 175"
            stroke="#CBD5E1"
            strokeOpacity="0.065"
            strokeWidth="0.9"
          />
          <path
            d="M-80 295C110 225 255 340 420 275C540 225 605 265 680 235"
            stroke="#CBD5E1"
            strokeOpacity="0.045"
            strokeWidth="0.85"
          />
          <path
            d="M-60 540C140 470 290 600 470 520C570 475 630 500 690 480"
            stroke="#9CC2B8"
            strokeOpacity="0.065"
            strokeWidth="0.9"
          />
        </svg>
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#071522] to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 px-10 pt-10">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <PemprovLogo className="h-11 w-11 shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-lg font-bold leading-tight tracking-tight text-white">
                Hilirisasi Banten
              </div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#34D399]">
                Portal Multi-Sektor
              </div>
            </div>
          </div>

          <div className="mt-14 max-w-md space-y-4">
            <h1 className="font-display text-3xl font-bold leading-[1.2] tracking-tight text-white xl:text-[34px] [text-wrap:balance]">
              Portal Hilirisasi Provinsi Banten
            </h1>
            <p className="text-sm leading-relaxed text-slate-300/85">
              Satu pintu pemantauan potensi komoditas unggulan, rantai pengolahan, industri hilir, dan nilai tambah ekonomi lintas sektor di delapan kabupaten/kota Provinsi Banten.
            </p>
          </div>

          {/* Quiet Executive Summary Metrics */}
          <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/[0.12] pt-6">
            <div>
              <div className="font-mono-num text-xl font-bold text-[#34D399]">6</div>
              <div className="mt-0.5 text-[11px] text-slate-300/75">Sektor Strategis</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-bold text-white">8</div>
              <div className="mt-0.5 text-[11px] text-slate-300/75">Kabupaten / Kota</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-bold text-white">PoC</div>
              <div className="mt-0.5 text-[11px] text-slate-300/75">Data Simulasi</div>
            </div>
          </div>
        </div>

        {/* Bottom Landmark Artwork (preserved) */}
        <div className="relative z-10 mt-8 overflow-hidden">
          <BantenLandmarkArt className="block w-full max-h-[210px] select-none pointer-events-none" />
          <div className="px-10 pb-5 pt-2 text-[11px] font-medium tracking-wide text-slate-300/70">
            © 2026 Pemerintah Provinsi Banten
          </div>
        </div>
      </aside>

      {/* Right Authentication Form Panel */}
      <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        {/* Top-Right Theme Toggle */}
        <div className="absolute top-5 right-5 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 px-3 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span className="hidden sm:inline">Mode Terang</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#0F2942]" aria-hidden="true" />
                <span className="hidden sm:inline">Mode Gelap</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile Brand Header */}
        <div className="mb-7 flex items-center gap-3 lg:hidden">
          <PemprovLogo className="h-10 w-10 shrink-0" />
          <div>
            <div className="font-display text-base font-bold leading-tight text-[#0F2942] dark:text-white">
              Hilirisasi Banten
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400">
              Portal Multi-Sektor
            </div>
          </div>
        </div>

        <div className="w-full max-w-[424px]">
          <div className="overflow-hidden rounded-xl border border-slate-200/95 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-[#0D1827]">
            <div className="p-7 sm:p-8">
            <div className="mb-6 border-b border-slate-100 pb-5 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] text-[#0B6E52] dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Akses Sistem Eksekutif</span>
              </div>
              <h2 className="mt-1.5 font-display text-[22px] font-semibold tracking-tight text-[#0B1E30] dark:text-white">
                Masuk ke Portal
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Silakan masuk menggunakan akun kedinasan simulasi untuk mengakses dashboard lintas sektor.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Email Kedinasan
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@bantenprov.go.id"
                    className="h-10 w-full rounded-lg border border-slate-300/85 bg-white pl-9.5 pr-3 text-sm text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)] placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-[#0B6E52] focus:outline-none focus:ring-2 focus:ring-[#0B6E52]/15 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="h-10 w-full rounded-lg border border-slate-300/85 bg-white pl-9.5 pr-10 text-sm text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)] placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-[#0B6E52] focus:outline-none focus:ring-2 focus:ring-[#0B6E52]/15 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-emerald-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0B6E52] cursor-pointer"
                  />
                  <span>Ingat sesi saya</span>
                </label>
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  Mode Simulasi
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0B6E52] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#095C44] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E52]/50 disabled:opacity-70 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Portal</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Fill Demo Accounts */}
            <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-800">
              <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                Akun Demo (Klik untuk mengisi)
              </div>
              <div className="space-y-2">
                {accounts.map((acc) => {
                  const selected = email.trim().toLowerCase() === acc.email.toLowerCase();
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => handleQuickFill(acc)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0B6E52]/70 bg-[#0B6E52]/[0.06] dark:border-emerald-600/70 dark:bg-emerald-950/30'
                          : 'border-slate-200/90 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-slate-700 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {acc.roleLabel}
                        </div>
                        <div className="truncate font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                          {acc.email}
                        </div>
                        <div className="truncate text-[10px] font-medium text-emerald-700/90 dark:text-emerald-400/90">
                          {acc.accessSummary}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono-num text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                        {acc.password}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            </div>
          </div>

          <p className="mt-5 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Prototype autentikasi lokal untuk demonstrasi Portal Hilirisasi Provinsi Banten.
          </p>
        </div>
      </main>
    </div>
  );
}
