'use client';
import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, type MarketingSettings } from '@/data/marketing-preview';
import { STORAGE_KEYS, loadLocal, saveLocal } from '@/lib/marketing-state';

export function SettingsPanel() {
  const [settings, setSettings] = useState<MarketingSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSettings(loadLocal<MarketingSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS));
  }, []);

  function save(event: React.FormEvent) {
    event.preventDefault();
    saveLocal(STORAGE_KEYS.settings, settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <section id="pengaturan" aria-labelledby="pengaturan-title" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="pengaturan-title" className="text-lg font-bold text-ink">
          Pengaturan
        </h2>
        <p className="mt-1 text-sm text-slate-600">Preferensi default tim marketing.</p>
      </div>
      <form
        onSubmit={save}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2"
      >
        <label className="text-sm text-slate-700">
          Kanal default
          <input
            aria-label="Kanal default"
            value={settings.defaultChannel}
            onChange={(e) => setSettings({ ...settings, defaultChannel: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm text-slate-700">
          Target posting / minggu
          <input
            aria-label="Target posting"
            type="number"
            min={1}
            value={settings.weeklyTarget}
            onChange={(e) => setSettings({ ...settings, weeklyTarget: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-[#E01020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9c0b16]"
          >
            Simpan pengaturan
          </button>
          {saved && <span className="text-xs text-green-700">Tersimpan.</span>}
        </div>
      </form>
    </section>
  );
}
