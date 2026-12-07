import { describe, expect, it } from 'vitest';
import {
  formatDate,
  getPriorityLabel,
  getStatusLabel,
  isTaskOverdue,
} from './utils';

describe('Frontend Utility Functions', () => {
  it('formats valid ISO dates and handles missing/invalid dates', () => {
    expect(formatDate(null)).toBe('No due date');
    expect(formatDate(undefined)).toBe('No due date');
    expect(formatDate('not-a-date')).toBe('Invalid date');
    expect(formatDate('2026-12-25T00:00:00.000Z')).toContain('2026');
  });

  it('detects overdue tasks accurately while ignoring DONE tasks', () => {
    expect(isTaskOverdue('2020-01-01T00:00:00.000Z', 'TODO')).toBe(true);
    expect(isTaskOverdue('2020-01-01T00:00:00.000Z', 'IN_PROGRESS')).toBe(true);
    expect(isTaskOverdue('2020-01-01T00:00:00.000Z', 'DONE')).toBe(false);
    expect(isTaskOverdue('2099-01-01T00:00:00.000Z', 'TODO')).toBe(false);
    expect(isTaskOverdue(null, 'TODO')).toBe(false);
  });

  it('returns human-readable status and priority labels', () => {
    expect(getStatusLabel('TODO')).toBe('To Do');
    expect(getStatusLabel('IN_PROGRESS')).toBe('In Progress');
    expect(getStatusLabel('DONE')).toBe('Done');

    expect(getPriorityLabel('LOW')).toBe('Low');
    expect(getPriorityLabel('MEDIUM')).toBe('Medium');
    expect(getPriorityLabel('HIGH')).toBe('High');
  });
});