"use client";
import { useState } from "react";
import { HubLogo, UserIcon, LockIcon } from "./icons";

interface Props {
  onLogin: (username: string, password: string) => Promise<void>;
}

const ROLES = ["Owner", "Brand Manager", "Outlet Manager"];

export function LoginForm({ onLogin }: Props) {
  const [username, setUsername] = useState("owner");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onLogin(username, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login gagal");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/15 bg-white/5 pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-white/40 transition focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/20";

  return (
    <div className="relative min-h-screen overflow-hidden gradient-brand text-white animate-fade-in">
      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-2">
        <div className="hidden flex-col justify-between self-stretch py-8 md:flex">
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <HubLogo className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold tracking-wide">YKP HUB</span>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-white/90">
              Orkestrasi · Manajemen
            </p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight">
              SATU AKUN UNTUK RUANG KERJA YKP
            </h1>
            <p className="mt-6 max-w-sm text-sm leading-6 text-white/85">
              Masuk untuk mengakses ruang kerja YKP dan modul sesuai peran Anda.
            </p>
          </div>
          <p className="text-[11px] text-white/85">PT YKP Global Utama · Ruang kerja tim YKP</p>
        </div>

        <div className="w-full max-w-lg justify-self-end rounded-3xl bg-ink p-8 text-white shadow-2xl shadow-black/40 ring-1 ring-white/10 animate-slide-up md:p-10">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
            <span className="rounded-full bg-white px-2.5 py-1 text-ink">01 Akun Google</span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-white/60 ring-1 ring-white/15">
              02 PIN
            </span>
          </div>

          <div className="mt-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">
              Akun terdaftar / peran tim
            </p>
            <p className="mt-1 text-xs text-white/75">{ROLES.join(" · ")}</p>
          </div>

          <h2 className="mt-6 text-2xl font-extrabold leading-tight">SATU AKUN. RUANG KERJA YKP.</h2>
          <p className="mt-2 text-sm leading-6 text-white/70">
            Masuk dengan akun yang diberikan akses untuk membuka modul sesuai peran.
          </p>

          <button
            type="button"
            onClick={() => document.getElementById("hub-username")?.focus()}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-ink shadow-sm transition hover:bg-white/90 focus-ring"
          >
            Simulasikan login Google ›
          </button>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-white/75">
            <span className="h-px flex-1 bg-white/15" />
            atau akun YKP
            <span className="h-px flex-1 bg-white/15" />
          </div>

          <form onSubmit={submit} className="space-y-3">
            <label htmlFor="hub-username" className="block text-sm">
              <span className="text-white/70">Username</span>
              <div className="relative mt-1.5">
                <UserIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="hub-username"
                  className={inputClass}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </label>

            <label htmlFor="hub-password" className="block text-sm">
              <span className="text-white/70">Password</span>
              <div className="relative mt-1.5">
                <LockIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="hub-password"
                  type="password"
                  className={inputClass}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-100 animate-fade-in"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !username.trim() || !password}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-3 py-3 text-sm font-semibold text-white shadow-md transition hover:brightness-110 focus-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Memverifikasi…
                </>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <p className="mt-4 text-[11px] text-white/50">
            Default: <span className="text-white/70">owner</span> /{" "}
            <span className="text-white/70">owner123</span> — ganti sebelum produksi.
          </p>
        </div>
      </div>
    </div>
  );
}
