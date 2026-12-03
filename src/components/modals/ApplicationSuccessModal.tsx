import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileText, ArrowRight, X, Globe } from 'lucide-react';

interface ApplicationSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobTitle?: string;
  companyName?: string;
  externalUrl?: string;
  applicationId?: string;
}

export const ApplicationSuccessModal: React.FC<ApplicationSuccessModalProps> = ({
  isOpen,
  onClose,
  jobTitle = 'Position',
  companyName = 'Company',
  externalUrl,
  applicationId,
}) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 dark:border-slate-700 relative text-center">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Animated Checkmark */}
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 ring-8 ring-emerald-50 dark:ring-emerald-900/20">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
          Application Submitted! 🎉
        </h3>
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
          {jobTitle} • {companyName}
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
          Your profile, contact details, and resume have been delivered directly to the recruiter's dashboard. You will receive live status updates as your application progresses.
        </p>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-2.5">
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-950/60 transition-all"
            >
              <Globe className="w-4 h-4" />
              <span>Visit {companyName} Portal ↗</span>
            </a>
          )}

          <button
            onClick={() => {
              onClose();
              navigate(applicationId ? `/applications/${applicationId}` : '/applications');
            }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>{applicationId ? 'Live Application Tracking' : 'Track in My Applications'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer"
          >
            Explore More Jobs
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApplicationSuccessModal;
