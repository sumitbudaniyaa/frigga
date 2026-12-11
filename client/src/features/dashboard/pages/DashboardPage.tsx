import { AlertCircle, ArrowRight, Briefcase, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../api/client';
import { Button, EmptyState, ErrorState, Skeleton, StatusTag } from '../../../components/ui';
import { useAuth } from '../../../context/useAuth';
import { useStats } from '../../../hooks/useApplications';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { formatDate, formatRelativeFollowUp } from '../../../lib/format';
import { VisualPipeline } from '../components/VisualPipeline';
import styles from './DashboardPage.module.css';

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
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Good day, {firstName}</h1>
          <p className={styles.date}>{todayFormatted}</p>
        </div>
        <Button variant="primary" onClick={() => navigate('/applications/new')}>
          <Plus size={15} aria-hidden="true" />
          New application
        </Button>
      </header>

      {isLoading && (
        <div className={styles.page} aria-label="Loading dashboard">
          <div className={styles.statsGrid}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} height={84} />
            ))}
          </div>
          <Skeleton height={44} />
          <div className={styles.twoCol}>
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
          <section aria-label="Pipeline metrics" className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats.total}</span>
              <span className={styles.statLabel}>Total applications</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats.byStatus.applied}</span>
              <span className={styles.statLabel}>Applied</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats.byStatus.interviewing}</span>
              <span className={styles.statLabel}>Interviewing</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats.byStatus.offer}</span>
              <span className={styles.statLabel}>Offers</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats.responseRate}%</span>
              <span className={styles.statLabel}>Response rate</span>
            </div>
          </section>

          <VisualPipeline stats={stats} />

          <div className={styles.twoCol}>
            <section aria-label="Needs attention" className={styles.panel}>
              <h2 className={styles.sectionTitle}>Needs attention</h2>

              {stats.overdueFollowUps > 0 && (
                <Link to="/applications?followUp=overdue" className={styles.overdueBanner}>
                  <span className={styles.overdueBannerText}>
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
                <ul className={styles.attentionList}>
                  {stats.upcomingFollowUps.map((item) => {
                    const relative = formatRelativeFollowUp(item.followUpDate);
                    return (
                      <li key={item.id} className={styles.attentionItem}>
                        <Link to={`/applications/${item.id}`} className={styles.attentionLink}>
                          <div>
                            <div className={styles.attentionCompany}>{item.company}</div>
                            <div className={styles.attentionRole}>{item.role}</div>
                          </div>
                          <div className={styles.attentionRight}>
                            <StatusTag status={item.status} />
                            <span className={styles.attentionDate}>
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
                  <p className={styles.allCaughtUp}>You are all caught up on follow-ups.</p>
                )
              )}
            </section>

            <section aria-label="Applications per week" className={styles.panel}>
              <h2 className={styles.sectionTitle}>Applications per week (last 8 weeks)</h2>
              <div className={styles.chartWrap}>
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
                        className={styles.chartSvg}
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
