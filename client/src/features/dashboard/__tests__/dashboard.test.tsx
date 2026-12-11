import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ApplicationStats } from '../../../api/applications';
import { ToastProvider } from '../../../components/ui';
import { AuthProvider } from '../../../context/AuthProvider';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../lib/constants';
import { AppRoutes } from '../../../routes';

const MOCK_USER = {
  id: 'user-1',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
};

const POPULATED_STATS: ApplicationStats = {
  total: 5,
  byStatus: {
    wishlist: 1,
    applied: 2,
    interviewing: 1,
    offer: 1,
    rejected: 0,
    withdrawn: 0,
  },
  responseRate: 50,
  overdueFollowUps: 2,
  upcomingFollowUps: [
    {
      id: 'app-1',
      company: 'Linear',
      role: 'Frontend Engineer',
      status: 'interviewing',
      followUpDate: '2026-12-15T00:00:00.000Z',
    },
  ],
  weeklyApplications: [
    { weekStart: '2026-10-19', count: 0 },
    { weekStart: '2026-10-26', count: 1 },
    { weekStart: '2026-11-02', count: 0 },
    { weekStart: '2026-11-09', count: 2 },
    { weekStart: '2026-11-16', count: 0 },
    { weekStart: '2026-11-23', count: 1 },
    { weekStart: '2026-11-30', count: 0 },
    { weekStart: '2026-12-07', count: 1 },
  ],
};

const EMPTY_STATS: ApplicationStats = {
  total: 0,
  byStatus: {
    wishlist: 0,
    applied: 0,
    interviewing: 0,
    offer: 0,
    rejected: 0,
    withdrawn: 0,
  },
  responseRate: 0,
  overdueFollowUps: 0,
  upcomingFollowUps: [],
  weeklyApplications: [
    { weekStart: '2026-10-19', count: 0 },
    { weekStart: '2026-10-26', count: 0 },
    { weekStart: '2026-11-02', count: 0 },
    { weekStart: '2026-11-09', count: 0 },
    { weekStart: '2026-11-16', count: 0 },
    { weekStart: '2026-11-23', count: 0 },
    { weekStart: '2026-11-30', count: 0 },
    { weekStart: '2026-12-07', count: 0 },
  ],
};

const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  window.localStorage.clear();
});

afterAll(() => {
  server.close();
});

function renderAuthenticatedApp(initialEntry = '/') {
  window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-jwt');
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('DashboardPage, keyboard shortcuts, and 404 (MSW)', () => {
  it('renders greeting, stat cards, visual pipeline, overdue link, upcoming follow-ups, and accessible weekly chart', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json({ user: MOCK_USER })),
      http.get('*/api/applications/stats', () => HttpResponse.json({ stats: POPULATED_STATS })),
    );

    renderAuthenticatedApp('/');

    expect(await screen.findByRole('heading', { name: 'Good day, Alice' })).toBeInTheDocument();
    expect(document.title).toBe('Dashboard · ApplyTrack');

    const metricsSection = await screen.findByRole('region', { name: 'Pipeline metrics' });
    expect(within(metricsSection).getByText('50%')).toBeInTheDocument();

    const pipelineSection = screen.getByRole('region', { name: 'Visual pipeline' });
    expect(
      within(pipelineSection).getByRole('img', {
        name: /Pipeline flow from 5 total applications/i,
      }),
    ).toBeInTheDocument();
    expect(within(pipelineSection).getByRole('link', { name: 'Applied: 2 (40%)' })).toHaveAttribute(
      'href',
      '/applications?status=applied',
    );
    expect(
      within(pipelineSection).getByRole('link', { name: 'Interviewing: 1 (20%)' }),
    ).toHaveAttribute('href', '/applications?status=interviewing');
    expect(within(pipelineSection).getByRole('link', { name: 'Rejected: 0 (0%)' })).toHaveAttribute(
      'href',
      '/applications?status=rejected',
    );

    const needsAttentionSection = screen.getByRole('region', { name: 'Needs attention' });
    const overdueLink = within(needsAttentionSection).getByRole('link', {
      name: /2 overdue follow-ups/i,
    });
    expect(overdueLink).toHaveAttribute('href', '/applications?followUp=overdue');

    expect(within(needsAttentionSection).getByRole('link', { name: /Linear/i })).toHaveAttribute(
      'href',
      '/applications/app-1',
    );

    // Accessible data tables backing the pipeline flow & SVG weekly chart
    const pipelineTable = screen.getByRole('table', { name: 'Applications by pipeline stage' });
    expect(within(pipelineTable).getByText('40%')).toBeInTheDocument();

    const chartTable = screen.getByRole('table', {
      name: 'Applications per week for the last 8 weeks',
    });
    expect(within(chartTable).getByText('2026-11-09')).toBeInTheDocument();
  });

  it('renders friendly onboarding state when total applications is 0', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json({ user: MOCK_USER })),
      http.get('*/api/applications/stats', () => HttpResponse.json({ stats: EMPTY_STATS })),
    );

    renderAuthenticatedApp('/');

    expect(
      await screen.findByRole('heading', { name: 'Your job tracker is ready' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add your first application' })).toBeInTheDocument();
  });

  it('supports N and / shortcuts outside inputs and ignores them while typing in inputs', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json({ user: MOCK_USER })),
      http.get('*/api/applications/stats', () => HttpResponse.json({ stats: POPULATED_STATS })),
      http.get('*/api/applications', () =>
        HttpResponse.json({
          items: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
        }),
      ),
    );

    renderAuthenticatedApp('/applications');

    const searchInput = await screen.findByLabelText('Search applications');
    expect(searchInput).not.toHaveFocus();

    // Pressing "/" focuses search
    await user.keyboard('/');
    expect(searchInput).toHaveFocus();

    // Typing "n" inside search input must NOT navigate away
    await user.type(searchInput, 'n');
    expect(searchInput).toHaveValue('n');
    expect(screen.getByRole('heading', { name: 'Applications' })).toBeInTheDocument();

    // Blur input and press "n" -> navigates to New application
    searchInput.blur();
    await user.keyboard('n');
    expect(await screen.findByRole('heading', { name: 'New application' })).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('New application · ApplyTrack');
    });
  });

  it('renders NotFoundPage and updates document.title for unknown routes', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.json({ user: MOCK_USER })));

    renderAuthenticatedApp('/non-existent-route');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(document.title).toBe('Page not found · ApplyTrack');
  });
});
