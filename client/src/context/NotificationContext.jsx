import { createContext, useContext, useState, useEffect } from 'react';
import { notificationApi } from '../services/api.js';
import NotificationModal from '../components/NotificationModal.jsx';
import { playChime } from '../utils/sound.js';

const NotificationContext = createContext({
  unreadCount: 0,
  openNotifications: () => {},
  reloadNotifications: () => {},
});

export function NotificationProvider({ children }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const reload = async () => {
    try {
      const res = await notificationApi.list();
      const newUnread = res.unread || 0;
      if (newUnread > unreadCount && unreadCount !== 0) {
        // Play chime on new incoming notification
        playChime('default');
      }
      setUnreadCount(newUnread);
    } catch {
      // Ignored if user not logged in or server starting
    }
  };

  useEffect(() => {
    reload();
    const interval = setInterval(reload, 25000); // Poll notifications every 25s
    return () => clearInterval(interval);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        openNotifications: () => setModalOpen(true),
        reloadNotifications: reload,
      }}
    >
      {children}
      <NotificationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onUpdated={reload}
      />
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
