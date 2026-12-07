import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ProjectSummary } from '@/types';

const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Project name is required')
    .max(120, 'Project name must be 120 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be 1000 characters or fewer')
    .optional(),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Enter a valid hex color such as #2563EB'),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;

interface ProjectFormModalProps {
  open: boolean;
  initialProject?: ProjectSummary | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (values: ProjectFormValues) => void;
}

const COLOR_PRESETS = ['#2563EB', '#0D9488', '#D97706', '#DC2626', '#7C3AED'];

export function ProjectFormModal({
  open,
  initialProject,
  isSubmitting = false,
  onClose,
  onSubmit,
}: ProjectFormModalProps): React.JSX.Element | null {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      description: '',
      color: '#2563EB',
    },
  });

  const selectedColor = watch('color');

  useEffect(() => {
    if (open) {
      reset({
        name: initialProject?.name ?? '',
        description: initialProject?.description ?? '',
        color: initialProject?.color ?? '#2563EB',
      });
    }
  }, [open, initialProject, reset]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialProject ? 'Edit project' : 'Create project'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            {initialProject ? 'Edit Project' : 'Create Project'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close project modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <Input
            label="Project Name"
            placeholder="e.g., Campus Capstone"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="space-y-1.5">
            <label htmlFor="project-description" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="project-description"
              rows={3}
              placeholder="Optional summary of goals and deliverables"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              {...register('description')}
            />
            {errors.description ? (
              <p role="alert" className="text-xs text-red-600">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="project-color" className="block text-sm font-medium text-slate-700">
              Accent Color
            </label>
            <div className="flex items-center gap-2">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  onClick={() => setValue('color', hex, { shouldValidate: true })}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    selectedColor?.toUpperCase() === hex
                      ? 'border-slate-900 scale-110'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                id="project-color"
                type="text"
                aria-invalid={Boolean(errors.color)}
                className="ml-2 w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-800"
                {...register('color')}
              />
            </div>
            {errors.color ? (
              <p role="alert" className="text-xs text-red-600">
                {errors.color.message}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              {initialProject ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}