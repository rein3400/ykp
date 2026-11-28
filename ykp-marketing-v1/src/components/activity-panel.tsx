'use client';
import { useEffect, useState } from 'react';
import type { ActivityItem } from '@/data/marketing-preview';
import { STORAGE_KEYS, addActivity, loadLocal, saveLocal } from '@/lib/marketing-state';

export function ActivityPanel() {
  const [entries, setEntries] = useState<ActivityItem[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    setEntries(loadLocal<ActivityItem[]>(STORAGE_KEYS.activity, []));
  }, []);

  function persist(next: ActivityItem[]) {
    setEntries(next);
    saveLocal(STORAGE_KEYS.activity, next);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    const at = new Date().toISOString().slice(0, 16).replace('T', ' ');
    persist(addActivity(entries, { id: `ACT-${Date.now()}`, text: text.trim(), at }));
    setText('');
  }

  return (
    <section id="log-aktivitas" aria-labelledby="log-title" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 id="log-title" className="text-lg font-bold text-ink">
            Log Aktivitas
          </h2>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => persist([])}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              Bersihkan
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-600">Catatan aktivitas tim marketing.</p>
      </div>
      <form onSubmit={submit} className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <input
          aria-label="Aktivitas baru"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Aktivitas baru…"
          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#E01020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9c0b16]"
        >
          Catat
        </button>
      </form>
      <ul className="space-y-1">
        {entries.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
            Belum ada aktivitas.
          </li>
        )}
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <span className="min-w-0 break-words">{entry.text}</span>
            <span className="shrink-0 text-[11px] text-slate-400">{entry.at}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
