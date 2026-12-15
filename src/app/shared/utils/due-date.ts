import { TreatmentTask as Task } from '../models/treatment-task';

export type DueStatus = 'none' | 'done' | 'overdue' | 'today' | 'upcoming';

/** Formats a Date as a local 'YYYY-MM-DD' string (no time zone shift, unlike toISOString). */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

/**
 * Deadline status of a task. A task is overdue when its due date is before today
 * and it is not done. 'YYYY-MM-DD' strings compare correctly as plain strings.
 */
export function dueStatus(task: Pick<Task, 'dueDate' | 'status'>, today = todayIso()): DueStatus {
  if (!task.dueDate) return 'none';
  if (task.status === 'done') return 'done';
  if (task.dueDate < today) return 'overdue';
  if (task.dueDate === today) return 'today';
  return 'upcoming';
}
