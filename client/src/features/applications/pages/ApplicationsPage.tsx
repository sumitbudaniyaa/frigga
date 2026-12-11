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
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-bold">Applications</h1>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Track every application, filter your pipeline, and stay ahead of follow-ups.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/applications/new')}>
          <Plus size={15} aria-hidden="true" />
          New application
        </Button>
      </header>

      <div className="grid grid-cols-[minmax(220px,1.5fr)_repeat(3,minmax(150px,1fr))] gap-3 max-[900px]:grid-cols-2 max-[768px]:grid-cols-1">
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
        <div className="flex flex-col gap-3" aria-label="Loading applications">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-[1.5fr_1.5fr_1fr_1fr_1fr] gap-4 border-b border-line py-3"
            >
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
          <div className="overflow-x-auto border-t border-line max-[768px]:hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="border-b border-line p-3 text-xs font-medium whitespace-nowrap text-ink-secondary"
                  >
                    Company
                  </th>
                  <th
                    scope="col"
                    className="border-b border-line p-3 text-xs font-medium whitespace-nowrap text-ink-secondary"
                  >
                    Role
                  </th>
                  <th
                    scope="col"
                    className="border-b border-line p-3 text-xs font-medium whitespace-nowrap text-ink-secondary"
                  >
                    Location
                  </th>
                  <th
                    scope="col"
                    className="border-b border-line p-3 text-xs font-medium whitespace-nowrap text-ink-secondary"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-line p-3 text-xs font-medium whitespace-nowrap text-ink-secondary"
                  >
                    Applied
                  </th>
                  <th
                    scope="col"
                    className="border-b border-line p-3 text-xs font-medium whitespace-nowrap text-ink-secondary"
                  >
                    Follow-up
                  </th>
                  <th
                    scope="col"
                    className="border-b border-line p-3 text-xs font-medium whitespace-nowrap text-ink-secondary"
                  >
                    Updated
                  </th>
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
                      className="cursor-pointer transition-colors duration-100 hover:bg-hover"
                      onClick={(event) => {
                        const target = event.target as HTMLElement;
                        if (target.closest('a, button')) {
                          return;
                        }
                        navigate(`/applications/${item.id}`);
                      }}
                    >
                      <td className="border-b border-line p-3 align-middle text-[13px]">
                        <Link
                          to={`/applications/${item.id}`}
                          className="font-semibold text-ink hover:text-accent"
                        >
                          {item.company}
                        </Link>
                      </td>
                      <td className="border-b border-line p-3 align-middle text-[13px]">
                        {item.role}
                      </td>
                      <td className="border-b border-line p-3 align-middle text-[13px] text-ink-secondary">
                        {item.location || '—'}
                      </td>
                      <td className="border-b border-line p-3 align-middle text-[13px]">
                        <StatusTag status={item.status} />
                      </td>
                      <td className="border-b border-line p-3 align-middle text-[13px] text-ink-secondary">
                        {formatDate(item.appliedDate)}
                      </td>
                      <td className="border-b border-line p-3 align-middle text-[13px]">
                        {item.followUpDate ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-ink-secondary">
                              {formatDate(item.followUpDate)}
                            </span>
                            {showFollowUpHighlight && relative?.tone === 'overdue' && (
                              <span className="text-xs font-medium text-danger">
                                {relative.text}
                              </span>
                            )}
                            {showFollowUpHighlight &&
                              (relative?.tone === 'today' || relative?.tone === 'upcoming') && (
                                <span className="text-xs font-medium text-accent">
                                  {relative.text}
                                </span>
                              )}
                          </div>
                        ) : (
                          <span className="text-ink-secondary">—</span>
                        )}
                      </td>
                      <td className="border-b border-line p-3 align-middle text-[13px] text-ink-secondary">
                        {formatDate(item.updatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="hidden flex-col gap-3 max-[768px]:flex">
            {items.map((item) => {
              const relative = formatRelativeFollowUp(item.followUpDate);
              return (
                <Link
                  key={item.id}
                  to={`/applications/${item.id}`}
                  className="flex flex-col gap-2 rounded-md border border-line bg-page p-4 hover:bg-subtle"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-ink">{item.company}</div>
                      <div className="text-[13px] text-ink-secondary">{item.role}</div>
                    </div>
                    <StatusTag status={item.status} />
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-ink-secondary">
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
            <nav
              aria-label="Pagination"
              className="flex flex-wrap items-center justify-between gap-3 pt-2"
            >
              <p className="text-[13px] text-ink-secondary">
                Showing page {pagination.page} of {Math.max(1, pagination.totalPages)} (
                {pagination.total} total)
              </p>
              {pagination.totalPages > 1 && (
                <div className="flex items-center gap-2">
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
