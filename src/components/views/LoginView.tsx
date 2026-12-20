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
      <aside className="sidebar-surface relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.06] text-slate-100 lg:col-span-5 lg:flex">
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
            <h1 className="font-display text-3xl font-bold leading-[1.2] tracking-tight text-white xl:text-[34px]">
              Portal Hilirisasi Provinsi Banten
            </h1>
            <p className="text-sm leading-relaxed text-slate-300/85">
              Satu pintu pemantauan potensi komoditas unggulan, rantai pengolahan, industri hilir, dan nilai tambah ekonomi lintas sektor di delapan kabupaten/kota Provinsi Banten.
            </p>
          </div>

          {/* Quiet Executive Summary Metrics */}
          <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/[0.1] pt-6">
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

        {/* Bottom Landmark Artwork */}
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

        <div className="w-full max-w-[430px]">
          <div className="rounded-2xl border border-slate-200/85 bg-white p-7 shadow-[0_18px_50px_-24px_rgba(11,33,53,0.22)] dark:border-slate-800 dark:bg-[#0B1728] sm:p-8">
            <div className="mb-6">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Akses Sistem Eksekutif</span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0F2942] dark:text-white">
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
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9.5 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#00A870] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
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
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#00A870] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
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
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#00A870] cursor-pointer"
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
                className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#00A870] px-4 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,168,112,0.7)] transition-all hover:bg-[#009462] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:opacity-70 cursor-pointer"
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
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-500/70 bg-emerald-50/70 dark:border-emerald-600/70 dark:bg-emerald-950/35'
                          : 'border-slate-200/80 bg-slate-50/60 hover:border-emerald-400/60 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-emerald-700/60 dark:hover:bg-slate-800/60'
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

          <p className="mt-5 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Prototype autentikasi lokal untuk demonstrasi Portal Hilirisasi Provinsi Banten.
          </p>
        </div>
      </main>
    </div>
  );
}
