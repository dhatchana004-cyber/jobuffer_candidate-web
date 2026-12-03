import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, Star, Briefcase, Crown, Info, Trash2 } from 'lucide-react';
import { NotificationItem } from '../../types';
import notificationService from '../../services/notificationService';
import { useAuth } from '../../context/AuthContext';

export const Notifications: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'SHORTLIST' | 'PRO'>('ALL');

  const fetchNotifs = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await notificationService.getNotifications({
          userId: user?.id,
          email: user?.email,
        });
        setNotifications(data);
      } catch (e) {
        console.warn('Fetch notifs error:', e);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user?.id, user?.email]
  );

  useEffect(() => {
    void fetchNotifs();
  }, [fetchNotifs]);

  useEffect(() => {
    const handleFocusSync = () => {
      if (document.visibilityState === 'visible') {
        void fetchNotifs(true);
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [fetchNotifs]);

  const handleMarkAllRead = async () => {
    await notificationService.markAllAsRead({ userId: user?.id, email: user?.email });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleMarkOneRead = async (notif: NotificationItem) => {
    if (notif.read) return;
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
    await notificationService.markAsRead(notif.id);
  };

  const filteredNotifs = notifications.filter((n) => {
    if (filter === 'ALL') return true;
    if (filter === 'SHORTLIST') return n.type === 'SHORTLIST' || n.type === 'INTERVIEW';
    if (filter === 'PRO') return n.type === 'PRO';
    return true;
  });

  const getNotifIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'SHORTLIST':
        return <Star className="w-5 h-5 text-amber-500 fill-amber-500" />;
      case 'PRO':
        return <Crown className="w-5 h-5 text-amber-500" />;
      case 'APPLICATION':
        return <Briefcase className="w-5 h-5 text-indigo-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>Notifications</span>
            {notifications.filter((n) => !n.read).length > 0 && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                {notifications.filter((n) => !n.read).length} new
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Recruiter shortlists, interview alerts, and hiring stage updates
          </p>
        </div>

        <button
          onClick={handleMarkAllRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 cursor-pointer self-start sm:self-auto"
        >
          <CheckCheck className="w-4 h-4 text-emerald-500" />
          <span>Mark All Read</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(['ALL', 'SHORTLIST', 'PRO'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              filter === t
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {t === 'ALL' ? 'All Alerts' : t === 'SHORTLIST' ? 'Shortlists & Interviews' : 'JoBuffer Pro'}
          </button>
        ))}
      </div>

      {/* Notification List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 animate-pulse" />
          ))}
        </div>
      ) : filteredNotifs.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700">
          <Bell className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            No notifications in this category
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            You're all caught up! New updates from recruiters will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotifs.map((notif) => (
            <div
              key={notif.id}
              onClick={() => void handleMarkOneRead(notif)}
              className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                notif.read
                  ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  : 'bg-indigo-50/40 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800 shadow-xs cursor-pointer'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-100 dark:border-slate-600 flex items-center justify-center shrink-0 shadow-xs">
                {getNotifIcon(notif.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {notif.title}
                  </h4>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {formatDate(notif.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {notif.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
