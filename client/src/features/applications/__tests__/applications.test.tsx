import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Application } from '../../../api/applications';
import { ToastProvider } from '../../../components/ui';
import { ApplicationDetailPage } from '../pages/ApplicationDetailPage';
import { ApplicationFormPage } from '../pages/ApplicationFormPage';
import { ApplicationsPage } from '../pages/ApplicationsPage';
import { BoardPage } from '../pages/BoardPage';

const SAMPLE_APPS: Application[] = [
  {
    id: 'app-1',
    user: 'user-1',
    company: 'Linear',
    role: 'Frontend Engineer',
    location: 'Remote',
    jobUrl: 'https://linear.app/careers',
    status: 'applied',
    appliedDate: '2026-12-08T00:00:00.000Z',
    followUpDate: '2026-12-15T00:00:00.000Z',
    notes: 'Sent portfolio link.',
    statusHistory: [
      { status: 'wishlist', changedAt: '2026-12-07T10:00:00.000Z' },
      { status: 'applied', changedAt: '2026-12-08T10:00:00.000Z' },
    ],
    createdAt: '2026-12-07T10:00:00.000Z',
    updatedAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'app-2',
    user: 'user-1',
    company: 'Vercel',
    role: 'Product Engineer',
    location: 'San Francisco',
    status: 'interviewing',
    appliedDate: '2026-12-05T00:00:00.000Z',
    statusHistory: [{ status: 'interviewing', changedAt: '2026-12-05T10:00:00.000Z' }],
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-09T10:00:00.000Z',
  },
];

const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{`${location.pathname}${location.search}`}</div>;
}

function renderApplicationsRouter(initialEntry = '/applications') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const view = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <LocationProbe />
          <Routes>
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/applications/new" element={<ApplicationFormPage />} />
            <Route path="/applications/:id" element={<ApplicationDetailPage />} />
            <Route path="/applications/:id/edit" element={<ApplicationFormPage />} />
            <Route path="/board" element={<BoardPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );

  return { ...view, queryClient };
}

