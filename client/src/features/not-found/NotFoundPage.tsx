import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui';
import { useAuth } from '../../context/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className={styles.page}>
      <span className={styles.code}>404</span>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.description}>
        The page you are looking for does not exist or has been moved.
      </p>
      <div className={styles.actions}>
        <Button
          variant="primary"
          onClick={() => navigate(isAuthenticated ? '/' : '/login', { replace: true })}
        >
          {isAuthenticated ? 'Go to Dashboard' : 'Go to Sign in'}
        </Button>
      </div>
    </div>
  );
}
