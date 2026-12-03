import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  FileText, Search, RefreshCw, Briefcase, Filter, ChevronRight, CheckCircle2 
} from 'lucide-react';
import { Application } from '../../types';
import { useAuth } from '../../context/AuthContext';
import applicationService from '../../services/applicationService';
import ApplicationCard from '../../components/cards/ApplicationCard';

const TABS = ['All', 'Applied', 'Application Viewed', 'Shortlisted', 'Not Shortlisted'];

export const ApplicationsList: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(tabParam && TABS.includes(tabParam) ? tabParam : 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (tabParam && TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const fetchApps = useCallback(async () => {
    try {
      const data = await applicationService.getMyApplications({
        userId: user?.id,
        email: user?.email,
      });
      setApplications(data);
    } catch (e) {
      console.warn('Fetch applications error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, user?.email]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  useEffect(() => {
    const handleFocusSync = () => {
      if (document.visibilityState === 'visible') {
        void refreshProfile();
        void fetchApps();
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [fetchApps, refreshProfile]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchApps();
  };

  // Filter applications
  const filteredApps = applications.filter((app) => {
    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = (app.title || '').toLowerCase().includes(q);
      const matchComp = (app.company || '').toLowerCase().includes(q);
      const matchLoc = (app.location || '').toLowerCase().includes(q);
      if (!matchTitle && !matchComp && !matchLoc) return false;
    }

    // Status Tab
    if (activeTab === 'All') return true;
    const s = (app.status || '').toUpperCase();
    if (activeTab === 'Application Viewed') return s === 'SCREENING';
    if (activeTab === 'Shortlisted') return ['SHORTLISTED', 'INTERVIEW', 'SELECTED', 'HIRED', 'OFFER'].includes(s);
    if (activeTab === 'Not Shortlisted') return s === 'REJECTED';
    if (activeTab === 'Applied') return s === 'APPLIED' || s === 'UNDER REVIEW' || !s;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            My Applications & Tracking
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track live application status, recruiter views & shortlisting updates
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-all cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Sync Status</span>
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by role or company name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
          />
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {TABS.map((tab) => {
            const count = applications.filter((a) => {
              if (tab === 'All') return true;
              const s = (a.status || '').toUpperCase();
              if (tab === 'Application Viewed') return s === 'SCREENING';
              if (tab === 'Shortlisted') return ['SHORTLISTED', 'INTERVIEW', 'SELECTED', 'HIRED', 'OFFER'].includes(s);
              if (tab === 'Not Shortlisted') return s === 'REJECTED';
              if (tab === 'Applied') return s === 'APPLIED' || s === 'UNDER REVIEW' || !s;
              return false;
            }).length;

            const isSelected = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                <span>{tab}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 animate-pulse" />
          ))}
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            {applications.length === 0 ? 'No applications yet' : 'No applications match this filter'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {applications.length === 0
              ? 'Start applying to verified openings with 1-Click Apply to track recruiter updates here.'
              : 'Try changing the status tab or clearing your search keywords.'}
          </p>
          <Link
            to="/jobs"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-all"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Browse Job Openings</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredApps.map((app) => (
            <ApplicationCard key={app.id} application={app} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ApplicationsList;
