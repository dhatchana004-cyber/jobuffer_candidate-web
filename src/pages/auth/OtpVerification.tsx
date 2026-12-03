import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, RefreshCw, KeyRound } from 'lucide-react';
import authService from '../../services/authService';

export const OtpVerification: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const emailParam = searchParams.get('email') || '';
  const isReset = searchParams.get('type') === 'reset';
  const expectedLength = 6;

  const [otp, setOtp] = useState<string[]>(() => Array(expectedLength).fill(''));
  const [timer, setTimer] = useState(60);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (index: number, value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length > 1) {
      const next = Array(expectedLength).fill('');
      digits.slice(0, expectedLength).split('').forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtp(next);
      const focusIdx = Math.min(digits.length, expectedLength - 1);
      document.getElementById(`otp-input-${focusIdx}`)?.focus();
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = digits;
    setOtp(newOtp);

    // Auto-focus next input
    if (digits && index < expectedLength - 1) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      document.getElementById(`otp-input-${index - 1}`)?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = otp.join('').trim();
    if (fullOtp.length < 4) {
      setErrorMsg(`Please enter the ${expectedLength}-digit verification code.`);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      await authService.verifyOtp({
        email: emailParam,
        otp: fullOtp,
      });

      if (isReset) {
        navigate(`/reset-password?email=${encodeURIComponent(emailParam)}&otp=${fullOtp}`);
      } else {
        navigate('/login?verified=1');
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Invalid or expired verification code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await authService.resendOtp(emailParam, isReset ? 'reset' : 'register');
      setTimer(60);
      setInfoMsg(res?.message || `A new ${expectedLength}-digit verification code has been sent to your email.`);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to resend verification code.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-900 transition-colors">
      <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 shadow-xl text-center">
        
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
          {isReset ? <KeyRound className="w-7 h-7" /> : <ShieldCheck className="w-7 h-7" />}
        </div>

        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          {isReset ? 'Reset Password Verification' : 'Enter Verification Code'}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-6">
          We sent a {expectedLength}-digit code to <span className="font-semibold text-slate-700 dark:text-slate-300">{emailParam || 'your email'}</span>
        </p>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300 text-xs font-semibold mb-4 text-left">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold mb-4 text-left">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-6">
          <div className="flex justify-center gap-2 sm:gap-2.5">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                id={`otp-input-${idx}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="w-11 sm:w-12 h-12 sm:h-13 text-center text-lg font-bold rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Verifying Code...</span>
            ) : (
              <>
                <span>{isReset ? 'Verify & Reset Password' : 'Verify & Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2">
          <span>Didn't receive code?</span>
          {timer > 0 ? (
            <span className="font-semibold text-slate-400">Resend in {timer}s</span>
          ) : (
            <button
              onClick={handleResend}
              className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Resend OTP
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OtpVerification;
