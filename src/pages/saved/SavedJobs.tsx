import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Briefcase } from 'lucide-react';
import { Job } from '../../types';
import { useAuth } from '../../context/AuthContext';
import jobService, { normalizeJob } from '../../services/jobService';
import api from '../../services/api';
import JobCard from '../../components/cards/JobCard';

export const SavedJobs: React.FC = () => {
  const { savedJobIds, user, refreshProfile } = useAuth();
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [backendSavedJobs, setBackendSavedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSavedData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const [jobsRes, savedRes] = await Promise.allSettled([
          jobService.getJobs({ limit: 1000 }),
          api.get('/candidates/saved-jobs', {
            params: { userId: user?.id, email: user?.email },
          }),
        ]);

        if (jobsRes.status === 'fulfilled') {
          setAllJobs(jobsRes.value);
        }

        if (savedRes.status === 'fulfilled' && Array.isArray(savedRes.value.data?.jobs)) {
          setBackendSavedJobs(savedRes.value.data.jobs.map(normalizeJob));
        }
      } catch (e) {
        console.warn('Saved jobs fetch notice:', e);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user?.id, user?.email]
  );

  useEffect(() => {
    void fetchSavedData();
  }, [fetchSavedData]);

  useEffect(() => {
    const handleFocusSync = () => {
      if (document.visibilityState === 'visible') {
        void refreshProfile();
        void fetchSavedData(true);
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [fetchSavedData, refreshProfile]);

  const seenIds = new Set<string>();
  const savedJobs = [
    ...backendSavedJobs.filter((j) => savedJobIds.includes(String(j.id))),
    ...allJobs.filter((j) => savedJobIds.includes(String(j.id))),
  ].filter((j) => {
    const id = String(j.id || '');
    if (!id || seenIds.has(id)) return false;
    seenIds.add(id);
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <span>Saved Jobs</span>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400">
            {savedJobs.length} bookmarked
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Review saved positions and submit applications whenever you are ready
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 animate-pulse" />
          ))}
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700">
          <Bookmark className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            No saved jobs yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Click the bookmark icon on any job card to save it to this list for later review.
          </p>
          <Link
            to="/jobs"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-all"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Discover Jobs</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedJobs;
