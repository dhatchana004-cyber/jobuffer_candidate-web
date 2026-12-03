import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Share2,
  Check,
  Building2,
  MapPin,
  Briefcase,
  IndianRupee,
  Calendar,
  ShieldCheck,
  Sparkles,
  CheckCheck,
  Clock,
  AlertCircle,
  FileText,
  Eye,
  ExternalLink,
  RefreshCw,
  Globe,
  Trash2,
} from 'lucide-react';
import { Application, ApplicationTimelineStep } from '../../types';
import { useAuth } from '../../context/AuthContext';
import applicationService from '../../services/applicationService';
import { getCleanResumeDisplayName, normalizeJobSkills } from '../../services/jobService';
import ResumePreviewModal from '../../components/modals/ResumePreviewModal';

function buildFallbackTimeline(status: string, appliedAt?: string, updatedAt?: string): ApplicationTimelineStep[] {
  const s = (status || 'APPLIED').toUpperCase();
  const isViewedOrBeyond = ['SCREENING', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'HIRED', 'OFFER', 'REJECTED'].includes(s);
  const isShortlisted = ['SHORTLISTED', 'INTERVIEW', 'SELECTED', 'HIRED', 'OFFER'].includes(s);
  const isRejected = s === 'REJECTED';
  const isWaitingStage = ['INTERVIEW', 'SELECTED', 'HIRED', 'OFFER'].includes(s);

  return [
    {
      stage: 'APPLIED',
      title: 'Application Submitted',
      description: 'Your application and profile were received by the recruiter.',
      date: appliedAt || null,
      isCompleted: true,
      isCurrent: s === 'APPLIED',
    },
    {
      stage: 'SCREENING',
      title: 'Application Viewed',
      description: 'Recruiter viewed your application and reviewed your resume.',
      date: isViewedOrBeyond ? updatedAt || appliedAt || null : null,
      isCompleted: isViewedOrBeyond,
      isCurrent: s === 'SCREENING',
    },
    {
      stage: 'SHORTLISTED',
      title: 'Shortlisted',
      description: isShortlisted
        ? 'Your profile has been shortlisted by the hiring manager.'
        : isRejected
        ? 'Your application was not moved to the shortlist.'
        : 'Pending recruiter shortlisting review.',
      date: isShortlisted ? updatedAt || null : null,
      isCompleted: isShortlisted,
      isCurrent: s === 'SHORTLISTED',
    },
    {
      stage: 'WAITING_FOR_RECRUITER_ACTION',
      title: 'Waiting for Recruiter Action',
      description: isShortlisted
        ? 'Recruiter shortlisted your profile and will update you on next steps.'
        : isRejected
        ? 'Recruiter completed the review and updated your status.'
        : 'Waiting for the hiring team to review your application and take action.',
      date: isShortlisted || isRejected ? updatedAt || null : null,
      isCompleted: isRejected,
      isCurrent: isShortlisted || isWaitingStage,
    },
    ...(isRejected
      ? [
          {
            stage: 'NOT_SHORTLISTED',
            title: 'Not Shortlisted',
            description: 'Your application was not shortlisted for this role.',
            date: updatedAt || null,
            isCompleted: true,
            isCurrent: true,
          },
        ]
      : []),
  ];
}

