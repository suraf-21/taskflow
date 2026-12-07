import { expect, test } from '@playwright/test';

test.describe('TaskFlow Full User Journey', () => {
  test.setTimeout(60_000);

  const uniqueId = Date.now();
  const userName = `E2E User ${uniqueId}`;
  const userEmail = `e2e-${uniqueId}@example.com`;
  const userPassword = 'Password123';
  const projectName = `E2E Project ${uniqueId}`;
  const taskTitle = `E2E Task ${uniqueId}`;

  test('registers, creates project and task, updates Kanban, verifies dashboard, deletes task, and logs out', async ({
    page,
    context,
  }) => {
    page.on('pageerror', (err) => {
      console.error('Uncaught page error:', err.message);
    });

    await context.clearCookies();

    // 1. Navigate to login, open registration form, and register an account
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Create one' }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible({
      timeout: 15_000,
    });

    await page.getByLabel('Full Name').fill(userName);
    await page.getByLabel('Email').fill(userEmail);
    await page.getByLabel('Password').fill(userPassword);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(`Welcome, ${userName}`)).toBeVisible();

    // 2. Log out and Log back in
    await page.getByRole('button', { name: new RegExp(userName) }).click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Email').fill(userEmail);
    await page.getByLabel('Password').fill(userPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    // 3. Create a project
    await page.getByRole('link', { name: 'Projects' }).first().click();
    await expect(page).toHaveURL(/\/projects$/);
    await page.getByRole('button', { name: 'Create Project' }).first().click();
    const projectDialog = page.getByRole('dialog');
    await projectDialog.getByLabel('Project Name').fill(projectName);
    await projectDialog.getByLabel('Description').fill('Automated Playwright test project');
    await projectDialog.getByRole('button', { name: 'Create Project' }).click();
    await expect(page.getByText(projectName)).toBeVisible();

    // 4. Create a task
    await page.getByRole('link', { name: 'Tasks' }).first().click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.getByRole('button', { name: 'Create Task' }).first().click();
    const taskDialog = page.getByRole('dialog');
    await taskDialog.getByLabel('Title').fill(taskTitle);
    await taskDialog.getByLabel('Project').selectOption({ label: projectName });
    await taskDialog.getByLabel('Priority').selectOption('HIGH');
    await taskDialog.getByRole('button', { name: 'Create Task' }).click();
    await expect(page.getByText(taskTitle)).toBeVisible();

    // 5 & 6. View Kanban board and update task status to DONE
    await page.getByRole('link', { name: 'Kanban Board' }).first().click();
    await expect(page).toHaveURL(/\/kanban$/);
    await expect(page.getByText(taskTitle)).toBeVisible();

    await page.getByLabel(`Move ${taskTitle} to column`).selectOption('DONE');
    const doneColumn = page.getByRole('region', { name: 'Done column' });
    await expect(doneColumn.getByText(taskTitle)).toBeVisible();

    // 7. View dashboard statistics
    await page.getByRole('link', { name: 'Dashboard' }).first().click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('100%').first()).toBeVisible();

    // 8. Delete the task
    await page.getByRole('link', { name: 'Tasks' }).first().click();
    await page.getByRole('button', { name: `Delete ${taskTitle}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText(taskTitle)).toHaveCount(0);

    // 9. Log out
    await page.getByRole('button', { name: new RegExp(userName) }).click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});