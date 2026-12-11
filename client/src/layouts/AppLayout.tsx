import { Columns3, LayoutDashboard, List, LogOut, Menu as MenuIcon, Plus, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import styles from './AppLayout.module.css';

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

  return (
    <div className={styles.shell}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>
      {drawerOpen && <div className={styles.backdrop} aria-hidden="true" onClick={closeDrawer} />}

      <aside
        aria-label="Primary navigation"
        className={`${styles.sidebar} ${drawerOpen ? styles.sidebarOpen : ''}`.trim()}
      >
        <div className={styles.brandRow}>
          <Link to="/" className={styles.brand} onClick={closeDrawer}>
            <span>ApplyTrack</span>
          </Link>
          <button
            type="button"
            className={styles.mobileClose}
            aria-label="Close navigation menu"
            onClick={closeDrawer}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.nav}>
          <NavLink
            to="/"
            end
            onClick={closeDrawer}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`.trim()
            }
          >
            <LayoutDashboard size={16} aria-hidden="true" />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/applications"
            onClick={closeDrawer}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`.trim()
            }
          >
            <List size={16} aria-hidden="true" />
            <span>Applications</span>
          </NavLink>

          <NavLink
            to="/board"
            onClick={closeDrawer}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`.trim()
            }
          >
            <Columns3 size={16} aria-hidden="true" />
            <span>Board</span>
          </NavLink>

          <Link to="/applications/new" className={styles.newAction} onClick={closeDrawer}>
            <Plus size={16} aria-hidden="true" />
            <span>New application</span>
          </Link>
        </nav>

        {user && (
          <div className={styles.userFooter}>
            <div className={styles.userInfo}>
              <p className={styles.userName}>{user.name}</p>
              <p className={styles.userEmail}>{user.email}</p>
            </div>
            {onLogout && (
              <button
                type="button"
                className={styles.logoutButton}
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

      <div className={styles.mainWrap}>
        <header className={styles.mobileHeader}>
          <button
            type="button"
            className={styles.menuToggle}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon size={18} aria-hidden="true" />
          </button>
          <Link to="/" className={styles.brand}>
            <span>ApplyTrack</span>
          </Link>
          <span style={{ width: 34 }} aria-hidden="true" />
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className={`${styles.main} ${styles[maxWidth]}`.trim()}
        >
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}
