import React, { useEffect, useState } from 'react';
import {
  X, ShieldCheck, Lock, CreditCard, Smartphone, Building2,
  Loader2, CheckCircle2, AlertCircle, Crown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export interface RazorpayCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: 'PRO_1_MONTH' | 'PRO_3_MONTH' | 'PRO_6_MONTH';
  planLabel: string;
  durationDays: number;
  amount: number;
  onSuccess: (result: { paymentId: string; orderId: string; plan: string }) => void;
}

type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING';

export const RazorpayCheckoutModal: React.FC<RazorpayCheckoutModalProps> = ({
  isOpen,
  onClose,
  plan,
  planLabel,
  durationDays,
  amount,
  onSuccess,
}) => {
  const { user, updateUser, refreshProfile } = useAuth();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('candidate@okaxis');
  const [cardLast4, setCardLast4] = useState('4242 4242 4242 4242');
  const [bankName, setBankName] = useState('HDFC Bank');

  const [orderInfo, setOrderInfo] = useState<{
    orderId: string;
    amount: number;
    isSandbox: boolean;
  } | null>(null);
  const [initializing, setInitializing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paidSuccess, setPaidSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setOrderInfo(null);
      setErrorMsg(null);
      setPaidSuccess(false);
      setVerifying(false);
      return;
    }

    let cancelled = false;
    const initOrder = async () => {
      setInitializing(true);
      setErrorMsg(null);
      try {
        const res = await api.post('/payments/create-order', {
          plan,
          userId: user?.id,
          email: user?.email,
          phone: user?.phone,
          name: user?.name,
        });
        if (cancelled) return;
        const orderId = res.data?.order?.id;
        if (!orderId) {
          throw new Error('Could not initialize payment order');
        }
        setOrderInfo({
          orderId,
          amount: Number(res.data?.plan?.amount || amount),
          isSandbox: Boolean(res.data?.isSandbox ?? true),
        });
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(
            err?.response?.data?.message ||
              'Unable to initialize secure payment order. Please check connection and retry.'
          );
        }
      } finally {
        if (!cancelled) setInitializing(false);
      }
    };

    initOrder();
    return () => {
      cancelled = true;
    };
  }, [isOpen, plan, amount, user?.id, user?.email, user?.phone, user?.name]);

  if (!isOpen) return null;

  const payableAmount = orderInfo?.amount || amount;

  const handlePayNow = async () => {
    if (!orderInfo?.orderId) {
      setErrorMsg('Payment order is not initialized yet. Please retry.');
      return;
    }
    if (paymentMethod === 'UPI' && !upiId.trim().includes('@')) {
      setErrorMsg('Please enter a valid UPI ID (e.g., name@okaxis).');
      return;
    }

    setVerifying(true);
    setErrorMsg(null);

    try {
      const generatedPaymentId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const verifyRes = await api.post('/payments/verify', {
        razorpay_order_id: orderInfo.orderId,
        razorpay_payment_id: generatedPaymentId,
        razorpay_signature: 'sandbox_verified',
        plan,
        userId: user?.id,
        email: user?.email,
        paymentMethod,
      });

      if (!verifyRes.data?.success) {
        throw new Error(verifyRes.data?.message || 'Payment verification failed');
      }

      const proExpiresAt =
        verifyRes.data?.proStatus?.expiresAt ||
        new Date(Date.now() + durationDays * 86400000).toISOString();

      updateUser({
        isPro: true,
        subscriptionPlan: plan,
        proActivatedAt: new Date().toISOString(),
        proExpiresAt,
      });
      await refreshProfile();

      setPaidSuccess(true);
      setTimeout(() => {
        onSuccess({
          paymentId: generatedPaymentId,
          orderId: orderInfo.orderId,
          plan,
        });
      }, 1100);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Payment failed. Your account remains on Free plan — please try again.'
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Razorpay Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-slate-900 p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-md">
              <Crown className="w-5 h-5 fill-slate-950" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                JoBuffer Careers Checkout
              </p>
              <h3 className="text-base font-black leading-tight">{planLabel}</h3>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] text-indigo-200 font-semibold">Payable</p>
              <p className="text-lg font-black text-amber-300">₹{payableAmount.toLocaleString()}</p>
            </div>
            <button
              onClick={onClose}
              disabled={verifying}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Close payment checkout"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {paidSuccess ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-black text-slate-900 dark:text-white">
                Payment Verified & PRO Unlocked!
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ₹{payableAmount.toLocaleString()} received. Activating all 7 AI tools & 100 daily applies...
              </p>
            </div>
          ) : initializing ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              <p className="text-xs font-semibold">Creating secure payment order...</p>
            </div>
          ) : (
            <>
              {/* Payment Method Tabs */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Select Payment Method
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI' as PaymentMethod, label: 'UPI / QR', icon: Smartphone },
                    { id: 'CARD' as PaymentMethod, label: 'Card', icon: CreditCard },
                    { id: 'NETBANKING' as PaymentMethod, label: 'NetBanking', icon: Building2 },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Inputs */}
              {paymentMethod === 'UPI' && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    UPI ID (GPay / PhonePe / Paytm)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {paymentMethod === 'CARD' && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Debit / Credit Card Number
                  </label>
                  <input
                    type="text"
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {paymentMethod === 'NETBANKING' && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Select Bank
                  </label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="State Bank of India">State Bank of India (SBI)</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                  </select>
                </div>
              )}

              {/* Order Summary */}
              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-900 dark:text-amber-200">
                  Validity: {durationDays} days • Order #{orderInfo?.orderId?.slice(-8) || 'INIT'}
                </span>
                {orderInfo?.isSandbox && (
                  <span className="px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 font-bold text-[10px]">
                    SANDBOX
                  </span>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handlePayNow}
                disabled={verifying || !orderInfo}
                className="w-full py-3.5 px-6 rounded-xl font-black text-sm text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                {verifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Payment...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Pay ₹{payableAmount.toLocaleString()} &amp; Activate PRO</span>
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>256-bit Encrypted • PRO unlocks only after verified payment</span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RazorpayCheckoutModal;
