import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
}

export function useGlobalShortcuts(enabled: boolean): void {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditableElement(event.target)
      ) {
        return;
      }

      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        navigate('/applications/new');
        return;
      }

      if (event.key === '/') {
        event.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>('[data-search-input="true"]');
        if (searchInput) {
          searchInput.focus();
          return;
        }
        if (location.pathname !== '/applications') {
          navigate('/applications', { state: { focusSearch: true } });
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [enabled, location.pathname, navigate]);
}
