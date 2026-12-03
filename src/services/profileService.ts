import api from './api';
import { User, PricingPlan } from '../types';

export const profileService = {
  getProfile: async (params?: { userId?: string; email?: string }): Promise<User> => {
    const res = await api.get('/candidates/profile', { params });
    return res.data?.data || res.data?.user || res.data;
  },

  updateProfile: async (data: Partial<User> | FormData): Promise<any> => {
    const res = await api.put('/candidates/profile', data);
    return res.data;
  },

  uploadResume: async (file: File, userId?: string, email?: string): Promise<any> => {
    const formData = new FormData();
    formData.append('resume', file);
    if (userId) formData.append('userId', userId);
    if (email) formData.append('email', email);

    const res = await api.put('/candidates/profile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  getPricingPlans: async (): Promise<PricingPlan[]> => {
    try {
      const res = await api.get('/candidates/pricing');
      if (Array.isArray(res.data?.plans)) return res.data.plans;
      if (res.data) {
        const d = res.data;
        const p1 = Number(d.oneMonthPrice ?? d.plans?.PRO_1_MONTH?.price ?? 299);
        const p1Orig = Number(d.oneMonthOriginalPrice ?? d.plans?.PRO_1_MONTH?.originalPrice ?? 499);
        const p3 = Number(d.threeMonthPrice ?? d.plans?.PRO_3_MONTH?.price ?? 699);
        const p3Orig = Number(d.threeMonthOriginalPrice ?? d.plans?.PRO_3_MONTH?.originalPrice ?? 1299);
        const p6 = Number(d.sixMonthPrice ?? d.plans?.PRO_6_MONTH?.price ?? 1199);
        const p6Orig = Number(d.sixMonthOriginalPrice ?? d.plans?.PRO_6_MONTH?.originalPrice ?? 2499);
        return [
          {
            id: 'PRO_1_MONTH',
            name: 'JoBuffer Pro (1 Month)',
            duration: '1 Month',
            durationDays: 30,
            price: p1,
            originalPrice: p1Orig,
            discount: `${Math.round(((p1Orig - p1) / p1Orig) * 100)}% OFF`,
            features: [
              '1-Click Instant Apply',
              `${d.dailyApplyLimitPro || 100} Job Applications per Day`,
              'Priority Recruiter Direct Review',
              'Full AI Career Suite (Resume Score, Job Match)',
              'Verified Candidate Pro Badge',
            ],
          },
          {
            id: 'PRO_3_MONTH',
            name: 'JoBuffer Pro (3 Months)',
            duration: '3 Months',
            durationDays: 90,
            price: p3,
            originalPrice: p3Orig,
            discount: `${Math.round(((p3Orig - p3) / p3Orig) * 100)}% OFF`,
            isPopular: true,
            features: [
              'Everything in 1 Month Plan',
              `Saved ₹${Math.max(0, p1 * 3 - p3)} on Quarterly Pass`,
              'Unlimited AI Mock Interviews',
              'Direct Employer Openings Priority',
              'Priority Direct Employer Review',
            ],
          },
          {
            id: 'PRO_6_MONTH',
            name: 'JoBuffer Pro (6 Months)',
            duration: '6 Months',
            durationDays: 180,
            price: p6,
            originalPrice: p6Orig,
            discount: `${Math.round(((p6Orig - p6) / p6Orig) * 100)}% OFF`,
            features: [
              'Everything in 3 Months Plan',
              `Saved ₹${Math.max(0, p1 * 6 - p6)} on Semi-Annual Pass`,
              'Dedicated Profile Spotlight to Top Tech Recruiters',
              'Career Roadmap & Skill Gap Analyzer Pro',
              'Guaranteed Placement Interview Call Assistance',
            ],
          },
        ];
      }
    } catch {}

    // Fallback aligned with shared backend defaults
    return [
      {
        id: 'PRO_1_MONTH',
        name: 'JoBuffer Pro (1 Month)',
        duration: '1 Month',
        durationDays: 30,
        price: 299,
        originalPrice: 499,
        discount: '40% OFF',
        features: [
          '1-Click Instant Apply',
          '100 Job Applications per Day',
          'Priority Recruiter Direct Review',
          'Full AI Career Suite (Resume Score, Job Match)',
          'Verified Candidate Pro Badge',
        ],
      },
      {
        id: 'PRO_3_MONTH',
        name: 'JoBuffer Pro (3 Months)',
        duration: '3 Months',
        durationDays: 90,
        price: 699,
        originalPrice: 1299,
        discount: '46% OFF',
        isPopular: true,
        features: [
          'Everything in 1 Month Plan',
          'Quarterly Pass Savings',
          'Unlimited AI Mock Interviews',
          'Direct Recruiter Spotlight',
          'Priority Direct Employer Openings Access',
        ],
      },
      {
        id: 'PRO_6_MONTH',
        name: 'JoBuffer Pro (6 Months)',
        duration: '6 Months',
        durationDays: 180,
        price: 1199,
        originalPrice: 2499,
        discount: '52% OFF',
        features: [
          'Everything in 3 Months Plan',
          'Semi-Annual Pass Savings',
          'Dedicated Profile Spotlight to Top Tech Recruiters',
          'Career Roadmap & Skill Gap Analyzer Pro',
          'Guaranteed Placement Interview Call Assistance',
        ],
      },
    ];
  },

  activatePro: async (plan: string, durationDays: number, userId?: string, email?: string) => {
    const res = await api.post('/candidates/activate-pro', {
      plan,
      durationDays,
      userId,
      email,
    });
    return res.data;
  },
};

export default profileService;
