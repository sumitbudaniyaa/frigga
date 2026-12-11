import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import type {
  Application,
  CreateApplicationPayload,
  UpdateApplicationPayload,
} from '../../../api/applications';
import { getErrorMessage } from '../../../api/client';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  Input,
  Select,
  Skeleton,
  Textarea,
  useToast,
} from '../../../components/ui';
import {
  useApplication,
  useCreateApplication,
  useUpdateApplication,
} from '../../../hooks/useApplications';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { STATUSES, STATUS_META } from '../../../lib/constants';
import { toDateInputValue } from '../../../lib/format';
import { applyServerErrors } from '../../../lib/formErrors';
import { applicationFormSchema, type ApplicationFormValues } from '../application.schema';
import styles from './ApplicationFormPage.module.css';

const APPLICATION_FIELDS = new Set<keyof ApplicationFormValues>([
  'company',
  'role',
  'location',
  'jobUrl',
  'source',
  'salary',
  'status',
  'appliedDate',
  'followUpDate',
  'notes',
]);

const EMPTY_VALUES: ApplicationFormValues = {
  company: '',
  role: '',
  location: '',
  jobUrl: '',
  source: '',
  salary: '',
  status: 'wishlist',
  appliedDate: '',
  followUpDate: '',
  notes: '',
};

function toFormValues(app: Application): ApplicationFormValues {
  return {
    company: app.company,
    role: app.role,
    location: app.location ?? '',
    jobUrl: app.jobUrl ?? '',
    source: app.source ?? '',
    salary: app.salary ?? '',
    status: app.status,
    appliedDate: toDateInputValue(app.appliedDate),
    followUpDate: toDateInputValue(app.followUpDate),
    notes: app.notes ?? '',
  };
}

function toCreatePayload(values: ApplicationFormValues): CreateApplicationPayload {
  return {
    company: values.company,
    role: values.role,
    status: values.status,
    ...(values.location ? { location: values.location } : {}),
    ...(values.jobUrl ? { jobUrl: values.jobUrl } : {}),
    ...(values.source ? { source: values.source } : {}),
    ...(values.salary ? { salary: values.salary } : {}),
    ...(values.appliedDate ? { appliedDate: values.appliedDate } : {}),
    ...(values.followUpDate ? { followUpDate: values.followUpDate } : {}),
    ...(values.notes ? { notes: values.notes } : {}),
  };
}

function toUpdatePayload(values: ApplicationFormValues): UpdateApplicationPayload {
  return {
    company: values.company,
    role: values.role,
    status: values.status,
    location: values.location || null,
    jobUrl: values.jobUrl || null,
    source: values.source || null,
    salary: values.salary || null,
    appliedDate: values.appliedDate || null,
    followUpDate: values.followUpDate || null,
    notes: values.notes || null,
  };
}

