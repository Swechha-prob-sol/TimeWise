import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { setMutationListener } from '../services/api.js';
import { Check, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

const SaveStatusContext = createContext({
  status: 'idle', // 'idle' | 'saving' | 'saved' | 'error'
  errorMsg: '',
  retry: () => {},
});

export function SaveStatusProvider({ children }) {
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastRetryFn, setLastRetryFn] = useState(null);
  const activeCount = useRef(0);
  const hideTimer = useRef(null);

  useEffect(() => {
    setMutationListener({
      onStart: () => {
        activeCount.current += 1;
        if (hideTimer.current) clearTimeout(hideTimer.current);
        setStatus('saving');
        setErrorMsg('');
      },
      onSuccess: () => {
        activeCount.current = Math.max(0, activeCount.current - 1);
        if (activeCount.current === 0) {
          setStatus('saved');
          if (hideTimer.current) clearTimeout(hideTimer.current);
          hideTimer.current = setTimeout(() => {
            setStatus('idle');
          }, 2400);
        }
      },
      onError: (err, retryFn) => {
        activeCount.current = Math.max(0, activeCount.current - 1);
        setStatus('error');
        setErrorMsg(err.message || 'Failed to save changes.');
        setLastRetryFn(() => retryFn);
      },
    });

    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const handleRetry = async () => {
    if (lastRetryFn) {
      setStatus('saving');
      try {
        await lastRetryFn();
      } catch (err) {
        setStatus('error');
        setErrorMsg(err.message || 'Retry failed.');
      }
    }
  };

  return (
    <SaveStatusContext.Provider value={{ status, errorMsg, retry: handleRetry }}>
      {children}
      <SaveStatusIndicator status={status} errorMsg={errorMsg} onRetry={handleRetry} />
    </SaveStatusContext.Provider>
  );
}

export function SaveStatusIndicator({ status, errorMsg, onRetry }) {
  if (status === 'idle') return null;

  return (
    <aside
      aria-label="Cloud synchronization status"
      className="fixed bottom-20 right-4 z-40 animate-rise lg:bottom-6 lg:right-36"
    >
      {status === 'saving' && (
        <div className="glass-panel flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
          <span>Saving to database…</span>
        </div>
      )}

      {status === 'saved' && (
        <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-4 py-2 text-xs font-medium text-emerald-600 shadow-neu backdrop-blur dark:border-emerald-500/20 dark:bg-emerald-900/40 dark:text-emerald-400">
          <Check className="h-3.5 w-3.5" />
          <span>Saved</span>
        </div>
      )}

      {status === 'error' && (
        <div className="flex items-center gap-2 rounded-full border border-red-200 bg-red-50/90 px-4 py-2 text-xs font-medium text-red-600 shadow-neu backdrop-blur dark:border-red-500/20 dark:bg-red-900/40 dark:text-red-300">
          <AlertCircle className="h-3.5 w-3.5" />
          <span className="max-w-[200px] truncate">{errorMsg || 'Failed to save'}</span>
          <button
            onClick={onRetry}
            className="flex items-center gap-1 font-bold underline hover:opacity-80"
          >
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}
    </aside>
  );
}

export const useSaveStatus = () => useContext(SaveStatusContext);
