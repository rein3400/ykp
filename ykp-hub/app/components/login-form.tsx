"use client";
import { useState } from "react";
import { HubLogo, UserIcon, LockIcon } from "./icons";
import { isGoogleAuthEnabledClient, isPreviewModeClient } from "../lib/auth-flags";

interface Props {
  onLogin: (username: string, password: string) => Promise<void>;
}

const PREVIEW_ROLES = ["Owner", "Brand Manager", "Outlet Manager"];

export function LoginForm({ onLogin }: Props) {
  const [username, setUsername] = useState("owner");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const googleOn = isGoogleAuthEnabledClient();
  const showPreview = isPreviewModeClient();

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

  function revealForm() {
    setShowForm(true);
    requestAnimationFrame(() => document.getElementById("hub-username")?.focus());
  }

  async function handleGoogle() {
    setError(null);
    if (!googleOn) {
      // Google login is not provisioned yet — reveal the YKP account form.
      revealForm();
      return;
    }
    try {
      const r = await fetch("/api/auth/google", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      setError(j?.error?.message ?? "Google login belum tersedia");
    } catch {
      setError("Gagal menghubungi server");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/15 bg-white/5 pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-white/40 transition focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/20";

  return (
    <div className="relative min-h-screen overflow-hidden gradient-brand text-white animate-fade-in">
      {showPreview && (
        <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider ring-1 ring-white/25">
          <span className="inline-block h-2 w-2 rounded-full bg-white" />
          YKP HUB · PREVIEW · DATA SIMULASI
        </span>
      )}

      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-2">
        {/* Hero — white on the red canvas */}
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
            <h1 className="mt-4 text-5xl font-extrabold leading-[1.08]">
              SATU AKUN UNTUK RUANG KERJA YKP
            </h1>
            <p className="mt-6 max-w-sm text-base leading-7 text-white/85">
              Masuk dengan akun Google yang diberi akses, lalu konfirmasi dengan PIN untuk
              membuka modul sesuai peran.
            </p>
          </div>
          <p className="text-[11px] text-white/85">PT YKP Global Utama · Ruang kerja tim YKP</p>
        </div>

        {/* Black card on the right, red margin around it */}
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
            <p className="mt-1 text-xs text-white/75">{PREVIEW_ROLES.join(" · ")}</p>
          </div>

          <h2 className="mt-6 text-2xl font-extrabold leading-tight">SATU AKUN. RUANG KERJA YKP.</h2>
          <p className="mt-2 text-sm leading-6 text-white/70">
            Coba alur masuk melalui Google, lalu konfirmasi dengan PIN untuk membuka modul sesuai
            peran.
          </p>

          <button
            type="button"
            onClick={handleGoogle}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-ink shadow-sm transition hover:bg-white/90 focus-ring"
          >
            Simulasikan login Google ›
          </button>
          {!googleOn && (
            <p className="mt-2 text-[11px] text-white/60">
              Google login belum aktif — gunakan akun YKP.
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-100 animate-fade-in"
            >
              {error}
            </div>
          )}

          <div className="mt-6 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="text-xs font-medium text-white/70 underline-offset-4 transition hover:text-white hover:underline"
              aria-expanded={showForm}
            >
              {showForm ? "Sembunyikan akun YKP" : "Masuk dengan akun YKP"}
            </button>

            {showForm && (
              <form onSubmit={submit} className="mt-4 space-y-3 animate-fade-in">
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
