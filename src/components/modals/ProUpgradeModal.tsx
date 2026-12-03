import React, { useState, useEffect } from 'react';
import { Crown, Check, Lock, Sparkles, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import pricingService, { defaultPricing, CandidatePricingConfig } from '../../services/pricingService';
import RazorpayCheckoutModal from './RazorpayCheckoutModal';

interface ProUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({ isOpen, onClose }) => {
  const { isProUser } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'PRO_1_MONTH' | 'PRO_3_MONTH' | 'PRO_6_MONTH'>('PRO_3_MONTH');
  const [success, setSuccess] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [pricing, setPricing] = useState<CandidatePricingConfig>(defaultPricing);

  useEffect(() => {
    if (!isOpen) {
      setCheckoutOpen(false);
    } else {
      pricingService.getPricing().then(setPricing);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const plans = [
    {
      id: 'PRO_1_MONTH' as const,
      name: '1 Month',
      price: pricing.oneMonthPrice,
      originalPrice: pricing.oneMonthOriginalPrice,
      discount: `${Math.round(((pricing.oneMonthOriginalPrice - pricing.oneMonthPrice) / pricing.oneMonthOriginalPrice) * 100)}% OFF`,
      durationDays: 30,
    },
    {
      id: 'PRO_3_MONTH' as const,
      name: '3 Months',
      price: pricing.threeMonthPrice,
      originalPrice: pricing.threeMonthOriginalPrice,
      discount: `${Math.round(((pricing.threeMonthOriginalPrice - pricing.threeMonthPrice) / pricing.threeMonthOriginalPrice) * 100)}% OFF`,
      durationDays: 90,
      isPopular: true,
    },
    {
      id: 'PRO_6_MONTH' as const,
      name: '6 Months',
      price: pricing.sixMonthPrice,
      originalPrice: pricing.sixMonthOriginalPrice,
      discount: `${Math.round(((pricing.sixMonthOriginalPrice - pricing.sixMonthPrice) / pricing.sixMonthOriginalPrice) * 100)}% OFF`,
      durationDays: 180,
    },
  ];

  const features = [
    '⚡ 1-Click Instant Apply across all verified tech jobs',
    `🚀 ${pricing.dailyApplyLimitPro} Job Applications per day quota (Free tier: ${pricing.dailyApplyLimitFree}/day)`,
    '⭐ Priority Recruiter Spotlight & Direct HR Review',
    '🤖 Full 7 AI Tools: Copilot, Mock Interview Coach, ATS Audit & Roadmap',
    '🎯 Instant AI Job Match Compatibility & STAR Answer Generator',
    '🛡️ Verified Candidate PRO Golden Badge & Anti-Fraud Shield',
  ];

  const chosenPlanObj = plans.find((p) => p.id === selectedPlan) || plans[0];

  const handleActivate = async () => {
    setCheckoutOpen(true);
  };

  const handleCheckoutSuccess = () => {
    setCheckoutOpen(false);
    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-amber-200 dark:border-amber-900/40 relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header with Crown */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 text-white flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/20 ring-4 ring-amber-100 dark:ring-amber-950">
            <Crown className="w-9 h-9 fill-white" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            Upgrade to JoBuffer PRO ⚡
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Supercharge your job hunt with 1-Click Apply & direct recruiter priority
          </p>
        </div>

        {/* Plan Cards Selection */}
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          {plans.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className={`relative rounded-2xl p-3 border-2 text-center cursor-pointer transition-all ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/40 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {plan.isPopular && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500 text-white shadow-xs">
                    Popular
                  </span>
                )}
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{plan.name}</p>
                <p className="text-lg font-black text-slate-900 dark:text-white mt-1">₹{plan.price}</p>
                <div className="flex items-center justify-center gap-1 mt-0.5">
                  <span className="text-[10px] text-slate-400 line-through">₹{plan.originalPrice}</span>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{plan.discount}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Features Checklist */}
        <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 mb-6 border border-slate-100 dark:border-slate-700/60">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Everything Included in PRO:
          </p>
          <ul className="space-y-2">
            {features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Button */}
        {success ? (
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-center text-sm">
            🎉 Payment Verified! JoBuffer PRO Activated Successfully.
          </div>
        ) : isProUser() ? (
          <div className="p-3 rounded-xl bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold text-center text-sm border border-amber-200 dark:border-amber-800">
            👑 Your JoBuffer PRO Membership is Active
          </div>
        ) : (
          <button
            onClick={handleActivate}
            className="w-full py-3.5 px-4 rounded-xl font-extrabold text-sm text-slate-950 bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-500 shadow-md shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>Pay ₹{chosenPlanObj.price.toLocaleString()} &amp; Activate PRO</span>
          </button>
        )}

        <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 mt-3">
          Instant unlock after Razorpay payment • Shared across Candidate Web & Mobile App
        </p>
      </div>

      <RazorpayCheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        plan={selectedPlan}
        planLabel={`${chosenPlanObj.name} Pass`}
        durationDays={chosenPlanObj.durationDays}
        amount={chosenPlanObj.price}
        onSuccess={handleCheckoutSuccess}
      />
    </div>
  );
};

export default ProUpgradeModal;
