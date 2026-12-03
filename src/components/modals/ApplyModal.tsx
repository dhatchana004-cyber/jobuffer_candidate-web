import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  AlertTriangle,
  ShieldCheck,
  Briefcase,
  Clock,
  IndianRupee,
  Sparkles,
  Eye,
  UploadCloud,
  X,
} from 'lucide-react';
import { Job } from '../../types';
import { useAuth } from '../../context/AuthContext';
import jobService, { getCleanResumeDisplayName } from '../../services/jobService';
import profileService from '../../services/profileService';
import ResumePreviewModal from './ResumePreviewModal';

const WORK_PREFERENCES = ['Hybrid / Remote', 'Remote Only', 'On-site'];
const NOTICE_PERIODS = ['15 Days', 'Immediate Joiner', '30 Days', '60+ Days'];
const EXPECTED_CTC_OPTIONS = ['₹6L - ₹10L PA', '₹8L - ₹14L PA', '₹14L - ₹20L PA', 'Negotiable'];
const EXPERIENCE_LEVELS = ['Fresher (0-1 yr)', '2+ Years Exp', '4+ Years Exp', '6+ Years Exp'];

function matchOption(rawValue: unknown, options: string[]): string {
  const clean = String(rawValue || '').trim().toLowerCase();
  if (!clean) return '';
  const exact = options.find((opt) => opt.toLowerCase() === clean);
  if (exact) return exact;
  return options.find((opt) => clean.includes(opt.toLowerCase().split(' ')[0])) || '';
}

interface ApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job | null;
  onSuccess: (job: Job, responseData?: any) => void;
}

