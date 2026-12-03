import React, { useState, useEffect } from 'react';
import { Crown, Check, Lock, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import pricingService, { defaultPricing, CandidatePricingConfig } from '../../services/pricingService';
import RazorpayCheckoutModal from '../../components/modals/RazorpayCheckoutModal';

export const Subscriptions: React.FC = () => {
  const { user, isProUser } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'PRO_1_MONTH' | 'PRO_3_MONTH' | 'PRO_6_MONTH'>('PRO_3_MONTH');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pricing, setPricing] = useState<CandidatePricingConfig>(defaultPricing);

  useEffect(() => {
    pricingService.getPricing().then(setPricing);
  }, []);

  const plans = [
    {
      id: 'PRO_1_MONTH' as const,
      name: 'JoBuffer Pro (1 Month)',
      duration: '30 Days',
      price: pricing.oneMonthPrice,
      originalPrice: pricing.oneMonthOriginalPrice,
      discount: `${Math.round(((pricing.oneMonthOriginalPrice - pricing.oneMonthPrice) / pricing.oneMonthOriginalPrice) * 100)}% OFF`,
      durationDays: 30,
      description: 'Ideal for candidates actively applying for upcoming interview rounds.',
    },
    {
      id: 'PRO_3_MONTH' as const,
      name: 'JoBuffer Pro (3 Months)',
      duration: '90 Days',
      price: pricing.threeMonthPrice,
      originalPrice: pricing.threeMonthOriginalPrice,
      discount: `${Math.round(((pricing.threeMonthOriginalPrice - pricing.threeMonthPrice) / pricing.threeMonthOriginalPrice) * 100)}% OFF`,
      durationDays: 90,
      isPopular: true,
      description: 'Most popular quarterly pass with unlimited ATS checks & direct recruiter spotlight.',
    },
    {
      id: 'PRO_6_MONTH' as const,
      name: 'JoBuffer Pro (6 Months)',
      duration: '180 Days',
      price: pricing.sixMonthPrice,
      originalPrice: pricing.sixMonthOriginalPrice,
      discount: `${Math.round(((pricing.sixMonthOriginalPrice - pricing.sixMonthPrice) / pricing.sixMonthOriginalPrice) * 100)}% OFF`,
      durationDays: 180,
      badge: 'Best Value',
      description: 'Semi-annual placement assurance pass with priority interview assistance.',
    },
  ];

  const benefits = [
    {
      title: '⚡ 1-Click Instant Apply',
      desc: 'Skip lengthy external forms. Send your profile and verified resume directly to company HR with a single click.',
    },
    {
      title: `🚀 ${pricing.dailyApplyLimitPro} Job Applications per Day`,
      desc: `Free candidates are limited to ${pricing.dailyApplyLimitFree} applications per day. Pro unlocks ${pricing.dailyApplyLimitPro} applications daily.`,
    },
    {
      title: '⭐ Priority Recruiter Spotlight',
      desc: 'Your profile appears in top search results on the JoBuffer Recruiter Web portal when companies look for talent.',
    },
    {
      title: '🤖 Full 7 AI Career Tools Suite',
      desc: 'AI Copilot Chat, Mock Interview Coach, ATS resume scoring, Job-Resume Matcher, Skill Gap Roadmap, Career Pathway, and Scam Shield.',
    },
    {
      title: '🛡️ Verified Pro Badge',
      desc: 'Distinguished golden Pro badge displayed next to your name across applications and recruiter shortlists.',
    },
  ];

  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const handleActivate = async () => {
    setSuccessMsg(null);
    setCheckoutOpen(true);
  };

  const handleCheckoutSuccess = () => {
    setCheckoutOpen(false);
    const chosen = plans.find((p) => p.id === selectedPlan);
    setSuccessMsg(`🎉 Payment verified! JoBuffer PRO (${chosen?.duration || 'Selected Plan'}) activated successfully. All AI tools & 100 daily applies unlocked.`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
          <Crown className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
          <span>JoBuffer Candidate PRO</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          Accelerate Your Job Hunt
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Unlock 1-Click Apply, direct recruiter visibility, and intelligent ATS resume optimization
        </p>
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-center text-sm border border-emerald-200 dark:border-emerald-800 animate-in fade-in">
          {successMsg}
        </div>
      )}

      {/* Active Plan Indicator */}
      {isProUser() && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent border border-amber-300 dark:border-amber-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md">
              <Crown className="w-6 h-6 fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-slate-900 dark:text-white">Currently Active: {user?.subscriptionPlan || 'PRO Membership'}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-900">ACTIVE</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                All PRO privileges & 100 applications/day are active on this candidate account.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;
          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={`bg-white dark:bg-slate-800 rounded-3xl p-6 border-2 relative transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'border-amber-500 shadow-xl ring-2 ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              {plan.isPopular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white shadow-md">
                  Most Popular
                </span>
              )}

              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {plan.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {plan.description}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-900 dark:text-white">₹{plan.price}</span>
                    <span className="text-xs text-slate-400 line-through">₹{plan.originalPrice}</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{plan.discount}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-0.5 block">One-time payment • No auto-debit</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {isSelected ? 'Selected Plan' : 'Select Plan'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Activation Action Button */}
      <div className="text-center pt-2">
        {(() => {
          const chosen = plans.find((p) => p.id === selectedPlan) || plans[0];
          return (
            <>
              <button
                onClick={handleActivate}
                className="inline-flex items-center gap-2 py-3.5 px-8 rounded-2xl font-black text-sm text-slate-950 bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-500 shadow-xl shadow-amber-500/20 transition-all cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Pay ₹{chosen.price.toLocaleString()} &amp; Activate {chosen.duration}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-slate-400 mt-2">
                Instant unlock after verified payment • Shared across Candidate Web & Mobile App
              </p>

              <RazorpayCheckoutModal
                isOpen={checkoutOpen}
                onClose={() => setCheckoutOpen(false)}
                plan={selectedPlan}
                planLabel={chosen.name}
                durationDays={chosen.durationDays}
                amount={chosen.price}
                onSuccess={handleCheckoutSuccess}
              />
            </>
          );
        })()}
      </div>

      {/* Feature Breakdown */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <span>Why Upgrade to JoBuffer PRO?</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {benefits.map((b, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3.5 h-3.5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">{b.title}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Subscriptions;
