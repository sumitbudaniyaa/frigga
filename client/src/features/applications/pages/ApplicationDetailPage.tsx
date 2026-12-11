import { ArrowLeft, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage } from '../../../api/client';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  Select,
  Skeleton,
  StatusTag,
  useToast,
} from '../../../components/ui';
import {
  useApplication,
  useDeleteApplication,
  useUpdateApplication,
} from '../../../hooks/useApplications';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { STATUSES, STATUS_META, type ApplicationStatus } from '../../../lib/constants';
import { formatDate, formatDateTime, formatRelativeFollowUp } from '../../../lib/format';
import { isHttpUrl } from '../application.schema';

export function ApplicationDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: application, isLoading, isError, error, refetch } = useApplication(id);
  useDocumentTitle(application ? application.company : 'Application');
  const updateMutation = useUpdateApplication();
  const deleteMutation = useDeleteApplication();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleStatusChange = async (nextStatus: ApplicationStatus) => {
    if (!application || nextStatus === application.status) {
      return;
    }
    try {
      await updateMutation.mutateAsync({ id: application.id, payload: { status: nextStatus } });
      toast.success(`Status updated to ${STATUS_META[nextStatus].label}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update status.'));
    }
  };

  const handleDelete = async () => {
    if (!application) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(application.id);
      setConfirmDeleteOpen(false);
      toast.success('Application deleted');
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete application.'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-8" aria-label="Loading application details">
        <Skeleton width={160} height={18} />
        <Skeleton width="55%" height={40} />
        <Skeleton width="35%" height={22} />
        <Skeleton height={220} />
      </div>
    );
  }

  if (isError || !application) {
    return (
      <div className="flex flex-col gap-8">
        <Link
          to="/applications"
          className="inline-flex w-fit items-center gap-1 text-[13px] text-ink-secondary hover:text-ink"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to applications</span>
        </Link>
        <ErrorState
          title="Could not load application"
          message={getErrorMessage(error, 'Application not found.')}
          onRetry={() => {
            refetch();
          }}
        />
      </div>
    );
  }

  const relativeFollowUp = formatRelativeFollowUp(application.followUpDate);
  const isActive = application.status === 'applied' || application.status === 'interviewing';
  const safeJobUrl =
    application.jobUrl && isHttpUrl(application.jobUrl) ? application.jobUrl : null;

  return (
    <div className="flex flex-col gap-8">
      <Link
        to="/applications"
        className="inline-flex w-fit items-center gap-1 text-[13px] text-ink-secondary hover:text-ink"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <span>Back to applications</span>
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[36px] leading-[1.2] font-bold">{application.company}</h1>
          <p className="mt-1 text-lg text-ink-secondary">{application.role}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => navigate(`/applications/${application.id}/edit`)}
          >
            <Pencil size={14} aria-hidden="true" />
            Edit
          </Button>
          <Button variant="ghost" onClick={() => setConfirmDeleteOpen(true)}>
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </Button>
        </div>
      </header>

      <section aria-label="Application properties" className="flex flex-col border-y border-line">
        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Status</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            <StatusTag status={application.status} />
            <Select
              aria-label="Change status"
              className="!h-[30px] !max-w-[180px]"
              value={application.status}
              disabled={updateMutation.isPending}
              onChange={(event) => handleStatusChange(event.target.value as ApplicationStatus)}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_META[status].label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Location</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            {application.location || <span className="text-ink-tertiary">—</span>}
          </div>
        </div>

        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Job posting</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            {safeJobUrl ? (
              <a
                href={safeJobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
              >
                <span>Open job posting</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            ) : (
              <span className="text-ink-tertiary">—</span>
            )}
          </div>
        </div>

        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Source</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            {application.source || <span className="text-ink-tertiary">—</span>}
          </div>
        </div>

        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Salary</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            {application.salary || <span className="text-ink-tertiary">—</span>}
          </div>
        </div>

        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Applied date</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            {formatDate(application.appliedDate)}
          </div>
        </div>

        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Follow-up date</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            <span>{formatDate(application.followUpDate)}</span>
            {isActive && relativeFollowUp?.tone === 'overdue' && (
              <span className="text-xs font-medium text-danger">{relativeFollowUp.text}</span>
            )}
            {isActive &&
              (relativeFollowUp?.tone === 'today' || relativeFollowUp?.tone === 'upcoming') && (
                <span className="text-xs font-medium text-accent">{relativeFollowUp.text}</span>
              )}
          </div>
        </div>

        <div className="grid min-h-10 grid-cols-[180px_1fr] items-center gap-4 border-b border-line py-2 last:border-b-0 max-[640px]:grid-cols-1 max-[640px]:gap-1">
          <span className="text-[13px] text-ink-secondary">Last updated</span>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink">
            {formatDateTime(application.updatedAt)}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-semibold">Notes</h2>
        {application.notes ? (
          <div className="rounded-md bg-subtle p-4 text-[15px] whitespace-pre-wrap">
            {application.notes}
          </div>
        ) : (
          <p className="text-ink-tertiary">No notes added yet.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-semibold">Status timeline</h2>
        {application.statusHistory && application.statusHistory.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {application.statusHistory.map((entry, index) => (
              <li
                key={`${entry.status}-${entry.changedAt}-${index}`}
                className="flex items-center justify-between gap-3 border-l-2 border-line pl-4"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="-ml-[21px] h-2 w-2 shrink-0 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  <StatusTag status={entry.status} />
                </div>
                <span className="text-xs text-ink-secondary">
                  {formatDateTime(entry.changedAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-tertiary">No status transitions recorded yet.</p>
        )}
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
        title={`Delete ${application.company}?`}
        description="This permanently removes this application and its status history."
        confirmLabel="Delete application"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
