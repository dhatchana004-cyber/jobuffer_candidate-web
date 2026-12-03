import api from './api';
import { User } from '../types';

export const authService = {
  login: async (credentials: { email: string; password: string }) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },

  register: async (data: { name: string; email: string; password: string; phone?: string; role?: string }) => {
    const res = await api.post('/auth/register', {
      ...data,
      role: 'CANDIDATE',
    });
    return res.data;
  },

  verifyOtp: async (data: { email: string; otp: string }) => {
    const res = await api.post('/auth/verify-otp', data);
    return res.data;
  },

  resendOtp: async (email: string, type?: string) => {
    const res = await api.post('/auth/resend-otp', { email, type });
    return res.data;
  },

  forgotPassword: async (email: string) => {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data;
  },

  resetPassword: async (data: { email: string; otp: string; newPassword: string }) => {
    const res = await api.post('/auth/reset-password', data);
    return res.data;
  },

  getMe: async (): Promise<User> => {
    const res = await api.get('/auth/me');
    return res.data;
  },
};

export default authService;
