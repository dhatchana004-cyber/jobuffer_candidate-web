import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Mail, Phone, MapPin, Briefcase, GraduationCap, 
  Award, FileText, UploadCloud, Edit3, CheckCircle2, Crown, Zap, 
  ExternalLink, Eye, Download, X, Plus, LogOut, ShieldCheck, FolderGit2,
  Globe, Languages as LanguagesIcon, UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import profileService from '../../services/profileService';
import { resolveResumeUrl } from '../../services/jobService';
import ResumePreviewModal from '../../components/modals/ResumePreviewModal';

export const Profile: React.FC = () => {
  const { user, updateUser, refreshProfile, logout, isProUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [newSkillInput, setNewSkillInput] = useState('');

  // Fetch latest profile + resume-parsed data once on entering Profile
  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  // Safe helper to convert any skills representation into a comma-separated string for editing
  const getSkillsCommaString = (skills: any): string => {
    if (!skills) return '';
    if (typeof skills === 'string') return skills;
    if (Array.isArray(skills)) {
      return skills
        .map((s: any) => {
          if (typeof s === 'string') return s.trim();
          if (typeof s === 'object' && s !== null) return (s.name || s.title || '').trim();
          return String(s).trim();
        })
        .filter(Boolean)
        .join(', ');
    }
    return '';
  };

  // Safe helper to extract display string for individual skill item
  const getSkillLabel = (skill: any): string => {
    if (typeof skill === 'string') return skill;
    if (typeof skill === 'object' && skill !== null) {
      return skill.name || skill.title || skill.skill || 'Skill';
    }
    return String(skill);
  };

  // Safe helper to get education display text (NO fake defaults)
  const getEducationDisplay = (edu: any): string => {
    if (!edu) return '';
    if (typeof edu === 'string') return edu.trim();
    if (Array.isArray(edu)) {
      if (edu.length === 0) return '';
      const first = edu[0];
      if (typeof first === 'string') return first.trim();
      if (typeof first === 'object' && first !== null) {
        return [first.degree, first.field, first.institution, first.year].filter(Boolean).join(' • ');
      }
      return '';
    }
    if (typeof edu === 'object' && edu !== null) {
      return [edu.degree, edu.field, edu.institution, edu.year].filter(Boolean).join(' • ');
    }
    return String(edu);
  };

  // Safe helper to get experience display text (NO fake defaults)
  const getExperienceDisplay = (exp: any, expList?: any): string => {
    if (typeof exp === 'string' && exp.trim()) return exp.trim();
    if (Array.isArray(expList) && expList.length > 0) {
      const first = expList[0];
      if (typeof first === 'string') return first.trim();
      if (typeof first === 'object' && first !== null) {
        const titlePart = [first.role, first.company].filter(Boolean).join(' at ');
        return [titlePart, first.duration ? `(${first.duration})` : ''].filter(Boolean).join(' ');
      }
    }
    if (Array.isArray(exp) && exp.length > 0) {
      const first = exp[0];
      if (typeof first === 'string') return first.trim();
      if (typeof first === 'object' && first !== null) {
        const titlePart = [first.role, first.company].filter(Boolean).join(' at ');
        return [titlePart, first.duration ? `(${first.duration})` : ''].filter(Boolean).join(' ');
      }
    }
    return '';
  };

  // Form state for profile editing (never pre-fill fake defaults)
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    headline: user?.headline || '',
    bio: user?.bio || '',
    location: user?.location || '',
    workMode: user?.workMode || user?.workPreference || '',
    noticePeriod: user?.noticePeriod || '',
    expectedSalary: user?.expectedSalary || '',
    skills: getSkillsCommaString(user?.skills),
  });

  // Sync form when user changes
  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        headline: user.headline || '',
        bio: user.bio || '',
        location: user.location || '',
        workMode: user.workMode || user.workPreference || '',
        noticePeriod: user.noticePeriod || '',
        expectedSalary: user.expectedSalary || '',
        skills: getSkillsCommaString(user.skills),
      });
    }
  }, [user]);

  // Handle Resume Upload & Immediate Auto-Parse Hydration
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingResume(true);
    setUploadMessage(null);

    try {
      const res = await profileService.uploadResume(file, user?.id, user?.email);
      if (res?.data) {
        updateUser(res.data);
        const extractedCount = Array.isArray(res.data.skills) ? res.data.skills.length : 0;
        const detailsMsg = extractedCount > 0
          ? ` Extracted ${extractedCount} skill${extractedCount > 1 ? 's' : ''} and resume details into your profile.`
          : ' Your profile has been updated from your resume.';
        setUploadMessage(`✓ Resume uploaded & parsed successfully!${detailsMsg}`);
      } else {
        setUploadMessage('✓ Resume uploaded & parsed successfully!');
      }
      await refreshProfile();
    } catch (err: any) {
      console.error('Resume upload error:', err);
      const errMsg = err?.response?.data?.message || 'Unable to upload and read resume. Please verify server connection and try again.';
      setUploadMessage(`Error: ${errMsg}`);
    } finally {
      setUploadingResume(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const skillsArr = form.skills.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await profileService.updateProfile({
        userId: user?.id,
        email: user?.email,
        name: form.name.trim(),
        phone: form.phone.trim(),
        headline: form.headline.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        workMode: form.workMode,
        noticePeriod: form.noticePeriod,
        expectedSalary: form.expectedSalary,
        skills: skillsArr,
      } as any);

      updateUser({
        ...(res?.data || {}),
        name: form.name.trim(),
        phone: form.phone.trim(),
        headline: form.headline.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        workMode: form.workMode,
        noticePeriod: form.noticePeriod,
        expectedSalary: form.expectedSalary,
        skills: skillsArr,
      });

      setEditModalOpen(false);
    } catch (err) {
      console.error('Save profile error:', err);
      updateUser({
        name: form.name.trim(),
        phone: form.phone.trim(),
        headline: form.headline.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        workMode: form.workMode,
        noticePeriod: form.noticePeriod,
        expectedSalary: form.expectedSalary,
      });
      setEditModalOpen(false);
    }
  };

  const handleAddSkill = () => {
    if (!newSkillInput.trim()) return;
    const current = (user?.skills || []).map(getSkillLabel);
    if (!current.includes(newSkillInput.trim())) {
      const updated = [...current, newSkillInput.trim()];
      updateUser({ skills: updated });
      profileService.updateProfile({ userId: user?.id, email: user?.email, skills: updated } as any).catch(() => {});
    }
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    const current = (user?.skills || []).map(getSkillLabel);
    const updated = current.filter((s) => s !== skillToRemove);
    updateUser({ skills: updated });
    profileService.updateProfile({ userId: user?.id, email: user?.email, skills: updated } as any).catch(() => {});
  };

  const formatExpiryDate = (isoStr?: string | null) => {
    if (!isoStr) return 'Active (3 Months)';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    } catch {
      return 'Active';
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 animate-pulse flex items-center gap-4">
          <div className="w-20 h-20 rounded-3xl bg-slate-200 dark:bg-slate-700" />
          <div className="space-y-2 flex-1">
            <div className="h-6 w-48 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            <div className="h-4 w-64 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            <div className="h-3 w-80 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  const educationList: any[] = Array.isArray(user.education) ? user.education : [];
  const experienceList: any[] = Array.isArray(user.experienceList) ? user.experienceList : [];
  const projectsList: any[] = Array.isArray(user.projects) ? user.projects : [];
  const certificationsList: string[] = Array.isArray(user.certifications) ? user.certifications : [];
  const languagesList: string[] = Array.isArray(user.languages) ? user.languages : [];
  const educationSummary = getEducationDisplay(user.education);
  const experienceSummary = getExperienceDisplay(user.experience, user.experienceList);
  const effectiveWorkMode = user.workMode || user.workPreference || '';
  const profileStrength = user.profileCompletion ?? 20;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      
      {/* 1. Profile Header Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm relative">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 text-white font-black text-2xl sm:text-3xl flex items-center justify-center shadow-lg shadow-indigo-600/20 shrink-0">
              {user.name ? user.name.charAt(0).toUpperCase() : 'C'}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {user.name || 'Candidate'}
                </h1>
                {isProUser() && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                    <Crown className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
                    PRO
                  </span>
                )}
              </div>
              {user.headline ? (
                <p className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {user.headline}
                </p>
              ) : (
                <p className="text-xs text-slate-400 dark:text-slate-500 italic mt-0.5">
                  Upload your resume or edit profile to add a headline
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" />
                  {user.email}
                </span>
                {user.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {user.phone}
                  </span>
                )}
                {user.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {user.location}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => setEditModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer self-start sm:self-auto shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500" />
            <span>Edit Profile</span>
          </button>
        </div>

        {/* Profile Strength Progress Bar */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-700">
          <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            <span>Candidate Profile Strength</span>
            <span className="text-indigo-600 dark:text-indigo-400">{profileStrength}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${profileStrength}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Candidate PRO Membership Status Card */}
      {isProUser() ? (
        <div className="bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-transparent dark:from-amber-950/40 dark:via-amber-900/20 rounded-3xl p-6 sm:p-7 border border-amber-300 dark:border-amber-800/60 shadow-sm relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-400 text-white flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
                <Crown className="w-7 h-7 fill-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    JoBuffer PRO Member
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200 uppercase tracking-wider">
                    {user.subscriptionPlan?.replace(/_/g, ' ') || 'PRO 3 MONTH'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Subscription Active until {formatExpiryDate(user.proExpiresAt)}</span>
                </p>
              </div>
            </div>

            <Link
              to="/subscriptions"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-200/80 hover:bg-amber-300/80 dark:bg-amber-900/60 dark:hover:bg-amber-800/60 border border-amber-300 dark:border-amber-700 transition-all cursor-pointer shrink-0"
            >
              <Zap className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>Manage Plan</span>
            </Link>
          </div>

          <div className="mt-4 pt-4 border-t border-amber-200/60 dark:border-amber-900/40 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Unlimited 1-Click Applies</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Priority Recruiter Spotlight</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>ATS Resume Verified</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Instant Shortlist Alerts</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400 fill-amber-400" />
              <h2 className="text-base font-black">Upgrade to JoBuffer PRO</h2>
            </div>
            <p className="text-xs text-indigo-200 mt-1 max-w-lg">
              Get 10x recruiter views, unlimited 1-click applications, and automated ATS matching starting from ₹299/month.
            </p>
          </div>
          <Link
            to="/subscriptions"
            className="px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 hover:brightness-105 shadow-md shrink-0"
          >
            Explore Plans →
          </Link>
        </div>
      )}

      {/* 3. Resume Upload & Verification Section */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Resume & ATS Document
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload PDF or DOCX to auto-fill your skills, experience, education & projects
              </p>
            </div>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingResume}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>{uploadingResume ? 'Reading Resume...' : user.resume ? 'Replace Resume' : 'Upload Resume'}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {uploadMessage && (
          <div className={`p-3 rounded-xl text-xs font-semibold ${
            uploadMessage.startsWith('Error:')
              ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
              : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
          }`}>
            {uploadMessage}
          </div>
        )}

        {user.resume || user.resumeName ? (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400 flex items-center justify-center font-black text-xs shrink-0">
                {(user.resumeName || '').toLowerCase().endsWith('.docx') || (user.resumeName || '').toLowerCase().endsWith('.doc') ? 'DOC' : 'PDF'}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {user.resumeName || 'Candidate_Resume.pdf'}
                </p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified & Parsed for 1-Click Apply
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              {user.resume && (
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-700 border border-indigo-200 dark:border-slate-600 transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
              )}
              {user.resume && (
                <a
                  href={`${resolveResumeUrl(user.resume)}?download=true`}
                  download={user.resumeName || 'Resume.pdf'}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              )}
            </div>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors text-center cursor-pointer"
          >
            <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              No Resume Uploaded Yet
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Upload PDF or DOCX (Max 10MB) to read your resume data and auto-fill your profile.
            </p>
          </div>
        )}
      </div>

      {/* Professional Summary / Bio (if extracted from resume or added) */}
      {user.bio && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Profile Summary</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {user.bio}
          </p>
        </div>
      )}

      {/* 4. Core Technical Skills */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Technical Skills & Competencies
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Extracted from your resume or added manually for recruiter search matching
              </p>
            </div>
          </div>
        </div>

        {/* Add Skill Input */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add a skill..."
            value={newSkillInput}
            onChange={(e) => setNewSkillInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
            className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500 transition-colors"
          />
          <button
            onClick={handleAddSkill}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all cursor-pointer flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {/* Skills Tag Pills */}
        <div className="flex flex-wrap gap-2 pt-2">
          {user.skills && user.skills.length > 0 ? (
            user.skills.map((skillItem: any, idx: number) => {
              const label = getSkillLabel(skillItem);
              return (
                <span
                  key={`${label}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40"
                >
                  <span>{label}</span>
                  <button
                    onClick={() => handleRemoveSkill(label)}
                    className="hover:text-red-500 transition-colors cursor-pointer"
                    title={`Remove ${label}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })
          ) : (
            <p className="text-xs text-slate-400">No skills added yet. Upload your resume or add skills above.</p>
          )}
        </div>
      </div>

      {/* 5. Experience & Work Preferences */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        {/* Work Preferences */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Work Preferences</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700">
              <span className="text-slate-400">Work Mode:</span>
              <span className={`font-semibold ${effectiveWorkMode ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 italic'}`}>
                {effectiveWorkMode || 'Not added yet'}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700">
              <span className="text-slate-400">Notice Period:</span>
              <span className={`font-semibold ${user.noticePeriod ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 italic'}`}>
                {user.noticePeriod || 'Not added yet'}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Expected Salary:</span>
              <span className={`font-semibold ${user.expectedSalary ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 italic'}`}>
                {user.expectedSalary || 'Not added yet'}
              </span>
            </div>
          </div>
        </div>

        {/* Education & Experience Summary */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Education & Experience</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700 gap-3">
              <span className="text-slate-400 shrink-0">Education:</span>
              <span
                className={`font-semibold text-right max-w-[240px] truncate ${educationSummary ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 italic'}`}
                title={educationSummary || undefined}
              >
                {educationSummary || 'Not added yet'}
              </span>
            </div>
            <div className="flex justify-between py-1 gap-3">
              <span className="text-slate-400 shrink-0">Experience:</span>
              <span
                className={`font-semibold text-right max-w-[240px] truncate ${experienceSummary ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 italic'}`}
                title={experienceSummary || undefined}
              >
                {experienceSummary || 'Not added yet'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Rich Experience List (if present) */}
      {experienceList.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Professional Experience History</span>
          </h3>
          <div className="space-y-3 pt-1">
            {experienceList.map((exp: any, i: number) => (
              <div key={i} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700 text-xs">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">{exp.role || exp.company || 'Experience'}</h4>
                    {exp.company && exp.role && (
                      <p className="text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">{exp.company}</p>
                    )}
                    {exp.location && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{exp.location}</p>
                    )}
                  </div>
                  {exp.duration && (
                    <span className="text-[11px] font-medium text-slate-400 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 shrink-0">
                      {exp.duration}
                    </span>
                  )}
                </div>
                {exp.description && (
                  <p className="text-slate-600 dark:text-slate-300 mt-2 text-[11px] leading-relaxed">
                    {exp.description}
                  </p>
                )}
                {Array.isArray(exp.skillsUsed) && exp.skillsUsed.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {exp.skillsUsed.map((sk: string, skIdx: number) => (
                      <span key={skIdx} className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {sk}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Detailed Education List (if present) */}
      {educationList.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Academic Qualifications</span>
          </h3>
          <div className="space-y-3 pt-1">
            {educationList.map((edu: any, i: number) => (
              <div key={i} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700 text-xs flex justify-between items-center gap-3">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">{edu.degree || edu.field || 'Qualification'}</h4>
                  {edu.institution && (
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{edu.institution}</p>
                  )}
                  {edu.grade && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Score: {edu.grade}</p>
                  )}
                </div>
                {edu.year && (
                  <span className="text-[11px] font-semibold text-slate-500 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
                    {edu.year}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Projects & Certifications (if present) */}
      {(projectsList.length > 0 || certificationsList.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {projectsList.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Featured Projects</span>
              </h3>
              <div className="space-y-2.5">
                {projectsList.map((p: any, i: number) => (
                  <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700 text-xs">
                    <p className="font-bold text-slate-900 dark:text-white">{p.title || 'Project'}</p>
                    {p.description && <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-1">{p.description}</p>}
                    {p.tech && <p className="text-indigo-600 dark:text-indigo-400 font-mono text-[10px] mt-1.5">{p.tech}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {certificationsList.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Certifications</span>
              </h3>
              <div className="space-y-2">
                {certificationsList.map((cert: string, i: number) => (
                  <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700 text-xs flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{cert}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Languages & Links (if present) */}
      {(languagesList.length > 0 || user.links?.github || user.links?.linkedin || user.links?.portfolio) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {languagesList.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <LanguagesIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Languages</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {languagesList.map((lang, idx) => (
                  <span key={idx} className="px-3 py-1 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(user.links?.github || user.links?.linkedin || user.links?.portfolio) && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Links & Profiles</span>
              </h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {user.links.github && (
                  <a href={user.links.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {user.links.linkedin && (
                  <a href={user.links.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {user.links.portfolio && (
                  <a href={user.links.portfolio} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                    <span>Portfolio</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 9. Sign Out Button */}
      <div className="pt-2 flex justify-end">
        <button
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out of Candidate Account</span>
        </button>
      </div>

      {/* 10. Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setEditModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              Edit Candidate Profile
            </h3>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Headline</label>
                <input
                  type="text"
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Notice Period</label>
                  <select
                    value={form.noticePeriod}
                    onChange={(e) => setForm({ ...form, noticePeriod: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="">Select notice period...</option>
                    <option value="Immediate to 15 Days">Immediate to 15 Days</option>
                    <option value="15 Days">15 Days</option>
                    <option value="1 Month">1 Month</option>
                    <option value="2 Months">2 Months</option>
                    <option value="3 Months">3 Months</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Work Mode</label>
                  <select
                    value={form.workMode}
                    onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="">Select work mode...</option>
                    <option value="Hybrid / Remote">Hybrid / Remote</option>
                    <option value="Remote Only">Remote Only</option>
                    <option value="On-site / Office">On-site / Office</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Expected Salary</label>
                <input
                  type="text"
                  value={form.expectedSalary}
                  onChange={(e) => setForm({ ...form, expectedSalary: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Bio / Summary</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ResumePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        resumeUrl={user.resume}
        resumeName={user.resumeName}
      />
    </div>
  );
};

export default Profile;