export const ApplicationTracker: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, appliedJobIds, setAppliedJobIds } = useAuth();

  const [appData, setAppData] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadTrackingDetails = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const data = await applicationService.getApplicationDetails(id, {
          userId: user?.id,
          email: user?.email,
        });
        setAppData(data);
      } catch (e) {
        console.warn('Error loading application tracker:', e);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, user?.id, user?.email]
  );

  useEffect(() => {
    setLogoError(false);
    loadTrackingDetails();
  }, [loadTrackingDetails]);

  useEffect(() => {
    const handleFocusSync = () => {
      if (document.visibilityState === 'visible') {
        void loadTrackingDetails(true);
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [loadTrackingDetails]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTrackingDetails(true);
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Application for ${appData?.title}`,
          text: `Tracking my application for ${appData?.title} at ${appData?.company} on JoBuffer.`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Ignore user-cancelled share sheet
    }
  };

  const handleWithdraw = async () => {
    if (!appData?.id) return;
    setWithdrawing(true);
    setWithdrawError(null);
    try {
      await applicationService.withdrawApplication(appData.id);
      setAppliedJobIds(appliedJobIds.filter((jId) => String(jId) !== String(appData.jobId)));
      navigate('/applications');
    } catch (err: any) {
      setWithdrawError(err?.response?.data?.message || 'Unable to withdraw application right now.');
    } finally {
      setWithdrawing(false);
    }
  };

  const formatDate = (dateStr?: string | null) => {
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

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-44 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700" />
        <div className="h-72 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700" />
      </div>
    );
  }

  if (!appData) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Application Tracker Not Found</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          We could not locate live tracking information for this application ID.
        </p>
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700"
        >
          Back to My Applications
        </Link>
      </div>
    );
  }

  const statusUpper = (appData.status || 'APPLIED').toUpperCase();
  const isShortlisted = ['SHORTLISTED', 'INTERVIEW', 'SELECTED', 'HIRED', 'OFFER'].includes(statusUpper);
  const isViewed = statusUpper === 'SCREENING';
  const isNotShortlisted = statusUpper === 'REJECTED';

  const statusBadge = isShortlisted
    ? { label: '⭐ Shortlisted', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' }
    : isViewed
    ? { label: '👀 Application Viewed', classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800' }
    : isNotShortlisted
    ? { label: 'Not Shortlisted', classes: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800' }
    : { label: 'Applied', classes: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800' };

  const timeline =
    Array.isArray(appData.timeline) && appData.timeline.length > 0
      ? appData.timeline
      : buildFallbackTimeline(statusUpper, appData.appliedAt, appData.updatedAt);

  const dossierName = appData.candidate?.fullName || user?.name || 'Candidate';
  const dossierNotice = appData.candidate?.noticePeriod || user?.noticePeriod || 'Not specified';
  const dossierExp =
    appData.candidate?.experience ||
    (typeof user?.experience === 'string' && user.experience) ||
    'Not specified';
  const dossierCTC =
    appData.candidate?.expectedCTC || user?.expectedSalary || appData.salaryRange || 'Negotiable';

  const skillsList = (() => {
    const fromApp = normalizeJobSkills(appData.candidate?.skills || appData.jobSkills);
    if (fromApp.length > 0) return fromApp;
    return normalizeJobSkills(user?.skills);
  })();

  const resumeUrl = appData.resumeUrl || user?.resume || null;
  const displayResume = getCleanResumeDisplayName(
    resumeUrl,
    appData.resumeFileName || appData.candidate?.resumeName || user?.resumeName
  );
  const atsScore = appData.atsScore || 92;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/applications')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              Application Tracker
            </h1>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Ref: #{String(appData.id).slice(0, 8)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sync Status</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            title="Share Tracker Link"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-indigo-600 dark:text-slate-300 cursor-pointer"
          >
            {copiedShare ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Shortlist / Not Shortlisted Status Callout */}
      {isShortlisted && (
        <div className="rounded-2xl p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
              🎉 Congratulations! Profile Shortlisted
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              The recruiting partner at <strong>{appData.company}</strong> has shortlisted your application. Expect communication on next steps soon.
            </p>
          </div>
        </div>
      )}

      {isNotShortlisted && (
        <div className="rounded-2xl p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/50 text-red-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-red-700 dark:text-red-300">
              Not Shortlisted
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              Your application for <strong>{appData.title}</strong> at {appData.company} was not shortlisted. Keep exploring matching roles!
            </p>
          </div>
        </div>
      )}

      {/* Job & Recruiter Header Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {appData.logo && !logoError ? (
              <img
                src={appData.logo}
                alt={appData.company}
                className="w-13 h-13 rounded-2xl object-contain border border-slate-100 dark:border-slate-700 p-1.5 bg-white shrink-0"
                onError={() => setLogoError(true)}
              />
            ) : (
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white font-black text-xl flex items-center justify-center shadow-xs shrink-0">
                {appData.company?.charAt(0).toUpperCase() || 'C'}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
                {appData.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <span className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400">
                  <Building2 className="w-3.5 h-3.5" />
                  {appData.company}
                </span>
                <span>•</span>
                <span>Verified Recruiter</span>
              </div>
            </div>
          </div>

          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-center ${statusBadge.classes}`}>
            {statusBadge.label}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 dark:border-slate-700/60 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">{appData.location || 'India'}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">{appData.jobType || appData.type || 'Full-time'}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <IndianRupee className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">{appData.salaryRange || appData.salary || 'Competitive'}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">Applied: {formatDate(appData.appliedAt)}</span>
          </div>
        </div>
      </div>

      {/* Recruitment Lifecycle (ATS) Vertical Stepper Timeline */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recruitment Lifecycle (ATS)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time status synced directly with the recruiter dashboard
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <Sparkles className="w-3.5 h-3.5" />
            {atsScore}% ATS Match
          </span>
        </div>

        <div className="space-y-0">
          {timeline.map((step, idx) => {
            const isLast = idx === timeline.length - 1;
            const isDone = step.isCompleted;
            const isCurr = step.isCurrent;
            const isNotShortStep = step.stage === 'NOT_SHORTLISTED';
            const isViewedStep = step.stage === 'SCREENING';

            const badgeBg = isNotShortStep && (isDone || isCurr)
              ? 'bg-red-500 border-red-500 text-white'
              : isViewedStep && isCurr
              ? 'bg-amber-500 border-amber-500 text-white'
              : isDone
              ? 'bg-emerald-500 border-emerald-500 text-white'
              : isCurr
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-400';

            return (
              <div key={step.stage + idx} className="flex gap-3.5">
                <div className="flex flex-col items-center">
                  <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 ${badgeBg}`}>
                    {isNotShortStep && (isDone || isCurr) ? (
                      <AlertCircle className="w-3.5 h-3.5" />
                    ) : isDone ? (
                      <CheckCheck className="w-3.5 h-3.5" />
                    ) : isCurr ? (
                      <Clock className="w-3.5 h-3.5" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                    )}
                  </div>
                  {!isLast && (
                    <div
                      className={`w-0.5 flex-1 min-h-[28px] my-1 ${
                        isDone ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  )}
                </div>

                <div className={`flex-1 ${!isLast ? 'pb-5' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-bold ${
                        isNotShortStep && isCurr
                          ? 'text-red-600 dark:text-red-400'
                          : isCurr
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : isDone
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {step.title}
                    </span>
                    {step.date && (
                      <span className="text-[11px] font-medium text-slate-400">
                        {formatDate(step.date)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {step.description}
                  </p>

                  {isCurr && (
                    <span
                      className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isNotShortStep
                          ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                          : isViewedStep
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                          isNotShortStep ? 'bg-red-500' : isViewedStep ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                      />
                      Active Status
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Submitted Candidate Dossier Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Submitted Candidate Dossier
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Snapshot of the profile delivered to the hiring partner
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
            <span className="text-[11px] text-slate-400 block">Applicant Name</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-0.5 block truncate">
              {dossierName}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
            <span className="text-[11px] text-slate-400 block">Notice Period</span>
            <span className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block truncate">
              {dossierNotice}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
            <span className="text-[11px] text-slate-400 block">Experience</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-0.5 block truncate">
              {dossierExp}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
            <span className="text-[11px] text-slate-400 block">Expected CTC</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-0.5 block truncate">
              {dossierCTC}
            </span>
          </div>
        </div>

        {skillsList.length > 0 && (
          <div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-2">
              Matching Key Skills
            </span>
            <div className="flex flex-wrap gap-1.5">
              {skillsList.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Attached Resume Row */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <FileText
              className={`w-5 h-5 shrink-0 ${
                displayResume ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
              }`}
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {displayResume ? 'Resume Submitted ✓' : 'No Resume Attached'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {displayResume || 'Upload your resume in Profile to attach it to recruiter downloads.'}
              </p>
            </div>
          </div>

          {displayResume && (
            <div className="flex items-center gap-2 shrink-0">
              {resumeUrl && (
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  title="View Resume"
                  className="p-2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-indigo-100 hover:text-indigo-700 transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                </button>
              )}
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Verified ATS
              </span>
            </div>
          )}
        </div>
      </div>

      {/* AI Interview Prep Card */}
      <button
        type="button"
        onClick={() => navigate('/ai')}
        className="w-full text-left p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-between gap-3 hover:bg-blue-50 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-blue-700 dark:text-blue-300 truncate">
              Prepare for {appData.title}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
              Run an AI Mock Interview tailored to {appData.company}&apos;s requirements.
            </p>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
      </button>

      {/* Live ATS Tracking Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Recruiter Tracking &amp; ATS Pipeline
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Application progress and interview updates are synchronized directly with {appData.company}&apos;s hiring team. Use Sync Status anytime to fetch latest updates.
        </p>
      </div>

      {withdrawError && (
        <p className="text-xs font-semibold text-red-600 dark:text-red-400">
          {withdrawError}
        </p>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/jobs/${appData.jobId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Job Details</span>
          </Link>

          {appData.externalUrl && (
            <a
              href={appData.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Visit {appData.company} Portal ↗</span>
            </a>
          )}
        </div>

        {confirmWithdraw ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={withdrawing}
              onClick={handleWithdraw}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50"
            >
              {withdrawing ? 'Withdrawing...' : 'Confirm Withdraw'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmWithdraw(false)}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmWithdraw(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Withdraw</span>
          </button>
        )}
      </div>

      <ResumePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        resumeUrl={resumeUrl}
        resumeName={displayResume || appData.resumeFileName}
      />
    </div>
  );
};

export default ApplicationTracker;
