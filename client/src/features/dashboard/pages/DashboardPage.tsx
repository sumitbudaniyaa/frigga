import { AlertCircle, ArrowRight, Briefcase, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../api/client';
import { Button, EmptyState, ErrorState, Skeleton, StatusTag } from '../../../components/ui';
import { useAuth } from '../../../context/useAuth';
import { useStats } from '../../../hooks/useApplications';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { formatDate, formatRelativeFollowUp } from '../../../lib/format';
import { VisualPipeline } from '../components/VisualPipeline';

function formatShortWeek(weekStart: string): string {
  const date = new Date(`${weekStart}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return weekStart;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: stats, isLoading, isError, error, refetch } = useStats();

  const firstName = user?.name.trim().split(/\s+/)[0] || 'there';
  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-bold">Good day, {firstName}</h1>
          <p className="mt-1 text-[13px] text-ink-secondary">{todayFormatted}</p>
        </div>
        <Button variant="primary" onClick={() => navigate('/applications/new')}>
          <Plus size={15} aria-hidden="true" />
          New application
        </Button>
      </header>

      {isLoading && (
        <div className="flex flex-col gap-8" aria-label="Loading dashboard">
          <div className="grid grid-cols-5 gap-3 max-[1024px]:grid-cols-3 max-[640px]:grid-cols-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} height={84} />
            ))}
          </div>
          <Skeleton height={44} />
          <div className="grid grid-cols-[1.1fr_1fr] items-start gap-6 max-[1024px]:grid-cols-1">
            <Skeleton height={240} />
            <Skeleton height={240} />
          </div>
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load dashboard"
          message={getErrorMessage(error)}
          onRetry={() => {
            refetch();
          }}
        />
      )}

      {!isLoading && !isError && stats && stats.total === 0 && (
        <EmptyState
          icon={<Briefcase size={20} aria-hidden="true" />}
          title="Your job tracker is ready"
          description="Log your first application to see pipeline metrics, follow-up reminders, and weekly trends here."
          action={
            <Button variant="primary" onClick={() => navigate('/applications/new')}>
              Add your first application
            </Button>
          }
        />
      )}

      {!isLoading && !isError && stats && stats.total > 0 && (
        <>
          <section
            aria-label="Pipeline metrics"
            className="grid grid-cols-5 gap-3 max-[1024px]:grid-cols-3 max-[640px]:grid-cols-2"
          >
            <div className="flex flex-col gap-1 rounded-md border border-line bg-page p-4">
              <span className="text-[28px] leading-[1.15] font-bold text-ink">{stats.total}</span>
              <span className="text-xs text-ink-secondary">Total applications</span>
            </div>
            <div className="flex flex-col gap-1 rounded-md border border-line bg-page p-4">
              <span className="text-[28px] leading-[1.15] font-bold text-ink">
                {stats.byStatus.applied}
              </span>
              <span className="text-xs text-ink-secondary">Applied</span>
            </div>
            <div className="flex flex-col gap-1 rounded-md border border-line bg-page p-4">
              <span className="text-[28px] leading-[1.15] font-bold text-ink">
                {stats.byStatus.interviewing}
              </span>
              <span className="text-xs text-ink-secondary">Interviewing</span>
            </div>
            <div className="flex flex-col gap-1 rounded-md border border-line bg-page p-4">
              <span className="text-[28px] leading-[1.15] font-bold text-ink">
                {stats.byStatus.offer}
              </span>
              <span className="text-xs text-ink-secondary">Offers</span>
            </div>
            <div className="flex flex-col gap-1 rounded-md border border-line bg-page p-4">
              <span className="text-[28px] leading-[1.15] font-bold text-ink">
                {stats.responseRate}%
              </span>
              <span className="text-xs text-ink-secondary">Response rate</span>
            </div>
          </section>

          <VisualPipeline stats={stats} />

          <div className="grid grid-cols-[1.1fr_1fr] items-start gap-6 max-[1024px]:grid-cols-1">
            <section
              aria-label="Needs attention"
              className="flex flex-col gap-4 rounded-lg border border-line bg-page p-4"
            >
              <h2 className="text-[15px] font-semibold text-ink">Needs attention</h2>

              {stats.overdueFollowUps > 0 && (
                <Link
                  to="/applications?followUp=overdue"
                  className="flex items-center justify-between gap-3 rounded-md bg-danger-subtle p-3 text-[13px] font-medium text-danger hover:underline [&_svg]:block [&_svg]:shrink-0"
                >
                  <span className="inline-flex items-center gap-2">
                    <AlertCircle size={16} aria-hidden="true" />
                    <span>
                      {stats.overdueFollowUps}{' '}
                      {stats.overdueFollowUps === 1 ? 'overdue follow-up' : 'overdue follow-ups'}
                    </span>
                  </span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}

              {stats.upcomingFollowUps.length > 0 ? (
                <ul className="m-0 flex list-none flex-col p-0">
                  {stats.upcomingFollowUps.map((item) => {
                    const relative = formatRelativeFollowUp(item.followUpDate);
                    return (
                      <li key={item.id} className="border-t border-line first:border-t-0">
                        <Link
                          to={`/applications/${item.id}`}
                          className="flex items-center justify-between gap-3 rounded px-2 py-3 hover:bg-hover"
                        >
                          <div>
                            <div className="text-[13px] font-semibold text-ink">{item.company}</div>
                            <div className="text-xs text-ink-secondary">{item.role}</div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <StatusTag status={item.status} />
                            <span className="text-xs text-ink-secondary">
                              {relative ? relative.text : formatDate(item.followUpDate)}
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                stats.overdueFollowUps === 0 && (
                  <p className="text-[13px] text-ink-secondary">
                    You are all caught up on follow-ups.
                  </p>
                )
              )}
            </section>

            <section
              aria-label="Applications per week"
              className="flex flex-col gap-4 rounded-lg border border-line bg-page p-4"
            >
              <h2 className="text-[15px] font-semibold text-ink">
                Applications per week (last 8 weeks)
              </h2>
              <div className="flex flex-col gap-2">
                {(() => {
                  const maxCount = Math.max(
                    1,
                    ...stats.weeklyApplications.map((bucket) => bucket.count),
                  );
                  const chartSummary = stats.weeklyApplications
                    .map((b) => `${formatShortWeek(b.weekStart)}: ${b.count}`)
                    .join(', ');

                  return (
                    <>
                      <svg
                        className="block h-[190px] w-full"
                        viewBox="0 0 400 180"
                        role="img"
                        aria-label={`Weekly applications for the last 8 weeks: ${chartSummary}`}
                      >
                        {stats.weeklyApplications.map((bucket, index) => {
                          const slotWidth = 400 / stats.weeklyApplications.length;
                          const barWidth = 26;
                          const x = index * slotWidth + (slotWidth - barWidth) / 2;
                          const maxBarHeight = 120;
                          const barHeight =
                            bucket.count === 0
                              ? 3
                              : Math.max(8, (bucket.count / maxCount) * maxBarHeight);
                          const y = 140 - barHeight;

                          return (
                            <g key={bucket.weekStart}>
                              <rect
                                x={x}
                                y={y}
                                width={barWidth}
                                height={barHeight}
                                rx={4}
                                fill={
                                  bucket.count > 0 ? 'var(--color-accent)' : 'var(--color-border)'
                                }
                              />
                              {bucket.count > 0 && (
                                <text
                                  x={x + barWidth / 2}
                                  y={y - 6}
                                  textAnchor="middle"
                                  fontSize="11"
                                  fill="var(--color-text-secondary)"
                                >
                                  {bucket.count}
                                </text>
                              )}
                              <text
                                x={x + barWidth / 2}
                                y={162}
                                textAnchor="middle"
                                fontSize="10"
                                fill="var(--color-text-tertiary)"
                              >
                                {formatShortWeek(bucket.weekStart)}
                              </text>
                            </g>
                          );
                        })}
                      </svg>

                      <table className="sr-only">
                        <caption>Applications per week for the last 8 weeks</caption>
                        <thead>
                          <tr>
                            <th scope="col">Week starting</th>
                            <th scope="col">Applications</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.weeklyApplications.map((bucket) => (
                            <tr key={bucket.weekStart}>
                              <td>{bucket.weekStart}</td>
                              <td>{bucket.count}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  );
                })()}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
