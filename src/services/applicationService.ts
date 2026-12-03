import api from './api';
import { Application } from '../types';

export const applicationService = {
  getMyApplications: async (params?: { userId?: string; email?: string }): Promise<Application[]> => {
    let res;
    try {
      res = await api.get('/applications/my', { params });
    } catch {
      res = await api.get('/applications', { params });
    }

    const apps = Array.isArray(res.data) ? res.data : (res.data?.data || []);

    // Deduplicate by jobId / id
    const seen = new Set<string>();
    return apps.filter((app: any) => {
      const key = String(app.jobId || app.job?.id || app.id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  },

  getApplicationDetails: async (
    applicationId: string,
    params?: { userId?: string; email?: string }
  ): Promise<Application | null> => {
    try {
      const res = await api.get(`/applications/${applicationId}`, { params });
      return res.data?.application || res.data?.data || res.data || null;
    } catch {
      // Fallback: search candidate's application list by id or jobId
      const list = await applicationService.getMyApplications(params);
      return (
        list.find(
          (a) => String(a.id) === String(applicationId) || String(a.jobId) === String(applicationId)
        ) || null
      );
    }
  },

  withdrawApplication: async (applicationId: string): Promise<void> => {
    await api.delete(`/applications/${applicationId}`);
  },
};

export default applicationService;
