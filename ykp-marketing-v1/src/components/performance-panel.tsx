'use client';
import { useEffect, useState } from 'react';
import {
  INITIAL_PLANS,
  META_GUIDE_ITEMS,
  type ContentPlan,
  type TaskItem
} from '@/data/marketing-preview';
import { STORAGE_KEYS, loadLocal, plansByStatus } from '@/lib/marketing-state';

export function PerformancePanel() {
  const [plans, setPlans] = useState<ContentPlan[]>(INITIAL_PLANS);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [guideDone, setGuideDone] = useState(0);
  const [pubsCount, setPubsCount] = useState(0);

  useEffect(() => {
    setPlans(loadLocal<ContentPlan[]>(STORAGE_KEYS.plans, INITIAL_PLANS));
    setTasks(loadLocal<TaskItem[]>(STORAGE_KEYS.tasks, []));
    const guide = loadLocal<Record<string, boolean>>(STORAGE_KEYS.guide, {});
    setGuideDone(Object.values(guide).filter(Boolean).length);
    const pubs = loadLocal<unknown[]>(STORAGE_KEYS.publications, []);
    setPubsCount(pubs.length);
  }, []);

  const counts = plansByStatus(plans);
  const tasksDone = tasks.filter((t) => t.done).length;

  const cards = [
    { label: 'Rencana konten', value: String(plans.length) },
    { label: 'Terjadwal', value: String(counts.Terjadwal) },
    { label: 'Terbit', value: String(counts.Terbit) },
    { label: 'Tugas selesai', value: `${tasksDone}/${tasks.length}` },
    { label: 'Panduan ditinjau', value: `${guideDone}/${META_GUIDE_ITEMS.length}` },
    { label: 'Publikasi', value: String(pubsCount) }
  ];

  return (
    <section id="performa-hasil" aria-labelledby="performa-title" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="performa-title" className="text-lg font-bold text-ink">
          Performa &amp; Hasil
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ringkasan aktivitas dari data yang tersimpan di perangkat ini.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-ink">{card.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
