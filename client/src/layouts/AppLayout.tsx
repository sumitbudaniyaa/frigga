import { Columns3, LayoutDashboard, List, LogOut, Menu as MenuIcon, Plus, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

export interface AppLayoutUser {
  name: string;
  email: string;
}

export interface AppLayoutProps {
  user?: AppLayoutUser | null;
  onLogout?: () => void;
  maxWidth?: 'narrow' | 'wide';
  children?: ReactNode;
}

export function AppLayout({ user, onLogout, maxWidth = 'wide', children }: AppLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const closeDrawer = () => setDrawerOpen(false);

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex h-8 items-center gap-2 rounded-md px-2 text-[13px] transition-colors duration-100 ${
      isActive
        ? 'bg-active font-medium text-ink'
        : 'text-ink-secondary hover:bg-hover hover:text-ink'
    }`;

  return (
    <div className="flex min-h-screen bg-page">
      <a
        href="#main-content"
        className="fixed top-2 -left-[9999px] z-[80] rounded-md bg-accent px-3 py-2 text-[13px] font-medium text-white focus:left-2"
      >
        Skip to main content
      </a>
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[39] hidden bg-backdrop max-[768px]:block"
          aria-hidden="true"
          onClick={closeDrawer}
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed top-0 bottom-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-subtle px-3 py-4 transition-transform duration-150 max-[768px]:shadow-floating ${
          drawerOpen ? 'max-[768px]:translate-x-0' : 'max-[768px]:-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-2 pt-1 pb-4">
          <Link
            to="/"
            className="inline-flex items-center text-[15px] font-semibold text-ink"
            onClick={closeDrawer}
          >
            <span>ApplyTrack</span>
          </Link>
          <button
            type="button"
            className="hidden h-7 w-7 items-center justify-center rounded border-none bg-transparent text-ink-secondary max-[768px]:inline-flex"
            aria-label="Close navigation menu"
            onClick={closeDrawer}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5">
          <NavLink to="/" end onClick={closeDrawer} className={navItemClass}>
            <LayoutDashboard size={16} aria-hidden="true" />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/applications" onClick={closeDrawer} className={navItemClass}>
            <List size={16} aria-hidden="true" />
            <span>Applications</span>
          </NavLink>

          <NavLink to="/board" onClick={closeDrawer} className={navItemClass}>
            <Columns3 size={16} aria-hidden="true" />
            <span>Board</span>
          </NavLink>

          <Link
            to="/applications/new"
            className="mt-3 flex h-8 items-center gap-2 rounded-md px-2 text-[13px] font-medium text-accent hover:bg-accent-subtle"
            onClick={closeDrawer}
          >
            <Plus size={16} aria-hidden="true" />
            <span>New application</span>
          </Link>
        </nav>

        {user && (
          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-ink">{user.name}</p>
              <p className="truncate text-xs text-ink-tertiary">{user.email}</p>
            </div>
            {onLogout && (
              <button
                type="button"
                className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded border-none bg-transparent text-ink-secondary hover:bg-hover hover:text-ink"
                aria-label="Log out"
                title="Log out"
                onClick={onLogout}
              >
                <LogOut size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </aside>

      <div className="ml-60 min-w-0 flex-1 max-[768px]:ml-0">
        <header className="hidden items-center justify-between border-b border-line bg-page px-4 py-3 max-[768px]:flex">
          <button
            type="button"
            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-line bg-page text-ink"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon size={18} aria-hidden="true" />
          </button>
          <Link to="/" className="inline-flex items-center text-[15px] font-semibold text-ink">
            <span>ApplyTrack</span>
          </Link>
          <span className="w-[34px]" aria-hidden="true" />
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className={`mx-auto px-12 py-16 outline-none max-[1024px]:px-8 max-[1024px]:py-12 max-[768px]:px-4 max-[768px]:py-6 ${
            maxWidth === 'narrow' ? 'max-w-[900px]' : 'max-w-[1200px]'
          }`}
        >
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}
