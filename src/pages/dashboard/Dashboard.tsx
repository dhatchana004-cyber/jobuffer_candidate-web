import React, { useState, useEffect, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { 
  Briefcase, Search, TrendingUp, CheckCircle2, 
  Crown, Star, ChevronRight, Zap
} from 'lucide-react';
import { Job } from '../../types';
import { useAuth } from '../../context/AuthContext';
import jobService, { normalizeJobSkills } from '../../services/jobService';
import applicationService from '../../services/applicationService';
import JobCard from '../../components/cards/JobCard';

const FILTER_CHIPS = [
  'All Jobs',
  '🌐 Verified Openings',
  '🏢 Direct Employers',
  '⚡ 1-Click Apply',
  '🎯 90%+ Match',
  '🏡 Full Time',
  '📍 Chennai',
];

export const Dashboard: React.FC = () => {
  const { user, isProUser } = useAuth();
  const { openProModal } = useOutletContext<{ openProModal: () => void }>();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChip, setSelectedChip] = useState('All Jobs');

  // Stats matching the 4-stage ATS pipeline shown in Candidate Mobile & Recruiter Web
  const [stats, setStats] = useState({
    applied: 0,
    applicationViewed: 0,
    shortlisted: 0,
    notShortlisted: 0,
    total: 0,
  });

  const fetchDashboardData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoadingJobs(true);
      const [fetchedJobs, fetchedApps] = await Promise.allSettled([
        jobService.getJobs({ limit: 1000 }),
        applicationService.getMyApplications({ userId: user?.id, email: user?.email }),
      ]);

      if (fetchedJobs.status === 'fulfilled') {
        setJobs(fetchedJobs.value);
      }

      if (fetchedApps.status === 'fulfilled') {
        const apps = fetchedApps.value;
        const appliedCount = apps.filter((a) => !a.status || ['APPLIED', 'UNDER REVIEW'].includes(a.status.toUpperCase())).length;
        const viewedCount = apps.filter((a) => ['SCREENING', 'VIEWED', 'APPLICATION_VIEWED', 'APPLICATION VIEWED'].includes(a.status?.toUpperCase() || '')).length;
        const shortlistedCount = apps.filter((a) => ['SHORTLISTED', 'INTERVIEW', 'SELECTED', 'HIRED', 'OFFER'].includes(a.status?.toUpperCase() || '')).length;
        const notShortlistedCount = apps.filter((a) => ['REJECTED', 'NOT_SHORTLISTED', 'NOT SHORTLISTED'].includes(a.status?.toUpperCase() || '')).length;

        setStats({
          applied: appliedCount,
          applicationViewed: viewedCount,
          shortlisted: shortlistedCount,
          notShortlisted: notShortlistedCount,
          total: apps.length,
        });
      }
    } catch (err) {
      console.warn('Dashboard fetch notice:', err);
    } finally {
      if (!silent) setLoadingJobs(false);
    }
  }, [user?.id, user?.email]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchDashboardData(true);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchDashboardData]);

  // Filter combined direct & partner jobs based on search & chips
  const filteredJobs = jobs.filter((j) => {
    const isPartnerJob = Boolean(j.isExternal || j.source === 'Verified Partner' || j.source === 'Partner' || j.source === 'Jobvetta' || j.id.startsWith('jobvetta_') || j.id.startsWith('jv_'));

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = j.title.toLowerCase().includes(q);
      const matchComp = (j.company?.name || '').toLowerCase().includes(q);
      const matchLoc = (j.location || '').toLowerCase().includes(q);
      const matchSkills = normalizeJobSkills(j.skills).some((s) => s.toLowerCase().includes(q));
      if (!matchTitle && !matchComp && !matchLoc && !matchSkills) return false;
    }

    // Chip filter
    if (selectedChip === 'All Jobs') return true;
    if (selectedChip === '🌐 Verified Openings') return isPartnerJob;
    if (selectedChip === '🏢 Direct Employers') return !isPartnerJob;
    if (selectedChip === '⚡ 1-Click Apply') return true;
    if (selectedChip === '🎯 90%+ Match') return j.skills && j.skills.length > 2;
    if (selectedChip === '🏡 Full Time') return j.jobType?.toLowerCase().includes('full') || !j.jobType;
    if (selectedChip === '📍 Chennai') return j.location?.toLowerCase().includes('chennai');
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
      
      {/* 1. Header & Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Hello {user?.name ? user.name.split(' ')[0] : 'Candidate'}</span>
            <span>👋</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Discover verified tech openings across India & track your applications in real-time.
          </p>
        </div>

        {/* Profile Strength / Resume CTA Pill */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-2.5 sm:p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="relative w-10 h-10 flex items-center justify-center">
            <svg className="w-10 h-10 transform -rotate-90">
              <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" className="text-slate-100 dark:text-slate-700" fill="transparent" />
              <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" className="text-indigo-600 dark:text-indigo-400" strokeDasharray={100} strokeDashoffset={100 - (user?.profileCompletion ?? 20)} strokeLinecap="round" fill="transparent" />
            </svg>
            <span className="absolute text-[11px] font-black text-slate-800 dark:text-slate-200">
              {user?.profileCompletion ?? 20}%
            </span>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Profile Strength
            </p>
            <Link to="/profile" className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5">
              <span>{user?.resume ? 'Update Resume' : 'Upload Resume (+20%)'}</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Pro Membership Banner */}
      {isProUser() ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300 dark:border-amber-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Crown className="w-6 h-6 fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900 dark:text-white">JoBuffer PRO Active</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200">VERIFIED</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Unlimited 1-Click Applies & Priority Recruiter Spotlight active
              </p>
            </div>
          </div>
          <Link to="/subscriptions" className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline">
            Manage Plan →
          </Link>
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white shadow-md relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative z-10 space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1">
                <Crown className="w-3 h-3 fill-slate-950" />
                Special Offer
              </span>
              <span className="text-xs font-semibold text-indigo-200">From ₹299/mo</span>
            </div>
            <h3 className="text-lg font-black tracking-tight">
              Upgrade to JoBuffer PRO ⚡
            </h3>
            <p className="text-xs text-indigo-200 max-w-xl">
              Unlock 1-Click Instant Apply, 100 applications/day, ATS resume optimizer & priority recruiter review.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2">
            <button
              onClick={openProModal}
              className="py-2.5 px-5 rounded-xl font-extrabold text-xs text-slate-950 bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-400 hover:to-amber-500 shadow-md transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>Pay &amp; Activate PRO 🔒</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Real-Time Application Tracking Stats (4-stage pipeline matching Mobile App) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        
        {/* Applied */}
        <Link to="/applications?tab=Applied" className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs hover:border-blue-300 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Applied</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{stats.applied}</span>
            <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">Sent to HR</span>
          </div>
        </Link>

        {/* Application Viewed */}
        <Link to="/applications?tab=Application+Viewed" className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs hover:border-amber-300 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Application Viewed</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{stats.applicationViewed}</span>
            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">Seen by HR</span>
          </div>
        </Link>

        {/* Shortlisted */}
        <Link to="/applications?tab=Shortlisted" className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs hover:border-emerald-300 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Shortlisted</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center">
              <Star className="w-4 h-4 fill-emerald-600 dark:fill-emerald-400" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{stats.shortlisted}</span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Resume Passed</span>
          </div>
        </Link>

        {/* Not Shortlisted */}
        <Link to="/applications?tab=Not+Shortlisted" className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs hover:border-rose-300 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Not Shortlisted</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{stats.notShortlisted}</span>
            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">Not Selected</span>
          </div>
        </Link>
      </div>

      {/* 4. Search & Filter Section */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={`Search ${jobs.length > 0 ? `${jobs.length}` : 'verified'} live tech jobs (e.g. Python, React, Zoho, Swiggy, Chennai)...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 shadow-xs"
          />
        </div>

        {/* Chips Filter Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {FILTER_CHIPS.map((chip) => {
            const isSelected = selectedChip === chip;
            const displayLabel = chip === 'All Jobs' ? `All (${jobs.length})` : chip;
            return (
              <button
                key={chip}
                onClick={() => setSelectedChip(chip)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                {displayLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Recommended Jobs Feed */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Verified Tech Openings</span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400">
                {filteredJobs.length} available
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verified tech openings (updated daily) + direct employer postings synchronized with JoBuffer Recruiter Web
            </p>
          </div>

          <Link
            to="/jobs"
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1"
          >
            <span>View All ({jobs.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loadingJobs ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 animate-pulse p-5">
                <div className="flex gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
                    <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-700 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-10 text-center border border-slate-200 dark:border-slate-700">
            <Briefcase className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              No matching jobs found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Try adjusting your search terms or clearing the filter chips
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedChip('All Jobs');
              }}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 transition-all cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredJobs.slice(0, 36).map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