export function ApplicationFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const { data: existingApp, isLoading, isError, error, refetch } = useApplication(id ?? '');
  useDocumentTitle(
    isEdit ? (existingApp ? `Edit ${existingApp.company}` : 'Edit application') : 'New application',
  );
  const createMutation = useCreateApplication();
  const updateMutation = useUpdateApplication();

  const [serverError, setServerError] = useState<string | null>(null);
  const [discardTarget, setDiscardTarget] = useState<string | null>(null);
  const initializedIdRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (isEdit && existingApp && initializedIdRef.current !== existingApp.id) {
      initializedIdRef.current = existingApp.id;
      reset(toFormValues(existingApp));
    }
  }, [isEdit, existingApp, reset]);

  useEffect(() => {
    if (!isDirty || isSubmitting) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, isSubmitting]);

  const leaveDestination = isEdit && id ? `/applications/${id}` : '/applications';

  const handleLeave = (target: string) => {
    if (isDirty) {
      setDiscardTarget(target);
      return;
    }
    navigate(target);
  };

  const onSubmit = async (values: ApplicationFormValues) => {
    setServerError(null);
    try {
      const saved =
        isEdit && id
          ? await updateMutation.mutateAsync({ id, payload: toUpdatePayload(values) })
          : await createMutation.mutateAsync(toCreatePayload(values));

      toast.success(isEdit ? 'Application updated' : 'Application added');
      navigate(`/applications/${saved.id}`, { replace: true });
    } catch (err) {
      setServerError(
        applyServerErrors(
          err,
          APPLICATION_FIELDS,
          setError,
          'Could not save application. Please try again.',
        ),
      );
    }
  };

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={styles.backLink}
        onClick={() => handleLeave(leaveDestination)}
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <span>{isEdit ? 'Back to application' : 'Back to applications'}</span>
      </button>

      <header>
        <h1 className={styles.title}>{isEdit ? 'Edit application' : 'New application'}</h1>
        <p className={styles.subtitle}>
          {isEdit
            ? 'Update role details, dates, or notes.'
            : 'Log a role you are considering or have applied to.'}
        </p>
      </header>

      {isEdit && isLoading && (
        <div className={styles.skeletonForm} aria-label="Loading application form">
          <Skeleton height={38} />
          <Skeleton height={38} />
          <Skeleton height={38} />
          <Skeleton height={100} />
        </div>
      )}

      {isEdit && isError && (
        <ErrorState
          title="Could not load application"
          message={getErrorMessage(error)}
          onRetry={() => {
            refetch();
          }}
        />
      )}

      {(!isEdit || (!isLoading && !isError && existingApp)) && (
        <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
          {serverError && (
            <div role="alert" className={styles.bannerError}>
              {serverError}
            </div>
          )}

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Job details</h2>
            <div className={styles.grid}>
              <FormField id="app-company" label="Company" required error={errors.company?.message}>
                <Input
                  placeholder="e.g. Linear"
                  error={Boolean(errors.company)}
                  {...register('company')}
                />
              </FormField>

              <FormField id="app-role" label="Role" required error={errors.role?.message}>
                <Input
                  placeholder="e.g. Senior Frontend Engineer"
                  error={Boolean(errors.role)}
                  {...register('role')}
                />
              </FormField>

              <FormField id="app-location" label="Location" error={errors.location?.message}>
                <Input
                  placeholder="e.g. Remote, New York"
                  error={Boolean(errors.location)}
                  {...register('location')}
                />
              </FormField>

              <FormField
                id="app-jobUrl"
                label="Job URL"
                hint="Include http:// or https://"
                error={errors.jobUrl?.message}
              >
                <Input
                  type="url"
                  placeholder="https://company.com/careers/role"
                  error={Boolean(errors.jobUrl)}
                  {...register('jobUrl')}
                />
              </FormField>

              <FormField id="app-source" label="Source" error={errors.source?.message}>
                <Input
                  placeholder="e.g. LinkedIn, Referral"
                  error={Boolean(errors.source)}
                  {...register('source')}
                />
              </FormField>

              <FormField id="app-salary" label="Salary" error={errors.salary?.message}>
                <Input
                  placeholder="e.g. $160k – $185k"
                  error={Boolean(errors.salary)}
                  {...register('salary')}
                />
              </FormField>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Status & dates</h2>
            <div className={styles.gridThree}>
              <FormField id="app-status" label="Status" error={errors.status?.message}>
                <Select error={Boolean(errors.status)} {...register('status')}>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_META[status].label}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="app-appliedDate"
                label="Applied date"
                hint="Auto-filled when marked Applied"
                error={errors.appliedDate?.message}
              >
                <Input
                  type="date"
                  error={Boolean(errors.appliedDate)}
                  {...register('appliedDate')}
                />
              </FormField>

              <FormField
                id="app-followUpDate"
                label="Follow-up date"
                error={errors.followUpDate?.message}
              >
                <Input
                  type="date"
                  error={Boolean(errors.followUpDate)}
                  {...register('followUpDate')}
                />
              </FormField>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Notes</h2>
            <FormField id="app-notes" label="Notes" error={errors.notes?.message}>
              <Textarea
                placeholder="Recruiter name, interview takeaways, prep links..."
                error={Boolean(errors.notes)}
                {...register('notes')}
              />
            </FormField>
          </section>

          <div className={styles.actions}>
            <Button
              variant="ghost"
              onClick={() => handleLeave(leaveDestination)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create application'}
            </Button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(discardTarget)}
        onClose={() => setDiscardTarget(null)}
        onConfirm={() => {
          const target = discardTarget;
          setDiscardTarget(null);
          if (target) {
            navigate(target);
          }
        }}
        title="Discard unsaved changes?"
        description="You have unsaved edits in this form. Leaving now will discard them."
        confirmLabel="Discard changes"
      />
    </div>
  );
}
