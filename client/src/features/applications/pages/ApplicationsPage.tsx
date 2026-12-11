import { Briefcase, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../../../api/client';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
  StatusTag,
} from '../../../components/ui';
import { useApplications } from '../../../hooks/useApplications';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import {
  FOLLOW_UP_OPTIONS,
  SORT_OPTIONS,
  STATUSES,
  STATUS_META,
  type ApplicationStatus,
} from '../../../lib/constants';
import { formatDate, formatRelativeFollowUp } from '../../../lib/format';
import styles from './ApplicationsPage.module.css';

const DEFAULT_SORT = '-updatedAt';
const PAGE_LIMIT = 20;

export function ApplicationsPage() {
  useDocumentTitle('Applications');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const state = location.state as { focusSearch?: boolean } | null;
    if (state?.focusSearch) {
      searchInputRef.current?.focus();
    }
  }, [location.state]);

  const urlQ = searchParams.get('q') ?? '';
  const urlStatus = (searchParams.get('status') ?? '') as ApplicationStatus | '';
  const urlFollowUp = (searchParams.get('followUp') ?? '') as 'overdue' | 'upcoming' | '';
  const urlSort = searchParams.get('sort') || DEFAULT_SORT;
  const parsedPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const urlPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [searchInput, setSearchInput] = useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setSearchInput(urlQ);
  }

  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    if (resetPage) {
      next.delete('page');
    }
    setSearchParams(next, { replace: true });
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      updateParams({ q: value.trim() || null });
    }, 300);
  };

  const clearFilters = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const { data, isLoading, isError, error, refetch } = useApplications({
    q: urlQ || undefined,
    status: urlStatus || undefined,
    followUp: urlFollowUp || undefined,
    sort: urlSort,
    page: urlPage,
    limit: PAGE_LIMIT,
  });

  const hasActiveFilters = Boolean(urlQ || urlStatus || urlFollowUp);
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Applications</h1>
          <p className={styles.subtitle}>
            Track every application, filter your pipeline, and stay ahead of follow-ups.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/applications/new')}>
          <Plus size={15} aria-hidden="true" />
          New application
        </Button>
      </header>

      <div className={styles.toolbar}>
        <Input
          ref={searchInputRef}
          aria-label="Search applications"
          data-search-input="true"
          value={searchInput}
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder="Search company, role, location…"
          leadingIcon={<Search size={15} aria-hidden="true" />}
        />

        <Select
          aria-label="Filter by status"
          value={urlStatus}
          onChange={(event) => updateParams({ status: event.target.value || null })}
        >
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_META[status].label}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filter by follow-up"
          value={urlFollowUp}
          onChange={(event) => updateParams({ followUp: event.target.value || null })}
        >
          {FOLLOW_UP_OPTIONS.map((option) => (
            <option key={option.value || 'all'} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Sort applications"
          value={urlSort}
          onChange={(event) =>
            updateParams({ sort: event.target.value === DEFAULT_SORT ? null : event.target.value })
          }
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      {isLoading && (
        <div className={styles.skeletonList} aria-label="Loading applications">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className={styles.skeletonRow}>
              <Skeleton height={18} width="70%" />
              <Skeleton height={18} width="80%" />
              <Skeleton height={18} width="60%" />
              <Skeleton height={22} width="80px" />
              <Skeleton height={18} width="65%" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load applications"
          message={getErrorMessage(error)}
          onRetry={() => {
            refetch();
          }}
        />
      )}

      {!isLoading && !isError && items.length === 0 && pagination && pagination.total > 0 && (
        <EmptyState
          icon={<Briefcase size={20} aria-hidden="true" />}
          title="Page out of range"
          description="There are no applications on this page."
          action={
            <Button variant="secondary" onClick={() => updateParams({ page: null }, true)}>
              Go to page 1
            </Button>
          }
        />
      )}

      {!isLoading &&
        !isError &&
        items.length === 0 &&
        (!pagination || pagination.total === 0) &&
        !hasActiveFilters && (
          <EmptyState
            icon={<Briefcase size={20} aria-hidden="true" />}
            title="No applications yet"
            description="Log your first role to start tracking your hiring pipeline and follow-ups."
            action={
              <Button variant="primary" onClick={() => navigate('/applications/new')}>
                Add your first application
              </Button>
            }
          />
        )}

      {!isLoading &&
        !isError &&
        items.length === 0 &&
        (!pagination || pagination.total === 0) &&
        hasActiveFilters && (
          <EmptyState
            icon={<Search size={20} aria-hidden="true" />}
            title="No matching applications"
            description="No applications matched your current search or filter settings."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        )}

      {!isLoading && !isError && items.length > 0 && (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Role</th>
                  <th scope="col">Location</th>
                  <th scope="col">Status</th>
                  <th scope="col">Applied</th>
                  <th scope="col">Follow-up</th>
                  <th scope="col">Updated</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const relative = formatRelativeFollowUp(item.followUpDate);
                  const showFollowUpHighlight =
                    item.status === 'applied' || item.status === 'interviewing';

                  return (
                    <tr
                      key={item.id}
                      className={styles.row}
                      onClick={(event) => {
                        const target = event.target as HTMLElement;
                        if (target.closest('a, button')) {
                          return;
                        }
                        navigate(`/applications/${item.id}`);
                      }}
                    >
                      <td>
                        <Link to={`/applications/${item.id}`} className={styles.companyLink}>
                          {item.company}
                        </Link>
                      </td>
                      <td>{item.role}</td>
                      <td className={styles.muted}>{item.location || '—'}</td>
                      <td>
                        <StatusTag status={item.status} />
                      </td>
                      <td className={styles.muted}>{formatDate(item.appliedDate)}</td>
                      <td>
                        {item.followUpDate ? (
                          <div className={styles.followUpCell}>
                            <span className={styles.muted}>{formatDate(item.followUpDate)}</span>
                            {showFollowUpHighlight && relative?.tone === 'overdue' && (
                              <span className={styles.followUpOverdue}>{relative.text}</span>
                            )}
                            {showFollowUpHighlight &&
                              (relative?.tone === 'today' || relative?.tone === 'upcoming') && (
                                <span className={styles.followUpSoon}>{relative.text}</span>
                              )}
                          </div>
                        ) : (
                          <span className={styles.muted}>—</span>
                        )}
                      </td>
                      <td className={styles.muted}>{formatDate(item.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={styles.mobileCards}>
            {items.map((item) => {
              const relative = formatRelativeFollowUp(item.followUpDate);
              return (
                <Link key={item.id} to={`/applications/${item.id}`} className={styles.card}>
                  <div className={styles.cardTop}>
                    <div>
                      <div className={styles.cardCompany}>{item.company}</div>
                      <div className={styles.cardRole}>{item.role}</div>
                    </div>
                    <StatusTag status={item.status} />
                  </div>
                  <div className={styles.cardMeta}>
                    {item.location && <span>{item.location}</span>}
                    {item.appliedDate && <span>Applied {formatDate(item.appliedDate)}</span>}
                    {item.followUpDate && (
                      <span>
                        Follow-up {formatDate(item.followUpDate)}
                        {relative ? ` (${relative.text})` : ''}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>

          {pagination && (
            <nav aria-label="Pagination" className={styles.pagination}>
              <p className={styles.pageInfo}>
                Showing page {pagination.page} of {Math.max(1, pagination.totalPages)} (
                {pagination.total} total)
              </p>
              {pagination.totalPages > 1 && (
                <div className={styles.pageButtons}>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => updateParams({ page: String(pagination.page - 1) }, false)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateParams({ page: String(pagination.page + 1) }, false)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
