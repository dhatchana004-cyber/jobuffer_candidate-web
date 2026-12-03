import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, MapPin, Briefcase, Zap } from 'lucide-react';
import { Job } from '../../types';
import jobService from '../../services/jobService';
import JobCard from '../../components/cards/JobCard';

const JOB_TYPE_FILTERS = ['All', 'Full-time', 'Part-time', 'Remote', 'Hybrid'];
const EXP_LEVELS = ['All', 'Fresher / Entry', '1-3 Years', '3-5 Years', '5+ Years'];

export const JobList: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialLocation = searchParams.get('loc') || '';

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialQuery);
  const [location, setLocation] = useState(initialLocation);
  const [selectedType, setSelectedType] = useState('All');
  const [selectedExp, setSelectedExp] = useState('All');
  const [isUrgentOnly, setIsUrgentOnly] = useState(false);

  const fetchJobs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await jobService.getJobs({
        search: search.trim() || undefined,
        location: location.trim() || undefined,
        urgent: isUrgentOnly,
        limit: 1000,
      });
      setJobs(res);
    } catch (e) {
      console.warn('Fetch jobs error:', e);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, location, isUrgentOnly]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchJobs(true);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchJobs]);

  const filteredJobs = jobs.filter((job) => {

    // Type filter
    if (selectedType !== 'All') {
      const typeStr = (job.jobType || '').toLowerCase();
      if (!typeStr.includes(selectedType.toLowerCase())) return false;
    }

    // Experience filter
    if (selectedExp !== 'All') {
      const expStr = (job.experience || '').toLowerCase();
      if (selectedExp === 'Fresher / Entry' && !expStr.includes('0') && !expStr.includes('fresher') && !expStr.includes('1')) return false;
      if (selectedExp === '1-3 Years' && !expStr.includes('1') && !expStr.includes('2') && !expStr.includes('3')) return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          Explore Job Openings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Search {filteredJobs.length > 0 ? `${filteredJobs.length}` : 'verified'} live tech, product, and engineering roles from verified partners & direct employers
        </p>
      </div>

      {/* Search Bar & Location Input */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Role, skill, or company (e.g. Zoho, React, Python)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
          />
        </div>

        <div className="relative md:col-span-1">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="City, State, or 'Remote'..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsUrgentOnly(!isUrgentOnly)}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isUrgentOnly
                ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            ⚡ Urgent Hiring
          </button>
          <button
            onClick={() => void fetchJobs()}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xs cursor-pointer"
          >
            Search
          </button>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">Job Type:</span>
        {JOB_TYPE_FILTERS.map((t) => (
          <button
            key={t}
            onClick={() => setSelectedType(t)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              selectedType === t
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {t}
          </button>
        ))}

        <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-2 hidden sm:block" />

        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1 hidden sm:inline">Experience:</span>
        {EXP_LEVELS.map((exp) => (
          <button
            key={exp}
            onClick={() => setSelectedExp(exp)}
            className={`hidden sm:inline-block px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              selectedExp === exp
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {exp}
          </button>
        ))}
      </div>

      {/* Jobs Results Counter */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Showing {filteredJobs.length} verified tech openings</span>
      </div>

      {/* Grid of Job Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 animate-pulse p-5" />
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700">
          <Briefcase className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            No job postings match your filters
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Try resetting your search query, location, or filter chips.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setLocation('');
              setSelectedType('All');
              setSelectedExp('All');
              setIsUrgentOnly(false);
            }}
            className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 transition-all cursor-pointer"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
};

export default JobList;
