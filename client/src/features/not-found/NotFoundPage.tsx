import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui';
import { useAuth } from '../../context/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="mx-auto flex min-h-[55vh] max-w-[520px] flex-col items-start justify-center gap-3">
      <span className="text-[13px] font-semibold text-ink-tertiary">404</span>
      <h1 className="text-[32px] leading-tight font-bold">Page not found</h1>
      <p className="text-[15px] text-ink-secondary">
        The page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-2">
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
