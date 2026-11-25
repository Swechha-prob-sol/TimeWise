import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Lets any page open the Quick Add dialog and lets pages refresh after something is created.
const QuickAddContext = createContext(null);

export function QuickAddProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [initialType, setInitialType] = useState('task');
  const [version, setVersion] = useState(0);

  const openQuickAdd = useCallback((type = 'task') => { setInitialType(type); setOpen(true); }, []);
  const close = useCallback(() => setOpen(false), []);
  const notifyCreated = useCallback(() => setVersion((v) => v + 1), []);

  const value = useMemo(
    () => ({ open, initialType, version, openQuickAdd, close, notifyCreated }),
    [open, initialType, version, openQuickAdd, close, notifyCreated],
  );
  return <QuickAddContext.Provider value={value}>{children}</QuickAddContext.Provider>;
}

export const useQuickAdd = () => useContext(QuickAddContext);
