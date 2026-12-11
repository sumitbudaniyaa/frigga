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
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-bold">Board</h1>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Scan your pipeline across stages and update application statuses quickly.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/applications/new')}>
          <Plus size={15} aria-hidden="true" />
          New application
        </Button>
      </header>

      {isLoading && (
        <div
          className="grid grid-cols-6 gap-3 overflow-x-auto pb-4 [scroll-snap-type:x_proximity]"
          aria-label="Loading board"
        >
          {STATUSES.map((status) => (
            <div
              key={status}
              className="flex min-h-[360px] min-w-[220px] snap-start flex-col gap-2 rounded-lg border border-line bg-subtle p-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2">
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
            <p role="status" className="text-xs text-ink-secondary">
              Showing the {items.length} most recently updated applications (of{' '}
              {data.pagination.total} total).{' '}
              <Link to="/applications" className="font-medium text-accent hover:underline">
                View all in Applications
              </Link>
            </p>
          )}
          <div className="grid grid-cols-[repeat(6,minmax(220px,1fr))] gap-3 overflow-x-auto pb-4 [scroll-snap-type:x_proximity]">
            {STATUSES.map((status) => {
              const columnItems = items.filter((item) => item.status === status);
              return (
                <section
                  key={status}
                  aria-label={`${STATUS_META[status].label} column`}
                  className="flex min-h-[360px] snap-start flex-col gap-2 rounded-lg border border-line bg-subtle p-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2">
                    <StatusTag status={status} />
                    <span className="text-xs font-medium text-ink-tertiary">
                      {columnItems.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {columnItems.length === 0 ? (
                      <p className="px-2 py-4 text-center text-xs text-ink-tertiary">Empty</p>
                    ) : (
                      columnItems.map((item) => {
                        const relative = formatRelativeFollowUp(item.followUpDate);
                        const isActive =
                          item.status === 'applied' || item.status === 'interviewing';

                        return (
                          <article
                            key={item.id}
                            className="flex flex-col gap-1 rounded-md border border-line bg-page p-3 hover:border-line-hover"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                to={`/applications/${item.id}`}
                                className="text-[13px] font-semibold text-ink hover:text-accent"
                              >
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
                            <p className="text-xs text-ink-secondary">{item.role}</p>
                            {item.followUpDate && (
                              <p
                                className={`mt-1 text-xs ${
                                  isActive && relative?.tone === 'overdue'
                                    ? 'font-medium text-danger'
                                    : 'text-ink-tertiary'
                                }`}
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
