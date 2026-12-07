import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectFormModal, ProjectFormValues } from '@/components/projects/ProjectFormModal';
import { Button } from '@/components/ui/Button';
import { extractApiErrorMessage } from '@/lib/api';
import { projectService } from '@/services/project.service';
import { ProjectSummary } from '@/types';

interface ProjectsPageProps {
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

export function ProjectsPage({ onNotify }: ProjectsPageProps): React.JSX.Element {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectSummary | null>(null);
  const [deletingProject, setDeletingProject] = useState<ProjectSummary | null>(null);

  const projectsQuery = useQuery({
    queryKey: ['projects', { search }],
    queryFn: () =>
      projectService.list({
        search: search.trim() || undefined,
        page: 1,
        limit: 30,
      }),
  });

  const invalidateProjectQueries = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['projects'] }),
      qc.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (values: ProjectFormValues) =>
      projectService.create({
        name: values.name,
        description: values.description ? values.description : null,
        color: values.color,
      }),
    onSuccess: async () => {
      await invalidateProjectQueries();
      setModalOpen(false);
      onNotify?.('success', 'Project created');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to create project'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: ProjectFormValues }) =>
      projectService.update(id, {
        name: values.name,
        description: values.description ? values.description : null,
        color: values.color,
      }),
    onSuccess: async () => {
      await invalidateProjectQueries();
      setModalOpen(false);
      setEditingProject(null);
      onNotify?.('success', 'Project updated');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to update project'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectService.remove(id),
    onSuccess: async () => {
      await Promise.all([
        invalidateProjectQueries(),
        qc.invalidateQueries({ queryKey: ['tasks'] }),
      ]);
      setDeletingProject(null);
      onNotify?.('success', 'Project deleted');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to delete project'));
    },
  });

  const projects = projectsQuery.data?.projects ?? [];
  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const handleOpenCreate = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (project: ProjectSummary) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleFormSubmit = (values: ProjectFormValues) => {
    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, values });
    } else {
      createMutation.mutate(values);
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingProject) return;
    deleteMutation.mutate(deletingProject.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Projects</h2>
          <p className="text-sm text-slate-500">
            Create and manage projects and monitor task completion progress.
          </p>
        </div>

        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          Create Project
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects..."
          aria-label="Search projects"
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        />
      </div>

      {projectsQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3"
        >
          <span>{extractApiErrorMessage(projectsQuery.error, 'Could not load projects')}</span>
          <Button variant="outline" size="sm" onClick={() => void projectsQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      {projectsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description={
            search
              ? 'No projects match your current search filter.'
              : 'Get started by creating your first project.'
          }
          actionLabel="Create Project"
          onAction={handleOpenCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={handleOpenEdit}
              onDelete={(proj) => setDeletingProject(proj)}
            />
          ))}
        </div>
      )}

      <ProjectFormModal
        open={modalOpen}
        initialProject={editingProject}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        title="Delete Project?"
        description={`Deleting "${deletingProject?.name ?? 'this project'}" will also permanently delete all tasks inside it.`}
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingProject(null)}
      />
    </div>
  );
}