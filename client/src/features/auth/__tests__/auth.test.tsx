import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { apiClient } from '../../../api/client';
import { ToastProvider } from '../../../components/ui';
import { AuthProvider } from '../../../context/AuthProvider';
import { useAuth } from '../../../context/useAuth';
import { AUTH_TOKEN_STORAGE_KEY } from '../../../lib/constants';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { PublicOnlyRoute } from '../components/PublicOnlyRoute';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';

const MOCK_USER = {
  id: 'user-1',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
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

function ProtectedApplicationsStub() {
  const { user } = useAuth();
  const location = useLocation();
  return (
    <div>
      <h1>Applications Stub</h1>
      <p data-testid="user-email">{user?.email}</p>
      <p data-testid="current-url">{`${location.pathname}${location.search}`}</p>
      <button
        type="button"
        onClick={() => {
          apiClient.get('/applications').catch(() => undefined);
        }}
      >
        Trigger Protected Call
      </button>
    </div>
  );
}

function renderAuthApp(initialEntry = '/login') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AuthProvider>
            <Routes>
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>
              <Route element={<ProtectedRoute />}>
                <Route path="/" element={<h1>Dashboard Stub</h1>} />
                <Route path="/applications" element={<ProtectedApplicationsStub />} />
              </Route>
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Auth screens and AuthProvider (MSW)', () => {
  it('shows client-side Zod validation messages without calling the API', async () => {
    const user = userEvent.setup();
    renderAuthApp('/login');

    await user.type(screen.getByLabelText(/Email/i), 'invalid-email');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Please enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('redirects back to the originally requested protected route after successful login', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('*/api/auth/login', async () =>
        HttpResponse.json({ user: MOCK_USER, token: 'jwt-token-123' }),
      ),
    );

    renderAuthApp('/applications?status=applied');

    // Unauthenticated user is redirected to /login
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Applications Stub' })).toBeInTheDocument();
    expect(screen.getByTestId('current-url')).toHaveTextContent('/applications?status=applied');
    expect(screen.getByTestId('user-email')).toHaveTextContent('alice@example.com');
    expect(window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe('jwt-token-123');
  });

  it('shows Invalid email or password banner on 401 login error without session-expired toast', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('*/api/auth/login', () =>
        HttpResponse.json(
          {
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Invalid email or password',
            },
          },
          { status: 401 },
        ),
      ),
    );

    renderAuthApp('/login');

    await user.type(screen.getByLabelText(/Email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.queryByText(/Session expired/i)).not.toBeInTheDocument();
  });

  it('maps server 400 validation details onto matching RegisterPage fields', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('*/api/auth/register', () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Validation failed',
              details: {
                email: 'Server says this email domain is blocked',
              },
            },
          },
          { status: 400 },
        ),
      ),
    );

    renderAuthApp('/register');

    await user.type(screen.getByLabelText(/Full name/i), 'Alice Johnson');
    await user.type(screen.getByLabelText(/Email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Server says this email domain is blocked')).toBeInTheDocument();
  });

  it('restores session from stored token via /auth/me and clears session on 401', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'stored-jwt');

    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json({ user: MOCK_USER })),
      http.get('*/api/applications', () =>
        HttpResponse.json(
          { error: { code: 'TOKEN_EXPIRED', message: 'Authentication token has expired' } },
          { status: 401 },
        ),
      ),
    );

    renderAuthApp('/applications');

    expect(screen.getByRole('status')).toHaveTextContent('Restoring your workspace');
    expect(await screen.findByRole('heading', { name: 'Applications Stub' })).toBeInTheDocument();

    // Triggering a protected request that returns 401 clears session, shows toast, and redirects to /login
    await user.click(screen.getByRole('button', { name: 'Trigger Protected Call' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    });
    expect(screen.getByText(/Session expired/i)).toBeInTheDocument();
    expect(window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('redirects authenticated users away from /login via PublicOnlyRoute', async () => {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-jwt');
    server.use(http.get('*/api/auth/me', () => HttpResponse.json({ user: MOCK_USER })));

    renderAuthApp('/login');

    expect(await screen.findByRole('heading', { name: 'Dashboard Stub' })).toBeInTheDocument();
  });

  it('keeps stored token and offers Try again when /auth/me fails with a 500 server error', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'valid-jwt');
    let attempt = 0;

    server.use(
      http.get('*/api/auth/me', () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Backend offline' } },
            { status: 500 },
          );
        }
        return HttpResponse.json({ user: MOCK_USER });
      }),
    );

    renderAuthApp('/applications');

    expect(await screen.findByText('Unable to reach server')).toBeInTheDocument();
    expect(window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe('valid-jwt');

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Applications Stub' })).toBeInTheDocument();
  });
});
