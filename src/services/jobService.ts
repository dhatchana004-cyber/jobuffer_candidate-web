import api from './api';
import { Job } from '../types';

/**
 * Extract readable skill names from either plain strings or Prisma JobSkill join objects.
 */
export const normalizeJobSkills = (skills: unknown): string[] => {
  if (!Array.isArray(skills)) return [];
  return skills
    .map((item: any) =>
      typeof item === 'string'
        ? item.trim()
        : String(item?.skill?.name || item?.name || '').trim()
    )
    .filter(Boolean);
};

/**
 * Identify whether a job comes from an external verified partner rather than direct recruiter DB posting.
 */
export const isPartnerJob = (job?: Job | null): boolean => {
  if (!job) return false;
  const id = String(job.id || '');
  return Boolean(
    job.isExternal ||
    job.source === 'Verified Partner' ||
    job.source === 'Partner' ||
    job.source === 'Jobvetta' ||
    id.startsWith('jobvetta_') ||
    id.startsWith('jv_') ||
    (job.externalUrl && !job.externalUrl.includes('/api/jobs'))
  );
};

/**
 * Resolve a clean display name for the candidate's attached resume file.
 */
export const getCleanResumeDisplayName = (resumeUrl?: string | null, resumeName?: string | null): string | null => {
  const candidates = [resumeName, resumeUrl ? resumeUrl.split(/[\\/]/).pop() : null];
  for (const raw of candidates) {
    if (!raw) continue;
    const clean = decodeURIComponent(String(raw)).replace(/%20/g, ' ').trim();
    if (!clean) continue;
    if (
      /^[0-9a-f-]{20,}/i.test(clean) ||
      clean.includes('storage.jobbuffer.in') ||
      clean.includes('storage.jobuffer.in') ||
      clean.includes('storage.orassys.in')
    ) {
      continue;
    }
    return clean;
  }
  return null;
};

/**
 * Resolve stored resume path/URL into a fetchable / iframe-ready URL.
 */
export const resolveResumeUrl = (url?: string | null): string => {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

/**
 * Format annual CTC / salary range consistently across job cards and detail screens.
 */
export const formatJobSalary = (job?: Job | null): string => {
  if (!job) return 'Competitive / Negotiable';
  if (job.salary) return job.salary;
  if (job.salaryMin && job.salaryMax) {
    return `₹${job.salaryMin.toLocaleString()} - ₹${job.salaryMax.toLocaleString()}`;
  }
  if (job.salaryMin) return `₹${job.salaryMin.toLocaleString()} PA`;
  if (job.salaryRange) return job.salaryRange;
  return 'Competitive / Negotiable';
};

/**
 * Normalize a job payload returned by the backend API before UI consumption.
 */
export const normalizeJob = (job: any): Job => {
  if (!job) return job;
  return {
    ...job,
    source: job.source === 'Jobvetta' ? 'Verified Partner' : job.source,
    skills: normalizeJobSkills(job.skills),
  };
};

export const jobService = {
  getJobs: async (params?: {
    search?: string;
    location?: string;
    jobType?: string;
    experience?: string;
    salary?: string;
    urgent?: boolean;
    limit?: number;
  }): Promise<Job[]> => {
    const res = await api.get('/jobs', {
      params: {
        search: params?.search,
        location: params?.location,
        urgent: params?.urgent ? '1' : undefined,
        limit: params?.limit || 1000,
      },
    });

    let jobList: any[] = [];
    if (Array.isArray(res.data)) {
      jobList = res.data;
    } else if (Array.isArray(res.data?.data)) {
      jobList = res.data.data;
    } else if (Array.isArray(res.data?.jobs)) {
      jobList = res.data.jobs;
    }

    // Normalize job payloads (source label + skills) and deduplicate by ID
    const seen = new Set<string>();
    return jobList
      .filter((j) => {
        const id = String(j.id || j._id || j.jobId || '');
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      })
      .map(normalizeJob);
  },

  getJobById: async (id: string): Promise<Job> => {
    const res = await api.get(`/jobs/${id}`);
    const job = res.data?.data || res.data;
    return normalizeJob(job);
  },

  applyForJob: async (jobId: string, data?: Record<string, any>) => {
    const res = await api.post(`/jobs/${jobId}/apply`, data);
    return res.data;
  },

  checkApplicationStatus: async (jobId: string, params?: { userId?: string; email?: string }) => {
    const res = await api.get('/applications/check', {
      params: {
        jobId,
        userId: params?.userId,
        email: params?.email,
      },
    });
    return res.data;
  },
};

export default jobService;
