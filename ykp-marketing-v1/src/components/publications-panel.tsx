'use client';
import { useEffect, useState } from 'react';
import {
  PUBLICATION_STATUSES,
  type Publication,
  type PublicationStatus
} from '@/data/marketing-preview';
import {
  STORAGE_KEYS,
  addPublication,
  loadLocal,
  removePublication,
  saveLocal,
  setPublicationStatus
} from '@/lib/marketing-state';

export function PublicationsPanel() {
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [title, setTitle] = useState('');
  const [channel, setChannel] = useState('Instagram');
  const [date, setDate] = useState('');

  useEffect(() => {
    setPubs(loadLocal<Publication[]>(STORAGE_KEYS.publications, []));
  }, []);

  function persist(next: Publication[]) {
    setPubs(next);
    saveLocal(STORAGE_KEYS.publications, next);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    persist(
      addPublication(pubs, {
        id: `PUB-${Date.now()}`,
        title: title.trim(),
        channel: channel.trim() || 'Instagram',
        date,
        status: 'Terjadwal'
      })
    );
    setTitle('');
    setDate('');
  }

  return (
    <section id="publikasi" aria-labelledby="publikasi-title" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="publikasi-title" className="text-lg font-bold text-ink">
          Publikasi
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Antrean publikasi konten. Tandai terbit setelah diposting.
        </p>
      </div>
      <form
        onSubmit={submit}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <input
          aria-label="Judul publikasi"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Judul publikasi"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          required
        />
        <input
          aria-label="Kanal publikasi"
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          placeholder="Kanal"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          aria-label="Tanggal publikasi"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="justify-self-start rounded-lg bg-[#E01020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9c0b16] sm:col-span-4"
        >
          Tambah publikasi
        </button>
      </form>
      <div className="space-y-2">
        {pubs.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            Belum ada publikasi.
          </p>
        )}
        {pubs.map((pub) => (
          <div
            key={pub.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
          >
            <div className="min-w-0">
              <p className="font-semibold text-slate-800">{pub.title}</p>
              <p className="text-xs text-slate-500">
                {pub.channel}
                {pub.date ? ` · ${pub.date}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label={`Status publikasi ${pub.title}`}
                value={pub.status}
                onChange={(e) =>
                  persist(setPublicationStatus(pubs, pub.id, e.target.value as PublicationStatus))
                }
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
              >
                {PUBLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => persist(removePublication(pubs, pub.id))}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
