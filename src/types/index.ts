export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  headline?: string;
  bio?: string;
  location?: string;
  workMode?: string;
  workPreference?: string;
  noticePeriod?: string;
  expectedSalary?: string;
  skills?: string[];
  experience?: any;
  education?: any;
  experienceList?: any[];
  certifications?: string[];
  projects?: any[];
  languages?: string[];
  links?: { github?: string; linkedin?: string; portfolio?: string };
  resume?: string;
  resumeName?: string;
  profileCompletion: number;
  isPro?: boolean;
  subscriptionPlan?: 'FREE' | 'PRO_MONTHLY' | 'PRO_ANNUAL' | 'PRO_1_MONTH' | 'PRO_3_MONTH' | 'PRO_6_MONTH';
  proActivatedAt?: string;
  proExpiresAt?: string;
  role?: string;
}

export interface Job {
  id: string;
  title: string;
  logo?: string;
  company?: {
    id?: string;
    name: string;
    logo?: string;
    headquarters?: string;
    website?: string;
  };
  department?: string;
  location: string;
  jobType?: string;
  employmentType?: string;
  type?: string;
  workMode?: string;
  experience?: string;
  experienceMin?: number;
  experienceMax?: number;
  salaryMin?: number;
  salaryMax?: number;
  salary?: string;
  salaryRange?: string;
  description?: string;
  responsibilities?: string;
  requirements?: string;
  requiredSkills?: string[] | string;
  skills?: string[];
  isUrgent?: boolean;
  isExternal?: boolean;
  externalUrl?: string;
  applyUrl?: string;
  source?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ApplicationTimelineStep {
  stage: string;
  title: string;
  description: string;
  date?: string | null;
  isCompleted: boolean;
  isCurrent: boolean;
}

export interface Application {
  id: string;
  jobId: string;
  title: string;
  company: string;
  logo?: string;
  location: string;
  salary?: string;
  salaryRange?: string;
  jobType?: string;
  workMode?: string;
  status: 'APPLIED' | 'SCREENING' | 'SHORTLISTED' | 'INTERVIEW' | 'SELECTED' | 'REJECTED';
  appliedAt: string;
  updatedAt?: string;
  type?: string;
  isExternal?: boolean;
  externalUrl?: string | null;
  resumeUrl?: string | null;
  resumeFileName?: string | null;
  recruiterNotes?: string;
  atsScore?: number;
  currentStageIndex?: number;
  timeline?: ApplicationTimelineStep[];
  jobSkills?: string[];
  candidate?: {
    fullName?: string;
    email?: string;
    phone?: string;
    location?: string;
    workPreference?: string;
    noticePeriod?: string;
    expectedCTC?: string;
    experience?: string;
    skills?: string[];
    keyTechStack?: string;
    bio?: string;
    resumeName?: string;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'APPLICATION' | 'SHORTLIST' | 'INTERVIEW' | 'PRO' | 'SYSTEM';
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface PricingPlan {
  id: 'PRO_1_MONTH' | 'PRO_3_MONTH' | 'PRO_6_MONTH';
  name: string;
  duration: string;
  durationDays: number;
  price: number;
  originalPrice: number;
  discount: string;
  isPopular?: boolean;
  features: string[];
}
