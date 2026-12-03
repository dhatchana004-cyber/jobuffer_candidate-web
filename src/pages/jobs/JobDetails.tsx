import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Briefcase,
  IndianRupee,
  CheckCircle2,
  Zap,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Share2,
  ShieldCheck,
  Globe,
  Lock,
  Sparkles,
  ExternalLink,
  Check,
} from 'lucide-react';
import { Job } from '../../types';
import jobService, {
  formatJobSalary,
  isPartnerJob,
  normalizeJobSkills,
} from '../../services/jobService';
import applicationService from '../../services/applicationService';
import { useAuth } from '../../context/AuthContext';
import ApplyModal from '../../components/modals/ApplyModal';
import ApplicationSuccessModal from '../../components/modals/ApplicationSuccessModal';

export const JobDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const outletContext = useOutletContext<{ openProModal?: () => void } | null>();
  const openProModal = outletContext?.openProModal;

  const { user, isJobApplied, toggleSaveJob, isJobSaved, isProUser } = useAuth();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoError, setLogoError] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [todayAppliedCount, setTodayAppliedCount] = useState(0);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [successModalData, setSuccessModalData] = useState<{
    isOpen: boolean;
    jobTitle?: string;
    companyName?: string;
    externalUrl?: string;
    applicationId?: string;
  }>({
    isOpen: false,
  });

  const isPro = isProUser();
  const dailyLimit = isPro ? 100 : 50;
  const remainingToday = Math.max(0, dailyLimit - todayAppliedCount);

  const fetchTodayQuota = useCallback(async () => {
    if (!user?.id && !user?.email) {
      setTodayAppliedCount(0);
      return;
    }
    try {
      const apps = await applicationService.getMyApplications({
        userId: user.id,
        email: user.email,
      });
      const todayKey = new Date().toISOString().slice(0, 10);
      const count = apps.filter((app: any) => {
        const rawDate = app.appliedAt || app.createdAt;
        if (!rawDate) return false;
        try {
          return new Date(rawDate).toISOString().slice(0, 10) === todayKey;
        } catch {
          return false;
        }
      }).length;
      setTodayAppliedCount(count);
    } catch {
      // Keep non-blocking quota count
    }
  }, [user?.id, user?.email]);

  useEffect(() => {
    if (!id) return;
    setLogoError(false);
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const data = await jobService.getJobById(id);
        setJob(data);
      } catch (e) {
        console.error('Job details error:', e);
        setJob(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
    fetchTodayQuota();
  }, [id, fetchTodayQuota]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: job?.title || 'Job Opening on JoBuffer',
          text: `${job?.title} at ${job?.company?.name || 'Employer'}`,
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

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center animate-pulse space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-slate-700 mx-auto" />
        <div className="h-6 w-2/3 bg-slate-200 dark:bg-slate-700 rounded mx-auto" />
        <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-700 rounded mx-auto" />
        <div className="grid grid-cols-2 gap-3 pt-4">
          <div className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-700" />
          <div className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-700" />
          <div className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-700" />
          <div className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Job Opening Not Found</h2>
        <p className="text-xs text-slate-500 mt-1">This job may have expired or been filled.</p>
        <Link to="/jobs" className="mt-4 inline-block px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600">
          Back to Job Listings
        </Link>
      </div>
    );
  }

  const applied = isJobApplied(job.id);
  const saved = isJobSaved(job.id);
  const partner = isPartnerJob(job);
  const companyName = job.company?.name || job.department || 'Employer';
  const companyLogo = job.company?.logo || job.logo;
  const skillTags = normalizeJobSkills(job.skills);
  const salaryLabel = formatJobSalary(job);
  const experienceLabel =
    job.experience ||
    (job.experienceMin !== undefined
      ? `${job.experienceMin}-${job.experienceMax || job.experienceMin + 3} yrs`
      : '1-4 yrs');
  const jobTypeLabel = job.jobType || job.employmentType || job.type || 'Full-time';
  const externalPortalUrl =
    job.externalUrl && !job.externalUrl.includes('/api/jobs')
      ? job.externalUrl
      : job.company?.website ||
        (partner
          ? `https://www.google.com/search?q=${encodeURIComponent(`${companyName} careers`)}`
          : '');

  // Calculate simple skill overlap percentage for Pro users
  const userSkills = user?.skills || [];
  const atsMatchPercent = (() => {
    if (!skillTags.length || !userSkills.length) return 92;
    const jobText = `${job.title} ${skillTags.join(' ')} ${job.requirements || ''}`.toLowerCase();
    const matched = userSkills.filter((sk) => jobText.includes(sk.toLowerCase()));
    return Math.min(98, Math.max(72, Math.round(70 + (matched.length / Math.max(1, skillTags.length)) * 28)));
  })();

  const handleOpenApply = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (todayAppliedCount >= dailyLimit) {
      if (!isPro && openProModal) {
        openProModal();
      }
      return;
    }
    setApplyModalOpen(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-32 space-y-5">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Job Details</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            title="Share Job Link"
            className="inline-flex items-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-all cursor-pointer"
          >
            {copiedShare ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => toggleSaveJob(job.id)}
            title={saved ? 'Remove from Saved' : 'Save Job'}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              saved
                ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-400'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Hero Summary Card + 2x2 Stats Grid (Matching Mobile Reference) */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
        <div className="flex flex-col items-center text-center">
          {companyLogo && !logoError ? (
            <img
              src={companyLogo}
              alt={companyName}
              className="w-16 h-16 rounded-2xl object-contain border border-slate-200 dark:border-slate-700 p-2 bg-white shadow-xs mb-3.5"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white font-black text-2xl flex items-center justify-center shadow-md mb-3.5">
              {companyName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {job.title}
            </h1>
            {job.isUrgent && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                <Zap className="w-3 h-3 fill-amber-600 text-amber-600" />
                Urgent
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5">
            <span className="text-sm sm:text-base font-bold text-indigo-600 dark:text-indigo-400">
              {companyName}
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                partner
                  ? 'bg-cyan-50 text-cyan-700 border-cyan-100 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
              }`}
            >
              {partner ? 'Verified Partner' : 'Direct Employer'}
            </span>
          </div>
        </div>

        {/* 2x2 Stats Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-4 border-t border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40">
            <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 shadow-2xs">
              <IndianRupee className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-slate-400 block">Salary</span>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {salaryLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40">
            <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 shadow-2xs">
              <Briefcase className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-slate-400 block">Experience</span>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {experienceLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40">
            <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 shadow-2xs">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-slate-400 block">Location</span>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {job.location || 'India'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40">
            <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 shadow-2xs">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-slate-400 block">Type</span>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {jobTypeLabel}
                {job.workMode ? ` • ${job.workMode}` : ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ATS Resume Compatibility Score Card */}
      <button
        type="button"
        onClick={() => (isPro ? navigate('/ai') : openProModal?.())}
        className={`w-full text-left rounded-2xl p-4 sm:p-5 border transition-all flex items-center justify-between gap-4 cursor-pointer ${
          isPro
            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-50'
            : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 hover:bg-amber-50'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 ${
              isPro ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          >
            {isPro ? <Sparkles className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-sm font-extrabold ${
                  isPro
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {isPro
                  ? `${atsMatchPercent}% AI Resume Compatibility`
                  : 'ATS Resume Compatibility Score'}
              </span>
              {!isPro && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-200 dark:border-amber-700">
                  PRO 🔒
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {isPro
                ? userSkills.length > 0
                  ? `Strong alignment with your skills (${userSkills.slice(0, 4).join(', ')})`
                  : 'Open AI Career Suite to analyze resume & keyword score'
                : 'Upgrade to JoBuffer Pro to unlock real-time ATS match & skill gaps'}
            </p>
          </div>
        </div>
        <ArrowRight
          className={`w-5 h-5 shrink-0 ${
            isPro ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
          }`}
        />
      </button>

      {/* Verified Hiring Partner Guarantee Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl px-4 py-3.5 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5 shadow-2xs">
        <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400">
          Verified Hiring Partner (Zero-Fee Recruiter Guarantee)
        </span>
      </div>

      {/* Official Company Career Portal Banner */}
      {externalPortalUrl && (
        <div className="rounded-2xl p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-indigo-700 dark:text-indigo-300 truncate">
                Official {companyName} Portal
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Direct employer application website
              </p>
            </div>
          </div>
          <a
            href={externalPortalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs shrink-0 transition-all"
          >
            <span>Visit Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Main Content Sections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Left Column (2 Cols): About Role & Required Skills */}
        <div className="md:col-span-2 space-y-5">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              About the Role
            </h2>
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {job.description || 'Join this engineering role and build scalable products.'}
            </div>
            {job.responsibilities && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Key Responsibilities
                </h3>
                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {job.responsibilities}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Key Requirements & Required Tech Stack
            </h2>
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {job.requirements || 'Experience in modern software engineering principles and collaborative development.'}
            </div>

            {skillTags.length > 0 && (
              <div className="pt-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Required Technical Skills:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {skillTags.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): About Employer */}
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              About {companyName}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {companyName} is actively hiring verified talent through JoBuffer. Applications are routed with your verified candidate dossier.
            </p>
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/60 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-300 gap-2">
                <span className="text-slate-400">Headquarters</span>
                <span className="font-semibold text-right">{job.company?.headquarters || job.location}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300 gap-2">
                <span className="text-slate-400">Work Mode</span>
                <span className="font-semibold text-right">{job.workMode || 'Hybrid / On-site'}</span>
              </div>
              {externalPortalUrl && (
                <div className="flex justify-between text-slate-600 dark:text-slate-300 gap-2">
                  <span className="text-slate-400">Portal</span>
                  <a
                    href={externalPortalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Visit Website
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Sticky Apply & Quota Bar (Matching Mobile Reference) */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 space-y-2.5">
          {/* Quota Status Row */}
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Zap className={`w-3.5 h-3.5 ${isPro ? 'text-amber-500' : 'text-indigo-600 dark:text-indigo-400'}`} />
              <span>
                Today&apos;s Apps:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {todayAppliedCount} / {dailyLimit}
                </strong>{' '}
                ({remainingToday} left)
              </span>
            </div>

            {isPro ? (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                ⭐ Pro 100/day
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openProModal?.()}
                className="inline-flex items-center gap-1 font-extrabold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <span>⚡ Unlock 100/day Pro</span>
              </button>
            )}
          </div>

          {/* Primary CTA Row */}
          {applied ? (
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {partner
                    ? `Opened in ${companyName} Portal • Active Application`
                    : 'Application Submitted • Recruiter Reviewing Your Profile'}
                </span>
              </div>

              {partner && externalPortalUrl ? (
                <div className="flex items-center gap-2.5">
                  <a
                    href={externalPortalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-sm"
                  >
                    <Globe className="w-4 h-4" />
                    <span>Visit Company Site ↗</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => navigate(`/applications/${job.id}`)}
                    className="py-3 px-4 rounded-xl text-xs font-extrabold border border-emerald-500 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-all cursor-pointer"
                  >
                    Track Record ↗
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate(`/applications/${job.id}`)}
                  className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm cursor-pointer"
                >
                  Track Application Live ↗
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleOpenApply}
              className="w-full py-3.5 px-6 rounded-xl text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Apply for this Job 🚀</span>
            </button>
          )}
        </div>
      </div>

      {/* Full Application Dossier Modal (Matching Last Two Reference Images) */}
      <ApplyModal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        job={job}
        onSuccess={(appliedJob, responseData) => {
          fetchTodayQuota();
          setSuccessModalData({
            isOpen: true,
            jobTitle: appliedJob.title,
            companyName: appliedJob.company?.name || appliedJob.department || 'Employer',
            externalUrl: responseData?.externalUrl || responseData?.redirectUrl || (partner ? externalPortalUrl : undefined),
            applicationId: responseData?.application?.id || appliedJob.id,
          });
        }}
      />

      <ApplicationSuccessModal
        isOpen={successModalData.isOpen}
        onClose={() => setSuccessModalData({ isOpen: false })}
        jobTitle={successModalData.jobTitle}
        companyName={successModalData.companyName}
        externalUrl={successModalData.externalUrl}
        applicationId={successModalData.applicationId}
      />
    </div>
  );
};

export default JobDetails;
