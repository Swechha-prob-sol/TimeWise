import { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Volume2,
  VolumeX,
  X,
  AlertTriangle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { notificationApi } from '../services/api.js';
import { playChime } from '../utils/sound.js';
import { Modal } from './ui/Modal.jsx';

export default function NotificationModal({ open, onClose, onUpdated }) {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [permission, setPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default',
  );

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationApi.list();
      setNotifications(res.notifications || []);
      setUnread(res.unread || 0);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadNotifications();
    }
  }, [open]);

  // Request browser notification permission
  const handleRequestPermission = async () => {
    if ('Notification' in window) {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        new Notification('TimeWise Notifications Active', {
          body: 'You will now receive smart deadline and reminder alerts.',
          icon: '/favicon.svg',
        });
        playChime('default');
      }
    }
  };

  const handleMarkRead = async (id) => {
    await notificationApi.read(id);
    loadNotifications();
    if (onUpdated) onUpdated();
  };

  const handleReadAll = async () => {
    await notificationApi.readAll();
    loadNotifications();
    if (onUpdated) onUpdated();
  };

  const handleSnooze = async (id) => {
    await notificationApi.snooze(id, 15);
    playChime('default');
    loadNotifications();
    if (onUpdated) onUpdated();
  };

  const handleDismiss = async (id) => {
    await notificationApi.dismiss(id);
    loadNotifications();
    if (onUpdated) onUpdated();
  };

  return (
    <Modal open={open} onClose={onClose} title="Notification Center">
      <div className="space-y-4">
        {/* Browser Permission Banner */}
        {permission !== 'granted' && 'Notification' in window && (
          <div className="flex items-center justify-between rounded-xl bg-brand-soft p-3 text-xs text-brand">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 shrink-0" />
              <span>Enable browser alerts for upcoming deadlines</span>
            </div>
            <button
              onClick={handleRequestPermission}
              className="btn-primary !h-7 !px-2.5 !text-xs whitespace-nowrap"
            >
              Enable
            </button>
          </div>
        )}

        {/* Audio test & Read all toolbar */}
        <div className="flex items-center justify-between border-b border-line pb-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">
              {unread} unread notice{unread !== 1 ? 's' : ''}
            </span>
            <button
              onClick={() => playChime('default')}
              className="btn-ghost !h-6 !px-1.5 !text-[11px] text-muted hover:text-ink"
              title="Test sound alert chime"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Test Chime</span>
            </button>
          </div>

          {unread > 0 && (
            <button
              onClick={handleReadAll}
              className="font-medium text-brand hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        {/* List of notifications */}
        <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
          {notifications.length === 0 && (
            <div className="py-8 text-center text-xs text-muted">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
              No notifications yet. You're all caught up!
            </div>
          )}

          {notifications.map((n) => {
            const isUnread = !n.read_at;
            const isOverdueKind = n.kind === 'overdue';

            return (
              <div
                key={n.id}
                className={`rounded-xl border p-3 transition ${
                  isUnread
                    ? 'border-brand/40 bg-brand-soft/20'
                    : 'border-line bg-surface'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {isOverdueKind ? (
                      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-red-500" />
                    ) : (
                      <Bell className="h-4 w-4 mt-0.5 shrink-0 text-brand" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-ink">{n.title}</p>
                      {n.body && (
                        <p className="mt-0.5 text-[11px] text-muted">{n.body}</p>
                      )}
                      <p className="mt-1 text-[10px] text-muted">
                        {new Date(n.created_at).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleSnooze(n.id)}
                      className="btn-ghost !h-7 !px-1.5 !text-[11px] text-muted hover:text-ink"
                      title="Snooze 15 minutes"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Snooze</span>
                    </button>

                    {isUnread && (
                      <button
                        onClick={() => handleMarkRead(n.id)}
                        className="btn-ghost !h-7 !w-7 !p-0 text-emerald-500"
                        title="Mark read"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      onClick={() => handleDismiss(n.id)}
                      className="btn-ghost !h-7 !w-7 !p-0 text-muted hover:text-red-400"
                      title="Dismiss"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
