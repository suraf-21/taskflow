import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { disconnectDatabase, prisma } from '../src/config/database';

describe('Project Management and Ownership', () => {
  const app = createApp();
  const userAEmail = `proj-user-a-${Date.now()}@example.com`;
  const userBEmail = `proj-user-b-${Date.now()}@example.com`;
  const password = 'Password123';

  const agentA = request.agent(app);
  const agentB = request.agent(app);

  let createdProjectId = '';

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [userAEmail, userBEmail] } },
    });

    await agentA.post('/api/auth/register').send({
      name: 'User A',
      email: userAEmail,
      password,
    });

    await agentB.post('/api/auth/register').send({
      name: 'User B',
      email: userBEmail,
      password,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [userAEmail, userBEmail] } },
    });
    await disconnectDatabase();
  });

  it('rejects unauthenticated access to GET /api/projects', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });

  it('creates a project, lists it, and supports search', async () => {
    const createRes = await agentA.post('/api/projects').send({
      name: 'TaskFlow Launch',
      description: 'Core release planning',
      color: '#2563EB',
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.project.name).toBe('TaskFlow Launch');
    expect(createRes.body.data.project.completionPercentage).toBe(0);
    createdProjectId = createRes.body.data.project.id;

    const listRes = await agentA.get('/api/projects?search=Launch');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.projects.length).toBe(1);
    expect(listRes.body.data.projects[0].id).toBe(createdProjectId);
  });

  it('prevents another user from reading, updating, or deleting a project', async () => {
    const getRes = await agentB.get(`/api/projects/${createdProjectId}`);
    expect(getRes.status).toBe(403);

    const patchRes = await agentB.patch(`/api/projects/${createdProjectId}`).send({
      name: 'Hijacked Name',
    });
    expect(patchRes.status).toBe(403);

    const delRes = await agentB.delete(`/api/projects/${createdProjectId}`);
    expect(delRes.status).toBe(403);
  });

  it('updates a project and cascades deletion to related tasks', async () => {
    const patchRes = await agentA.patch(`/api/projects/${createdProjectId}`).send({
      name: 'TaskFlow v1 Launch',
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.project.name).toBe('TaskFlow v1 Launch');

    await prisma.task.create({
      data: {
        title: 'Task inside project to cascade',
        projectId: createdProjectId,
      },
    });

    const delRes = await agentA.delete(`/api/projects/${createdProjectId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deletedId).toBe(createdProjectId);

    const remainingTasks = await prisma.task.count({
      where: { projectId: createdProjectId },
    });
    expect(remainingTasks).toBe(0);
  });
});