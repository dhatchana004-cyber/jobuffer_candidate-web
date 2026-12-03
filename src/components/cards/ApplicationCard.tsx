import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Calendar, FileText, ChevronRight, Activity } from 'lucide-react';
import { Application } from '../../types';
import ResumePreviewModal from '../modals/ResumePreviewModal';

interface ApplicationCardProps {
  application: Application;
}

export const ApplicationCard: React.FC<ApplicationCardProps> = ({ application }) => {
  const navigate = useNavigate();
  const [logoError, setLogoError] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const getStageIndex = (status: string) => {
    const s = (status || '').toUpperCase();
    if (['INTERVIEW', 'SELECTED', 'HIRED', 'OFFER', 'REJECTED'].includes(s)) return 3;
    if (s === 'SHORTLISTED') return 2;
    if (s === 'SCREENING') return 1;
    return 0; // Applied
  };

  const getStatusBadge = (status: string) => {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'SHORTLISTED':
        return {
          label: '⭐ Shortlisted by Recruiter',
          className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        };
      case 'SCREENING':
        return {
          label: '👀 Application Viewed',
          className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        };
      case 'INTERVIEW':
        return {
          label: '⏳ Waiting for Recruiter Action',
          className: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        };
      case 'SELECTED':
      case 'HIRED':
        return {
          label: '🎉 Offer Released',
          className: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border-green-200 dark:border-green-800',
        };
      case 'REJECTED':
        return {
          label: 'Not Shortlisted',
          className: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800',
        };
      default:
        return {
          label: 'Applied',
          className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        };
    }
  };

  const badge = getStatusBadge(application.status);
  const stage = getStageIndex(application.status);
  const isRejected = (application.status || '').toUpperCase() === 'REJECTED';
  const stages = ['Applied', 'Application Viewed', 'Shortlisted', 'Waiting for Recruiter Action'];

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Recently';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Recently';
    }
  };

  const openTracker = () => {
    navigate(`/applications/${application.id}`);
  };

  return (
    <>
    <div
      role="button"
      tabIndex={0}
      onClick={openTracker}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openTracker();
        }
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-900 transition-all cursor-pointer"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Role & Company Header */}
        <div className="flex items-center gap-3.5 min-w-0">
          {application.logo && !logoError ? (
            <img
              src={application.logo}
              alt={application.company}
              className="w-12 h-12 rounded-xl object-contain border border-slate-100 dark:border-slate-700 p-1 bg-white shrink-0"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white font-black text-lg flex items-center justify-center shadow-xs shrink-0">
              {application.company?.charAt(0).toUpperCase() || 'C'}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {application.title}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
              <span className="font-semibold text-slate-700 dark:text-slate-300">{application.company}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400" />
                {application.location}
              </span>
            </div>
          </div>
        </div>

        {/* Status Pill */}
        <div className="shrink-0">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${badge.className}`}>
            {badge.label}
          </span>
        </div>
      </div>

      {/* 5-Stage Mini ATS Pipeline Indicator */}
      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700">
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
          Hiring Pipeline Tracker
        </p>
        <div className="relative">
          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-emerald-500 transition-all duration-500"
              style={{ width: `${(stage / Math.max(1, stages.length - 1)) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-4 gap-2 mt-2">
            {stages.map((stName, idx) => {
              const isPassed = idx <= stage;
              const isCurrent = idx === stage;
              return (
                <div key={stName} className="flex flex-col items-center text-center">
                  <div
                    className={`w-2.5 h-2.5 rounded-full mb-1 transition-all ${
                      isCurrent && isRejected
                        ? 'bg-red-500 ring-4 ring-red-100 dark:ring-red-900/60'
                        : isCurrent
                        ? 'bg-indigo-600 ring-4 ring-indigo-100 dark:ring-indigo-900/60'
                        : isPassed
                        ? 'bg-emerald-500'
                        : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                  <span
                    className={`text-[10px] font-medium leading-tight ${
                      isCurrent && isRejected
                        ? 'text-red-600 dark:text-red-400 font-bold'
                        : isCurrent
                        ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                        : isPassed
                        ? 'text-slate-700 dark:text-slate-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {stName}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer Details: Applied date, Attached Resume, View Job Details, Live Tracking */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Applied: {formatDate(application.appliedAt)}
          </span>
          {application.resumeUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewOpen(true);
              }}
              className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              Attached Resume
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/jobs/${application.jobId}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            <span>View Job Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>

          <Link
            to={`/applications/${application.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Live Tracking</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>

    <ResumePreviewModal
      isOpen={previewOpen}
      onClose={() => setPreviewOpen(false)}
      resumeUrl={application.resumeUrl}
      resumeName={application.resumeFileName}
    />
    </>
  );
};

export default ApplicationCard;
