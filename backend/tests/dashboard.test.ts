import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { disconnectDatabase, prisma } from '../src/config/database';

describe('Dashboard Aggregations and Kanban Status Transitions', () => {
  const app = createApp();
  const userEmail = `dash-user-${Date.now()}@example.com`;
  const password = 'Password123';
  const agent = request.agent(app);

  let projectId = '';
  let task1Id = '';
  let task2Id = '';

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: userEmail },
    });

    await agent.post('/api/auth/register').send({
      name: 'Dashboard User',
      email: userEmail,
      password,
    });

    const projRes = await agent.post('/api/projects').send({
      name: 'Sprint 5 Project',
      description: 'Dashboard and Kanban verification',
      color: '#2563EB',
    });
    projectId = projRes.body.data.project.id;

    const t1 = await agent.post('/api/tasks').send({
      title: 'Task One',
      status: 'TODO',
      priority: 'HIGH',
      dueDate: '2020-01-01T00:00:00.000Z',
      projectId,
    });
    task1Id = t1.body.data.task.id;

    const t2 = await agent.post('/api/tasks').send({
      title: 'Task Two',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      dueDate: '2027-06-01T00:00:00.000Z',
      projectId,
    });
    task2Id = t2.body.data.task.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: userEmail },
    });
    await disconnectDatabase();
  });

  it('rejects unauthenticated access to dashboard endpoints', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.status).toBe(401);
  });

  it('computes accurate database-backed stats, recent projects, and upcoming tasks', async () => {
    const statsRes = await agent.get('/api/dashboard/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.stats.totalProjects).toBe(1);
    expect(statsRes.body.data.stats.totalTasks).toBe(2);
    expect(statsRes.body.data.stats.pendingTasks).toBe(1);
    expect(statsRes.body.data.stats.inProgressTasks).toBe(1);
    expect(statsRes.body.data.stats.completedTasks).toBe(0);
    expect(statsRes.body.data.stats.overdueTasks).toBe(1);
    expect(statsRes.body.data.stats.completionPercentage).toBe(0);

    const recentRes = await agent.get('/api/dashboard/recent-projects?limit=5');
    expect(recentRes.status).toBe(200);
    expect(recentRes.body.data.projects.length).toBe(1);
    expect(recentRes.body.data.projects[0].id).toBe(projectId);

    const upcomingRes = await agent.get('/api/dashboard/upcoming-tasks?limit=5');
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.data.tasks.length).toBe(2);
    expect(upcomingRes.body.data.tasks[0].id).toBe(task1Id);
  });

  it('persists Kanban column moves via PATCH /api/tasks/:id and updates stats', async () => {
    const moveRes = await agent.patch(`/api/tasks/${task1Id}`).send({
      status: 'DONE',
    });
    expect(moveRes.status).toBe(200);
    expect(moveRes.body.data.task.status).toBe('DONE');

    const moveInProgressRes = await agent.patch(`/api/tasks/${task2Id}`).send({
      status: 'TODO',
    });
    expect(moveInProgressRes.status).toBe(200);
    expect(moveInProgressRes.body.data.task.status).toBe('TODO');

    const updatedStatsRes = await agent.get('/api/dashboard/stats');
    expect(updatedStatsRes.status).toBe(200);
    expect(updatedStatsRes.body.data.stats.completedTasks).toBe(1);
    expect(updatedStatsRes.body.data.stats.completionPercentage).toBe(50);
  });
});