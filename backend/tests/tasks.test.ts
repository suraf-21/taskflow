import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { disconnectDatabase, prisma } from '../src/config/database';

describe('Task Management, Filtering, and Ownership', () => {
  const app = createApp();
  const userAEmail = `task-user-a-${Date.now()}@example.com`;
  const userBEmail = `task-user-b-${Date.now()}@example.com`;
  const password = 'Password123';

  const agentA = request.agent(app);
  const agentB = request.agent(app);

  let projectAId = '';
  let projectBId = '';
  let createdTaskId = '';

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [userAEmail, userBEmail] } },
    });

    await agentA.post('/api/auth/register').send({
      name: 'Task User A',
      email: userAEmail,
      password,
    });

    await agentB.post('/api/auth/register').send({
      name: 'Task User B',
      email: userBEmail,
      password,
    });

    const projARes = await agentA.post('/api/projects').send({
      name: 'User A Project',
      color: '#2563EB',
    });
    projectAId = projARes.body.data.project.id;

    const projBRes = await agentB.post('/api/projects').send({
      name: 'User B Project',
      color: '#16A34A',
    });
    projectBId = projBRes.body.data.project.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [userAEmail, userBEmail] } },
    });
    await disconnectDatabase();
  });

  it('rejects unauthenticated access to GET /api/tasks', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });

  it('prevents creating a task under another user project', async () => {
    const res = await agentA.post('/api/tasks').send({
      title: 'Unauthorized Task',
      projectId: projectBId,
    });
    expect(res.status).toBe(403);
  });

  it('creates a task, lists with search/status/priority filters, updates, and deletes it', async () => {
    const createRes = await agentA.post('/api/tasks').send({
      title: 'Implement REST endpoints',
      description: 'Task CRUD with Zod validation',
      status: 'TODO',
      priority: 'HIGH',
      dueDate: '2026-12-20T00:00:00.000Z',
      projectId: projectAId,
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.task.title).toBe('Implement REST endpoints');
    expect(createRes.body.data.task.priority).toBe('HIGH');
    createdTaskId = createRes.body.data.task.id;

    const filterRes = await agentA.get(
      `/api/tasks?projectId=${projectAId}&status=TODO&priority=HIGH&search=REST`
    );
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.data.tasks.length).toBe(1);
    expect(filterRes.body.data.tasks[0].id).toBe(createdTaskId);

    const otherUserListRes = await agentB.get('/api/tasks');
    expect(otherUserListRes.status).toBe(200);
    expect(otherUserListRes.body.data.tasks.length).toBe(0);

    const patchRes = await agentA.patch(`/api/tasks/${createdTaskId}`).send({
      status: 'DONE',
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.task.status).toBe('DONE');

    const delRes = await agentA.delete(`/api/tasks/${createdTaskId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deletedId).toBe(createdTaskId);
  });
});