'use client';
import { useEffect, useState } from 'react';
import type { TaskItem } from '@/data/marketing-preview';
import {
  STORAGE_KEYS,
  addTask,
  loadLocal,
  removeTask,
  saveLocal,
  toggleTask
} from '@/lib/marketing-state';

export function TasksPanel() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [title, setTitle] = useState('');

  useEffect(() => {
    setTasks(loadLocal<TaskItem[]>(STORAGE_KEYS.tasks, []));
  }, []);

  function persist(next: TaskItem[]) {
    setTasks(next);
    saveLocal(STORAGE_KEYS.tasks, next);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    persist(addTask(tasks, { id: `TASK-${Date.now()}`, title: title.trim(), done: false }));
    setTitle('');
  }

  const done = tasks.filter((t) => t.done).length;

  return (
    <section id="tugas-konten" aria-labelledby="tugas-konten-title" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="tugas-konten-title" className="text-lg font-bold text-ink">
          Tugas Konten
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Checklist tugas produksi konten. {done}/{tasks.length} selesai.
        </p>
      </div>
      <form
        onSubmit={submit}
        className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
      >
        <input
          aria-label="Tugas baru"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tugas baru…"
          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#E01020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9c0b16]"
        >
          Tambah
        </button>
      </form>
      <ul className="space-y-2">
        {tasks.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
            Belum ada tugas.
          </li>
        )}
        {tasks.map((task) => (
          <li
            key={task.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
          >
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => persist(toggleTask(tasks, task.id))}
                className="h-4 w-4 accent-[#E01020]"
              />
              <span
                className={task.done ? 'text-sm text-slate-400 line-through' : 'text-sm text-slate-700'}
              >
                {task.title}
              </span>
            </label>
            <button
              type="button"
              onClick={() => persist(removeTask(tasks, task.id))}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              Hapus
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
