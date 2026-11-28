import { describe, it, expect } from 'vitest';
import {
  filterReferences,
  toggleDone,
  countDone,
  addPlan,
  removePlan,
  setPlanStatus,
  filterPlans,
  addTask,
  toggleTask,
  removeTask,
  addNote,
  removeNote,
  addActivity,
  addPublication,
  setPublicationStatus,
  removePublication,
  mergeSettings,
  plansByStatus,
  ALL_BRANDS
} from './marketing-state';
import { CONTENT_REFERENCES, META_GUIDE_ITEMS } from '@/data/marketing-preview';

describe('marketing state', () => {
  it('filters references by brand, shows all for the default', () => {
    expect(filterReferences(CONTENT_REFERENCES, ALL_BRANDS)).toHaveLength(
      CONTENT_REFERENCES.length
    );
    const sekar = filterReferences(CONTENT_REFERENCES, 'Sekar Pizza');
    expect(sekar.length).toBeGreaterThan(0);
    expect(sekar.every((r) => r.brand === 'Sekar Pizza')).toBe(true);
  });

  it('toggles a guide item without mutating the input', () => {
    const id = META_GUIDE_ITEMS[0].id;
    const before = META_GUIDE_ITEMS[0].done;
    const next = toggleDone(META_GUIDE_ITEMS, id);
    expect(next).not.toBe(META_GUIDE_ITEMS);
    expect(next.find((i) => i.id === id)!.done).toBe(!before);
    expect(META_GUIDE_ITEMS[0].done).toBe(before);
  });

  it('counts done items', () => {
    expect(countDone([{ ...META_GUIDE_ITEMS[0], done: true }])).toBe(1);
  });

  it('adds, updates, removes and filters plans immutably', () => {
    const base = {
      id: 'P1',
      title: 'A',
      brand: 'Sekar Pizza' as const,
      channel: 'IG',
      date: '2026-12-01',
      status: 'Ide' as const
    };
    const added = addPlan([], base);
    expect(added).toHaveLength(1);
    const updated = setPlanStatus(added, 'P1', 'Terbit');
    expect(updated[0].status).toBe('Terbit');
    expect(added[0].status).toBe('Ide');
    expect(removePlan(added, 'P1')).toHaveLength(0);
    expect(filterPlans(added, 'Sekar Pizza')).toHaveLength(1);
    expect(filterPlans(added, 'Suburbuns')).toHaveLength(0);
    expect(filterPlans(added, ALL_BRANDS)).toHaveLength(1);
  });

  it('handles tasks, notes, activity, publications and settings', () => {
    const tasks = addTask([], { id: 'T1', title: 'A', done: false });
    expect(tasks).toHaveLength(1);
    expect(toggleTask(tasks, 'T1')[0].done).toBe(true);
    expect(removeTask(tasks, 'T1')).toHaveLength(0);

    const notes = addNote([], { id: 'N1', text: 'hi' });
    expect(removeNote(notes, 'N1')).toHaveLength(0);

    const a1 = addActivity([], { id: 'A1', text: 'x', at: 'now' }, 2);
    const a2 = addActivity(a1, { id: 'A2', text: 'y', at: 'now' }, 2);
    const a3 = addActivity(a2, { id: 'A3', text: 'z', at: 'now' }, 2);
    expect(a3).toHaveLength(2);
    expect(a3[0].id).toBe('A3');

    const pubs = addPublication([], {
      id: 'PB1',
      title: 'T',
      channel: 'IG',
      date: '2026-12-01',
      status: 'Terjadwal'
    });
    expect(setPublicationStatus(pubs, 'PB1', 'Terbit')[0].status).toBe('Terbit');
    expect(removePublication(pubs, 'PB1')).toHaveLength(0);

    const settings = mergeSettings({ defaultChannel: 'IG', weeklyTarget: 3 }, { weeklyTarget: 5 });
    expect(settings.weeklyTarget).toBe(5);
    expect(settings.defaultChannel).toBe('IG');
  });

  it('counts plans by status', () => {
    const base = { title: 'x', brand: 'Funkydak' as const, channel: 'IG', date: '2026-12-01' };
    const counts = plansByStatus([
      { ...base, id: '1', status: 'Ide' },
      { ...base, id: '2', status: 'Ide' },
      { ...base, id: '3', status: 'Terbit' }
    ]);
    expect(counts.Ide).toBe(2);
    expect(counts.Terbit).toBe(1);
    expect(counts.Draft).toBe(0);
  });
});
