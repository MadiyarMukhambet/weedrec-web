export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

/** A planned weed-control action on a field, e.g. "Spray Clodin 0.4 L/ha against wild oat". */
export interface TreatmentTask {
  id: string;
  fieldId: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Optional deadline as a local date, 'YYYY-MM-DD'. */
  dueDate?: string;
}

/** Fields the user fills in when creating a task. */
export type NewTreatmentTask = Pick<TreatmentTask, 'title' | 'priority' | 'dueDate'>;

export const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'Planned' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];
