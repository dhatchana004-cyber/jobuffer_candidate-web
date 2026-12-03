import api from './api';

export interface PlanConfig {
  key: string;
  name: string;
  durationMonths: number;
  durationDays: number;
  price: number;
  originalPrice: number;
  perMonthPrice: number;
  savingsPercentage: number;
  badge?: string;
  popular?: boolean;
}

export interface CandidatePricingConfig {
  oneMonthPrice: number;
  oneMonthOriginalPrice: number;
  threeMonthPrice: number;
  threeMonthOriginalPrice: number;
  sixMonthPrice: number;
  sixMonthOriginalPrice: number;
  dailyApplyLimitFree: number;
  dailyApplyLimitPro: number;
  currency: string;
  currencySymbol: string;
  savingsPercentage: number;
}

export const defaultPricing: CandidatePricingConfig = {
  oneMonthPrice: 299,
  oneMonthOriginalPrice: 499,
  threeMonthPrice: 699,
  threeMonthOriginalPrice: 1299,
  sixMonthPrice: 1199,
  sixMonthOriginalPrice: 2499,
  dailyApplyLimitFree: 50,
  dailyApplyLimitPro: 100,
  currency: 'INR',
  currencySymbol: '₹',
  savingsPercentage: 33,
};

export const pricingService = {
  getPricing: async (): Promise<CandidatePricingConfig> => {
    try {
      const res = await api.get('/candidates/pricing');
      if (res.data) {
        return {
          oneMonthPrice: Number(res.data.oneMonthPrice ?? 299),
          oneMonthOriginalPrice: Number(res.data.oneMonthOriginalPrice ?? 499),
          threeMonthPrice: Number(res.data.threeMonthPrice ?? 699),
          threeMonthOriginalPrice: Number(res.data.threeMonthOriginalPrice ?? 1299),
          sixMonthPrice: Number(res.data.sixMonthPrice ?? 1199),
          sixMonthOriginalPrice: Number(res.data.sixMonthOriginalPrice ?? 2499),
          dailyApplyLimitFree: Number(res.data.dailyApplyLimitFree ?? 50),
          dailyApplyLimitPro: Number(res.data.dailyApplyLimitPro ?? 100),
          currency: res.data.currency || 'INR',
          currencySymbol: res.data.currencySymbol || '₹',
          savingsPercentage: Number(res.data.savingsPercentage ?? 33),
        };
      }
    } catch (err) {
      console.warn('Error fetching pricing from backend, using mobile app defaults:', err);
    }
    return defaultPricing;
  },
};

export default pricingService;
