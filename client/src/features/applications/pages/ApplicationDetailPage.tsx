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
import styles from './ApplicationDetailPage.module.css';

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
      <div className={styles.page} aria-label="Loading application details">
        <Skeleton width={160} height={18} />
        <Skeleton width="55%" height={40} />
        <Skeleton width="35%" height={22} />
        <Skeleton height={220} />
      </div>
    );
  }

  if (isError || !application) {
    return (
      <div className={styles.page}>
        <Link to="/applications" className={styles.backLink}>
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
    <div className={styles.page}>
      <Link to="/applications" className={styles.backLink}>
        <ArrowLeft size={15} aria-hidden="true" />
        <span>Back to applications</span>
      </Link>

      <header className={styles.header}>
        <div>
          <h1 className={styles.company}>{application.company}</h1>
          <p className={styles.role}>{application.role}</p>
        </div>

        <div className={styles.headerActions}>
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

      <section aria-label="Application properties" className={styles.properties}>
        <div className={styles.propRow}>
          <span className={styles.propLabel}>Status</span>
          <div className={styles.propValue}>
            <StatusTag status={application.status} />
            <Select
              aria-label="Change status"
              className={styles.statusSelect}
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

        <div className={styles.propRow}>
          <span className={styles.propLabel}>Location</span>
          <div className={styles.propValue}>
            {application.location || <span className={styles.muted}>—</span>}
          </div>
        </div>

        <div className={styles.propRow}>
          <span className={styles.propLabel}>Job posting</span>
          <div className={styles.propValue}>
            {safeJobUrl ? (
              <a
                href={safeJobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.externalLink}
              >
                <span>Open job posting</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            ) : (
              <span className={styles.muted}>—</span>
            )}
          </div>
        </div>

        <div className={styles.propRow}>
          <span className={styles.propLabel}>Source</span>
          <div className={styles.propValue}>
            {application.source || <span className={styles.muted}>—</span>}
          </div>
        </div>

        <div className={styles.propRow}>
          <span className={styles.propLabel}>Salary</span>
          <div className={styles.propValue}>
            {application.salary || <span className={styles.muted}>—</span>}
          </div>
        </div>

        <div className={styles.propRow}>
          <span className={styles.propLabel}>Applied date</span>
          <div className={styles.propValue}>{formatDate(application.appliedDate)}</div>
        </div>

        <div className={styles.propRow}>
          <span className={styles.propLabel}>Follow-up date</span>
          <div className={styles.propValue}>
            <span>{formatDate(application.followUpDate)}</span>
            {isActive && relativeFollowUp?.tone === 'overdue' && (
              <span className={styles.overdue}>{relativeFollowUp.text}</span>
            )}
            {isActive &&
              (relativeFollowUp?.tone === 'today' || relativeFollowUp?.tone === 'upcoming') && (
                <span className={styles.soon}>{relativeFollowUp.text}</span>
              )}
          </div>
        </div>

        <div className={styles.propRow}>
          <span className={styles.propLabel}>Last updated</span>
          <div className={styles.propValue}>{formatDateTime(application.updatedAt)}</div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Notes</h2>
        {application.notes ? (
          <div className={styles.notes}>{application.notes}</div>
        ) : (
          <p className={styles.muted}>No notes added yet.</p>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Status timeline</h2>
        {application.statusHistory && application.statusHistory.length > 0 ? (
          <ul className={styles.timeline}>
            {application.statusHistory.map((entry, index) => (
              <li
                key={`${entry.status}-${entry.changedAt}-${index}`}
                className={styles.timelineItem}
              >
                <div className={styles.timelineLeft}>
                  <span className={styles.timelineDot} aria-hidden="true" />
                  <StatusTag status={entry.status} />
                </div>
                <span className={styles.timelineDate}>{formatDateTime(entry.changedAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No status transitions recorded yet.</p>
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
