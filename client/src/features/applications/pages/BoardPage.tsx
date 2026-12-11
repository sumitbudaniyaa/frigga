import { Columns3, MoreHorizontal, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../api/client';
import {
  Button,
  EmptyState,
  ErrorState,
  Menu,
  Skeleton,
  StatusTag,
  useToast,
} from '../../../components/ui';
import { useApplications, useUpdateApplication } from '../../../hooks/useApplications';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { STATUSES, STATUS_META, type ApplicationStatus } from '../../../lib/constants';
import { formatDate, formatRelativeFollowUp } from '../../../lib/format';
import styles from './BoardPage.module.css';

export function BoardPage() {
  useDocumentTitle('Board');
  const navigate = useNavigate();
  const toast = useToast();
  const { data, isLoading, isError, error, refetch } = useApplications({
    limit: 100,
    sort: '-updatedAt',
  });
  const updateMutation = useUpdateApplication();

  const items = data?.items ?? [];

  const handleStatusChange = async (id: string, company: string, nextStatus: ApplicationStatus) => {
    try {
      await updateMutation.mutateAsync({ id, payload: { status: nextStatus } });
      toast.success(`Moved ${company} to ${STATUS_META[nextStatus].label}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update status.'));
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Board</h1>
          <p className={styles.subtitle}>
            Scan your pipeline across stages and update application statuses quickly.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/applications/new')}>
          <Plus size={15} aria-hidden="true" />
          New application
        </Button>
      </header>

      {isLoading && (
        <div className={styles.board} aria-label="Loading board">
          {STATUSES.map((status) => (
            <div key={status} className={styles.column}>
              <div className={styles.columnHeader}>
                <StatusTag status={status} />
              </div>
              <Skeleton height={76} />
              <Skeleton height={76} />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load board"
          message={getErrorMessage(error)}
          onRetry={() => {
            refetch();
          }}
        />
      )}

      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          icon={<Columns3 size={20} aria-hidden="true" />}
          title="No applications on your board yet"
          description="Add your first application to organize it across pipeline stages."
          action={
            <Button variant="primary" onClick={() => navigate('/applications/new')}>
              Add your first application
            </Button>
          }
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <>
          {data && data.pagination.total > items.length && (
            <p role="status" className={styles.truncationNotice}>
              Showing the {items.length} most recently updated applications (of{' '}
              {data.pagination.total} total).{' '}
              <Link to="/applications" className={styles.truncationLink}>
                View all in Applications
              </Link>
            </p>
          )}
          <div className={styles.board}>
            {STATUSES.map((status) => {
              const columnItems = items.filter((item) => item.status === status);
              return (
                <section
                  key={status}
                  aria-label={`${STATUS_META[status].label} column`}
                  className={styles.column}
                >
                  <div className={styles.columnHeader}>
                    <StatusTag status={status} />
                    <span className={styles.count}>{columnItems.length}</span>
                  </div>

                  <div className={styles.cards}>
                    {columnItems.length === 0 ? (
                      <p className={styles.emptyColumn}>Empty</p>
                    ) : (
                      columnItems.map((item) => {
                        const relative = formatRelativeFollowUp(item.followUpDate);
                        const isActive =
                          item.status === 'applied' || item.status === 'interviewing';

                        return (
                          <article key={item.id} className={styles.card}>
                            <div className={styles.cardTop}>
                              <Link to={`/applications/${item.id}`} className={styles.companyLink}>
                                {item.company}
                              </Link>
                              <Menu
                                trigger={<MoreHorizontal size={14} aria-hidden="true" />}
                                triggerLabel={`Move ${item.company}`}
                                items={STATUSES.filter((s) => s !== item.status).map((target) => ({
                                  id: target,
                                  label: `Move to ${STATUS_META[target].label}`,
                                  onSelect: () => handleStatusChange(item.id, item.company, target),
                                }))}
                              />
                            </div>
                            <p className={styles.role}>{item.role}</p>
                            {item.followUpDate && (
                              <p
                                className={`${styles.followUp} ${
                                  isActive && relative?.tone === 'overdue'
                                    ? styles.followUpOverdue
                                    : ''
                                }`.trim()}
                              >
                                Follow-up {formatDate(item.followUpDate)}
                                {relative ? ` · ${relative.text}` : ''}
                              </p>
                            )}
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
