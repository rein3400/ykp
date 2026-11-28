'use client';
import { useEffect, useState } from 'react';
import type { NoteItem } from '@/data/marketing-preview';
import { STORAGE_KEYS, addNote, loadLocal, removeNote, saveLocal } from '@/lib/marketing-state';

export function NotesPanel() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    setNotes(loadLocal<NoteItem[]>(STORAGE_KEYS.notes, []));
  }, []);

  function persist(next: NoteItem[]) {
    setNotes(next);
    saveLocal(STORAGE_KEYS.notes, next);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    persist(addNote(notes, { id: `NOTE-${Date.now()}`, text: text.trim() }));
    setText('');
  }

  return (
    <section id="ngobrol-konten" aria-labelledby="ngobrol-title" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="ngobrol-title" className="text-lg font-bold text-ink">
          Ngobrol Konten
        </h2>
        <p className="mt-1 text-sm text-slate-600">Catatan ide dan diskusi konten tim.</p>
      </div>
      <form onSubmit={submit} className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <input
          aria-label="Catatan konten"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tulis ide atau catatan…"
          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#E01020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9c0b16]"
        >
          Kirim
        </button>
      </form>
      <ul className="space-y-2">
        {notes.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
            Belum ada catatan.
          </li>
        )}
        {notes.map((note) => (
          <li
            key={note.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700"
          >
            <span className="min-w-0 break-words">{note.text}</span>
            <button
              type="button"
              onClick={() => persist(removeNote(notes, note.id))}
              className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              Hapus
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
