import { dueStatus, toIsoDate } from './due-date';

describe('dueStatus', () => {
  const today = '2026-12-14';

  it('is none without a due date', () => {
    expect(dueStatus({ status: 'todo' }, today)).toBe('none');
  });

  it('is overdue when the date has passed and the task is not done', () => {
    expect(dueStatus({ status: 'in-progress', dueDate: '2026-12-13' }, today)).toBe('overdue');
  });

  it('is never overdue once the task is done', () => {
    expect(dueStatus({ status: 'done', dueDate: '2026-12-01' }, today)).toBe('done');
  });

  it('detects today and upcoming dates', () => {
    expect(dueStatus({ status: 'todo', dueDate: today }, today)).toBe('today');
    expect(dueStatus({ status: 'todo', dueDate: '2026-12-20' }, today)).toBe('upcoming');
  });

  it('formats dates in local time', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
