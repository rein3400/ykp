import type {
  ActivityItem,
  ContentPlan,
  ContentReference,
  MarketingSettings,
  MetaGuideItem,
  NoteItem,
  PlanStatus,
  Publication,
  PublicationStatus,
  TaskItem
} from '@/data/marketing-preview';

export const ALL_BRANDS = 'Semua';

export const STORAGE_KEYS = {
  brand: 'ykp-marketing:brand',
  guide: 'ykp-marketing:guide',
  plans: 'ykp-marketing:plans',
  tasks: 'ykp-marketing:tasks',
  notes: 'ykp-marketing:notes',
  activity: 'ykp-marketing:activity',
  publications: 'ykp-marketing:publications',
  settings: 'ykp-marketing:settings'
} as const;

export function filterReferences(refs: ContentReference[], brand: string): ContentReference[] {
  if (!brand || brand === ALL_BRANDS) return refs;
  return refs.filter((r) => r.brand === brand);
}

export function toggleDone(items: MetaGuideItem[], id: string): MetaGuideItem[] {
  return items.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
}

export function countDone(items: MetaGuideItem[]): number {
  return items.filter((item) => item.done).length;
}

export function filterPlans(plans: ContentPlan[], brand: string): ContentPlan[] {
  if (!brand || brand === ALL_BRANDS) return plans;
  return plans.filter((plan) => plan.brand === brand);
}

export function addPlan(plans: ContentPlan[], plan: ContentPlan): ContentPlan[] {
  return [...plans, plan];
}

export function removePlan(plans: ContentPlan[], id: string): ContentPlan[] {
  return plans.filter((plan) => plan.id !== id);
}

export function setPlanStatus(plans: ContentPlan[], id: string, status: PlanStatus): ContentPlan[] {
  return plans.map((plan) => (plan.id === id ? { ...plan, status } : plan));
}

export function addTask(tasks: TaskItem[], task: TaskItem): TaskItem[] {
  return [...tasks, task];
}

export function toggleTask(tasks: TaskItem[], id: string): TaskItem[] {
  return tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
}

export function removeTask(tasks: TaskItem[], id: string): TaskItem[] {
  return tasks.filter((task) => task.id !== id);
}

export function addNote(notes: NoteItem[], note: NoteItem): NoteItem[] {
  return [...notes, note];
}

export function removeNote(notes: NoteItem[], id: string): NoteItem[] {
  return notes.filter((note) => note.id !== id);
}

export function addActivity(list: ActivityItem[], entry: ActivityItem, cap = 50): ActivityItem[] {
  return [entry, ...list].slice(0, cap);
}

export function addPublication(pubs: Publication[], pub: Publication): Publication[] {
  return [...pubs, pub];
}

export function setPublicationStatus(
  pubs: Publication[],
  id: string,
  status: PublicationStatus
): Publication[] {
  return pubs.map((pub) => (pub.id === id ? { ...pub, status } : pub));
}

export function removePublication(pubs: Publication[], id: string): Publication[] {
  return pubs.filter((pub) => pub.id !== id);
}

export function mergeSettings(
  current: MarketingSettings,
  patch: Partial<MarketingSettings>
): MarketingSettings {
  return { ...current, ...patch };
}

export function plansByStatus(plans: ContentPlan[]): Record<PlanStatus, number> {
  const counts: Record<PlanStatus, number> = { Ide: 0, Draft: 0, Terjadwal: 0, Terbit: 0 };
  for (const plan of plans) counts[plan.status] += 1;
  return counts;
}

export function loadLocal<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveLocal<T>(key: string, value: T): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore unavailable storage
  }
}