export const ApplyModal: React.FC<ApplyModalProps> = ({ isOpen, onClose, job, onSuccess }) => {
  const { user, addAppliedJobId, updateUser, refreshProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [workPreference, setWorkPreference] = useState('');
  const [noticePeriod, setNoticePeriod] = useState('');
  const [expectedCTC, setExpectedCTC] = useState('');
  const [experience, setExperience] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [coverLetter, setCoverLetter] = useState('');

  const [uploadingResume, setUploadingResume] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setFullName(user?.name || '');
    setPhone(user?.phone || '');
    setLocation(user?.location || '');
    setWorkPreference(matchOption(user?.workPreference || user?.workMode, WORK_PREFERENCES));
    setNoticePeriod(matchOption(user?.noticePeriod, NOTICE_PERIODS));
    setExpectedCTC(matchOption(user?.expectedSalary, EXPECTED_CTC_OPTIONS));
    setExperience(
      typeof user?.experience === 'string'
        ? matchOption(user.experience, EXPERIENCE_LEVELS)
        : ''
    );
    setSkillsInput(Array.isArray(user?.skills) ? user.skills.join(', ') : '');
    setCoverLetter(user?.bio || '');
  }, [isOpen, job?.id, user]);

  if (!isOpen || !job) return null;

  const companyName = job.company?.name || job.department || 'Employer';
  const activeResumeName = getCleanResumeDisplayName(user?.resume, user?.resumeName);
  const hasResume = Boolean(activeResumeName || user?.resume);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingResume(true);
    setErrorMsg(null);
    try {
      const res = await profileService.uploadResume(file, user?.id, user?.email);
      const parsed = res?.data;
      if (parsed) {
        updateUser(parsed);
        if (Array.isArray(parsed.skills) && parsed.skills.length > 0 && !skillsInput.trim()) {
          setSkillsInput(parsed.skills.join(', '));
        }
        if (parsed.location && !location.trim()) setLocation(parsed.location);
        if (parsed.phone && !phone.trim()) setPhone(parsed.phone);
        if (parsed.bio && !coverLetter.trim()) setCoverLetter(parsed.bio);
      }
      await refreshProfile();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Unable to upload resume PDF/DOCX. Please try again.');
    } finally {
      setUploadingResume(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleViewResume = () => {
    if (!user?.resume) return;
    setPreviewOpen(true);
  };

  const handleSubmit = async () => {
    if (!hasResume) {
      setErrorMsg('Please attach or upload your resume PDF to complete your submission.');
      return;
    }
    if (!fullName.trim()) {
      setErrorMsg('Applicant name is required.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const skillsArray = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const resData = await jobService.applyForJob(job.id, {
        userId: user?.id,
        email: user?.email,
        fullName: fullName.trim(),
        name: fullName.trim(),
        phone: phone.trim(),
        location: location.trim(),
        currentLocation: location.trim(),
        workMode: workPreference || undefined,
        workPreference: workPreference || undefined,
        noticePeriod: noticePeriod || undefined,
        expectedSalary: expectedCTC || undefined,
        expectedCTC: expectedCTC || undefined,
        experience: experience || undefined,
        totalExperience: experience || undefined,
        skills: skillsArray,
        keyTechStack: skillsArray.join(', '),
        bio: coverLetter.trim() || undefined,
        summary: coverLetter.trim() || undefined,
        coverLetter: coverLetter.trim() || undefined,
        resumeUrl: user?.resume,
        resumeName: activeResumeName || user?.resumeName,
      });

      // Keep local candidate profile synchronized with edited preferences
      updateUser({
        name: fullName.trim(),
        phone: phone.trim() || user?.phone,
        location: location.trim() || user?.location,
        workMode: workPreference || user?.workMode,
        workPreference: workPreference || user?.workPreference,
        noticePeriod: noticePeriod || user?.noticePeriod,
        expectedSalary: expectedCTC || user?.expectedSalary,
        experience: experience || user?.experience,
        skills: skillsArray.length > 0 ? skillsArray : user?.skills,
        bio: coverLetter.trim() || user?.bio,
      });

      addAppliedJobId(job.id);
      void refreshProfile();
      onSuccess(job, resData);
      onClose();
    } catch (err: any) {
      console.error('Apply error:', err);
      if (err.response?.status === 400 || err.response?.data?.message?.toLowerCase()?.includes('already')) {
        addAppliedJobId(job.id);
        setErrorMsg('You have already applied for this job.');
      } else {
        setErrorMsg(err.response?.data?.message || 'Failed to submit application. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-800 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/60 shrink-0">
          <div className="min-w-0">
            <h2 className="text-xl font-black text-slate-900 dark:text-white truncate">
              Apply to {companyName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Role: {job.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto py-4 space-y-5 pr-1">
          {/* 1. Verified Candidate Profile for Recruiter */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold tracking-wide uppercase">
                Verified Candidate Profile for Recruiter
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-5 items-center gap-1.5 sm:gap-3">
                <label className="sm:col-span-2 text-slate-500 dark:text-slate-400 font-medium">
                  Applicant Name:
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="sm:col-span-3 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 items-center gap-1.5 sm:gap-3">
                <label className="sm:col-span-2 text-slate-500 dark:text-slate-400 font-medium">
                  Mobile Number:
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="sm:col-span-3 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 items-center gap-1.5 sm:gap-3">
                <label className="sm:col-span-2 text-slate-500 dark:text-slate-400 font-medium">
                  Current City / Base:
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Chennai, India"
                  className="sm:col-span-3 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 items-center gap-1.5 sm:gap-3 pt-1">
                <span className="sm:col-span-2 text-slate-500 dark:text-slate-400 font-medium">
                  Registered Email:
                </span>
                <span className="sm:col-span-3 font-bold text-slate-900 dark:text-white truncate">
                  {user?.email || 'Not signed in'}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Recruitment Criteria & Candidate Preferences */}
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-200">
              Recruitment Criteria &amp; Candidate Preferences
            </h3>

            {/* Work Preference */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                <span>Work Preference:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {WORK_PREFERENCES.map((mode) => {
                  const selected = workPreference === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setWorkPreference(mode)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-blue-600 border-blue-600 text-white shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-300'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notice Period */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Notice Period (Join Timeline):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {NOTICE_PERIODS.map((np) => {
                  const selected = noticePeriod === np;
                  return (
                    <button
                      key={np}
                      type="button"
                      onClick={() => setNoticePeriod(np)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                      }`}
                    >
                      {np}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expected CTC */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <IndianRupee className="w-3.5 h-3.5 text-violet-600" />
                <span>Expected CTC (Annual Salary):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {EXPECTED_CTC_OPTIONS.map((sal) => {
                  const selected = expectedCTC === sal;
                  return (
                    <button
                      key={sal}
                      type="button"
                      onClick={() => setExpectedCTC(sal)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-violet-600 border-violet-600 text-white shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-violet-300'
                      }`}
                    >
                      {sal}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Total Experience Level */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Total Experience Level:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {EXPERIENCE_LEVELS.map((exp) => {
                  const selected = experience === exp;
                  return (
                    <button
                      key={exp}
                      type="button"
                      onClick={() => setExperience(exp)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-500 border-amber-500 text-white shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                      }`}
                    >
                      {exp}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Primary Tech Stack & Skills */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                <span>Primary Tech Stack &amp; Skills:</span>
              </div>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="e.g. React, Node.js, Python, PostgreSQL, Docker"
                className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
              />
            </div>
          </div>

          {/* 4. Resume Attachment Review / Upload */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleResumeUpload}
            className="hidden"
          />

          {hasResume ? (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {activeResumeName || 'Primary Resume.pdf'}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    ✓ Attached from Profile for Recruiter Download
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {user?.resume && (
                  <button
                    type="button"
                    onClick={handleViewResume}
                    title="Preview Resume"
                    className="p-2 rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={uploadingResume}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {uploadingResume ? 'Uploading...' : 'Change PDF'}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                    No Resume Attached
                  </p>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300">
                    Upload your PDF/DOCX resume to submit application
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={uploadingResume}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-extrabold text-white bg-amber-500 hover:bg-amber-600 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>{uploadingResume ? 'Uploading...' : '+ Upload PDF'}</span>
              </button>
            </div>
          )}

          {/* 5. Executive Candidate Profile (Recruiter Pitch) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Executive Candidate Profile (Recruiter Pitch)
            </label>
            <textarea
              rows={3}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Summary of your background and why you are a strong fit..."
              className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Fixed Submit Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-700/60 shrink-0">
          <button
            type="button"
            disabled={submitting || uploadingResume}
            onClick={handleSubmit}
            className="w-full py-3.5 px-5 rounded-xl text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Submitting Application...'
              : 'Submit Application to Recruiter 🚀'}
          </button>
        </div>
      </div>

      <ResumePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        resumeUrl={user?.resume}
        resumeName={activeResumeName || user?.resumeName}
      />
    </div>
  );
};

export default ApplyModal;
