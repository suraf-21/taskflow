import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../src/modules/auth/auth.schema';
import { createProjectSchema, updateProjectSchema } from '../src/modules/projects/project.schema';
import { createTaskSchema, listTasksQuerySchema } from '../src/modules/tasks/task.schema';
import { ApiError } from '../src/utils/ApiError';

describe('Backend Unit Tests — Schemas and ApiError', () => {
  it('validates strong registration inputs and rejects weak passwords', () => {
    const valid = registerSchema.safeParse({
      name: 'Surafel',
      email: 'SURAFEL@Example.com',
      password: 'Password123',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe('surafel@example.com');
    }

    const weakPassword = registerSchema.safeParse({
      name: 'Surafel',
      email: 'surafel@example.com',
      password: 'short',
    });
    expect(weakPassword.success).toBe(false);

    const invalidLogin = loginSchema.safeParse({
      email: 'not-an-email',
      password: '',
    });
    expect(invalidLogin.success).toBe(false);
  });

  it('validates project hex colors and rejects empty update payloads', () => {
    const badColor = createProjectSchema.safeParse({
      name: 'Design System',
      color: 'blue',
    });
    expect(badColor.success).toBe(false);

    const emptyPatch = updateProjectSchema.safeParse({});
    expect(emptyPatch.success).toBe(false);
  });

  it('applies default task status/priority and coerces list query pagination', () => {
    const validProjectId = '11111111-1111-4111-8111-111111111111';
    const taskParsed = createTaskSchema.parse({
      title: 'Write unit tests',
      projectId: validProjectId,
    });
    expect(taskParsed.status).toBe('TODO');
    expect(taskParsed.priority).toBe('MEDIUM');

    const queryParsed = listTasksQuerySchema.parse({
      page: '2',
      limit: '15',
      status: 'IN_PROGRESS',
    });
    expect(queryParsed.page).toBe(2);
    expect(queryParsed.limit).toBe(15);
    expect(queryParsed.status).toBe('IN_PROGRESS');
  });

  it('constructs structured ApiError instances with expected HTTP status codes', () => {
    const badReq = ApiError.badRequest('Invalid input', { field: ['Required'] });
    expect(badReq.statusCode).toBe(400);
    expect(badReq.code).toBe('BAD_REQUEST');

    const forbidden = ApiError.forbidden();
    expect(forbidden.statusCode).toBe(403);
    expect(forbidden.code).toBe('FORBIDDEN');
  });
});