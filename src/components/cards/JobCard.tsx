import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, MapPin, Zap, Bookmark, CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { Job } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { formatJobSalary, isPartnerJob, normalizeJobSkills } from '../../services/jobService';

interface JobCardProps {
  job: Job;
}

export const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const navigate = useNavigate();
  const { isJobApplied, toggleSaveJob, isJobSaved } = useAuth();
  const [logoError, setLogoError] = useState(false);

  const applied = isJobApplied(job.id);
  const saved = isJobSaved(job.id);
  const partner = isPartnerJob(job);

  const companyName = job.company?.name || job.department || 'Company';
  const logo = job.company?.logo || job.logo;
  const skillTags = normalizeJobSkills(job.skills);

  const getRelativeTime = (dateStr?: string) => {
    if (!dateStr) return 'Recently';
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return 'Today';
      if (diffDays === 1) return '1d ago';
      if (diffDays < 30) return `${diffDays}d ago`;
      return 'Recently';
    } catch {
      return 'Recently';
    }
  };

  const openJobDetails = () => {
    navigate(`/jobs/${job.id}`);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={openJobDetails}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openJobDetails();
        }
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-900 transition-all flex flex-col justify-between group cursor-pointer"
    >
      <div>
        {/* Top Header: Logo, Company, Bookmark */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {logo && !logoError ? (
              <img
                src={logo}
                alt={companyName}
                className="w-12 h-12 rounded-xl object-contain border border-slate-100 dark:border-slate-700 p-1 bg-white shrink-0"
                onError={() => setLogoError(true)}
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white font-black text-lg flex items-center justify-center shadow-xs shrink-0">
                {companyName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                <Link to={`/jobs/${job.id}`} onClick={(e) => e.stopPropagation()}>
                  {job.title}
                </Link>
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[140px]">
                  {companyName}
                </span>
                <span>•</span>
                <span className="flex items-center gap-0.5 text-slate-500 truncate">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  {job.location || 'India'}
                </span>
              </div>
            </div>
          </div>

          {/* Bookmark Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleSaveJob(job.id);
            }}
            title={saved ? 'Remove from Saved' : 'Save Job'}
            className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
              saved
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'
                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700/50'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Badges Row: Source, Urgent, Job Type, Experience, Salary */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3.5">
          {partner ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-100 dark:border-cyan-800">
              Verified Partner
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
              Direct Employer
            </span>
          )}

          {job.isUrgent && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              <Zap className="w-3 h-3 text-amber-600 fill-amber-600" />
              Urgent
            </span>
          )}
          {job.jobType && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300">
              {job.jobType}
            </span>
          )}
          {job.experience && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300">
              {job.experience}
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
            {formatJobSalary(job)}
          </span>
        </div>

        {/* Skills Tags */}
        {skillTags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {skillTags.slice(0, 4).map((skill, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-50 text-slate-600 dark:bg-slate-700/40 dark:text-slate-400 border border-slate-100 dark:border-slate-700"
              >
                {skill}
              </span>
            ))}
            {skillTags.length > 4 && (
              <span className="text-[10px] text-slate-400 self-center">
                +{skillTags.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: Posted time & View/Apply button (opens Job Details first) */}
      <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100 dark:border-slate-700/60">
        <span className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
          <Clock className="w-3 h-3" />
          Posted {getRelativeTime(job.createdAt)}
        </span>

        <div className="flex items-center gap-2">
          {applied ? (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Applied
            </span>
          ) : (
            <Link
              to={`/jobs/${job.id}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-all cursor-pointer"
            >
              <span>View & Apply</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobCard;