describe('Applications feature UI (MSW)', () => {
  it('renders applications list and syncs status filter & debounced search to URL params', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('*/api/applications', ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get('status');
        const q = url.searchParams.get('q')?.toLowerCase();

        const filtered = SAMPLE_APPS.filter((item) => {
          if (status && item.status !== status) return false;
          if (q && !item.company.toLowerCase().includes(q)) return false;
          return true;
        });

        return HttpResponse.json({
          items: filtered,
          pagination: { page: 1, limit: 20, total: filtered.length, totalPages: 1 },
        });
      }),
    );

    renderApplicationsRouter('/applications');

    expect(await screen.findByRole('link', { name: 'Linear' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vercel' })).toBeInTheDocument();

    // Status filter updates URL and re-queries API
    await user.selectOptions(screen.getByLabelText('Filter by status'), 'interviewing');

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent(
        '/applications?status=interviewing',
      );
    });
    expect(screen.queryByRole('link', { name: 'Linear' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vercel' })).toBeInTheDocument();

    // Debounced search updates URL after 300ms
    await user.type(screen.getByLabelText('Search applications'), 'ver');
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent(
        '/applications?status=interviewing&q=ver',
      );
    });
  });

  it('validates jobUrl protocol and followUpDate >= appliedDate on form submit', async () => {
    const user = userEvent.setup();
    renderApplicationsRouter('/applications/new');

    await user.type(screen.getByLabelText(/Company/i), 'Stripe');
    await user.type(screen.getByLabelText(/^Role/i), 'Backend Engineer');
    await user.type(screen.getByLabelText(/Job URL/i), 'javascript:alert(1)');
    await user.type(screen.getByLabelText(/Applied date/i), '2026-12-10');
    await user.type(screen.getByLabelText(/Follow-up date/i), '2026-12-08');

    await user.click(screen.getByRole('button', { name: 'Create application' }));

    expect(
      await screen.findByText('Job URL must be a valid http or https URL'),
    ).toBeInTheDocument();
    expect(screen.getByText('Follow-up date cannot be before applied date')).toBeInTheDocument();
  });

  it('creates an application and redirects to its detail page', async () => {
    const user = userEvent.setup();
    const createdApp: Application = {
      id: 'app-created',
      user: 'user-1',
      company: 'Stripe',
      role: 'Backend Engineer',
      status: 'applied',
      appliedDate: '2026-12-11T00:00:00.000Z',
      statusHistory: [{ status: 'applied', changedAt: '2026-12-11T10:00:00.000Z' }],
      createdAt: '2026-12-11T10:00:00.000Z',
      updatedAt: '2026-12-11T10:00:00.000Z',
    };

    server.use(
      http.post('*/api/applications', () =>
        HttpResponse.json({ application: createdApp }, { status: 201 }),
      ),
      http.get('*/api/applications/app-created', () =>
        HttpResponse.json({ application: createdApp }),
      ),
    );

    renderApplicationsRouter('/applications/new');

    await user.type(screen.getByLabelText(/Company/i), 'Stripe');
    await user.type(screen.getByLabelText(/^Role/i), 'Backend Engineer');
    await user.selectOptions(screen.getByLabelText(/Status/i), 'applied');
    await user.click(screen.getByRole('button', { name: 'Create application' }));

    expect(await screen.findByRole('heading', { name: 'Stripe' })).toBeInTheDocument();
    expect(screen.getByTestId('location-probe')).toHaveTextContent('/applications/app-created');
    expect(screen.getByText('Application added')).toBeInTheDocument();
  });

  it('confirms deletion in a modal before deleting and redirecting to list', async () => {
    const user = userEvent.setup();
    let deleted = false;

    server.use(
      http.get('*/api/applications/app-1', () =>
        HttpResponse.json({ application: SAMPLE_APPS[0] }),
      ),
      http.delete('*/api/applications/app-1', () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
      http.get('*/api/applications', () =>
        HttpResponse.json({
          items: deleted ? [] : SAMPLE_APPS,
          pagination: { page: 1, limit: 20, total: deleted ? 0 : 2, totalPages: deleted ? 0 : 1 },
        }),
      ),
    );

    renderApplicationsRouter('/applications/app-1');

    expect(await screen.findByRole('heading', { name: 'Linear' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Linear?' });
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Delete application' }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/applications');
    });
    expect(deleted).toBe(true);
    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
  });

  it('shows ErrorState on failure and recovers when clicking Try again', async () => {
    const user = userEvent.setup();
    let attempt = 0;

    server.use(
      http.get('*/api/applications', () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Database temporarily unavailable' } },
            { status: 500 },
          );
        }
        return HttpResponse.json({
          items: [SAMPLE_APPS[0]],
          pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
        });
      }),
    );

    renderApplicationsRouter('/applications');

    expect(await screen.findByText('Database temporarily unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: 'Linear' })).toBeInTheDocument();
  });

  it('updates status optimistically from BoardPage card menu and rolls back on error', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('*/api/applications', () =>
        HttpResponse.json({
          items: SAMPLE_APPS,
          pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
        }),
      ),
      http.patch('*/api/applications/app-1', () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL_ERROR', message: 'Status update failed' } },
          { status: 500 },
        ),
      ),
    );

    renderApplicationsRouter('/board');

    const appliedCol = await screen.findByRole('region', { name: 'Applied column' });
    expect(within(appliedCol).getByRole('link', { name: 'Linear' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Move Linear' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to Offer' }));

    // Rolls back to Applied column after PATCH fails and displays error toast
    await waitFor(() => {
      expect(screen.getByText('Status update failed')).toBeInTheDocument();
    });
    expect(
      within(screen.getByRole('region', { name: 'Applied column' })).getByRole('link', {
        name: 'Linear',
      }),
    ).toBeInTheDocument();
  });

  it('shows Page out of range recovery when page exceeds totalPages', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('*/api/applications', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page') ?? '1');
        if (page > 1) {
          return HttpResponse.json({
            items: [],
            pagination: { page, limit: 20, total: 1, totalPages: 1 },
          });
        }
        return HttpResponse.json({
          items: [SAMPLE_APPS[0]],
          pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
        });
      }),
    );

    renderApplicationsRouter('/applications?page=5');

    expect(await screen.findByText('Page out of range')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to page 1' }));

    expect(await screen.findByRole('link', { name: 'Linear' })).toBeInTheDocument();
    expect(screen.getByTestId('location-probe')).toHaveTextContent('/applications');
  });

  it('preserves dirty edits in ApplicationFormPage if the query refetches', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('*/api/applications/app-1', () =>
        HttpResponse.json({ application: SAMPLE_APPS[0] }),
      ),
    );

    const { queryClient } = renderApplicationsRouter('/applications/app-1/edit');

    const companyInput = await screen.findByLabelText(/Company/i);
    expect(companyInput).toHaveValue('Linear');

    await user.clear(companyInput);
    await user.type(companyInput, 'Linear Edited');

    await queryClient.invalidateQueries({ queryKey: ['applications', 'detail', 'app-1'] });
    await waitFor(() => {
      expect(companyInput).toHaveValue('Linear Edited');
    });
  });

  it('shows a truncation notice on BoardPage when total exceeds 100 items', async () => {
    server.use(
      http.get('*/api/applications', () =>
        HttpResponse.json({
          items: SAMPLE_APPS,
          pagination: { page: 1, limit: 100, total: 120, totalPages: 2 },
        }),
      ),
    );

    renderApplicationsRouter('/board');

    expect(
      await screen.findByText(/Showing the 2 most recently updated applications \(of 120 total\)/i),
    ).toBeInTheDocument();
  });
});
