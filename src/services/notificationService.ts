import api from './api';
import { NotificationItem } from '../types';

export const notificationService = {
  getNotifications: async (params?: { userId?: string; email?: string }): Promise<NotificationItem[]> => {
    try {
      const res = await api.get('/notifications', { params });
      if (Array.isArray(res.data)) return res.data;
      if (Array.isArray(res.data?.notifications)) return res.data.notifications;
      if (Array.isArray(res.data?.data)) return res.data.data;
    } catch (err) {
      console.warn('[Notifications] Fetch error:', err);
    }
    return [];
  },

  markAsRead: async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {}
  },

  markAllAsRead: async (params?: { userId?: string; email?: string }) => {
    try {
      await api.post('/notifications/read-all', params || {});
    } catch {}
  },
};

export default notificationService;
