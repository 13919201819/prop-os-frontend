import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  Building2,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Sparkles,
  KeyRound,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { signInWithEmail } from '../../lib/supabase';
import { ENV } from '../../lib/env';
import { apiService } from '../../lib/api';
import { WorkspaceTransitionOverlay } from '../ui/WorkspaceTransitionOverlay';
import { logStep } from '../../lib/logger';
import { validateEmail } from '../../lib/validators';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnterApp: (role: UserRole) => void;
  initialMode?: 'login' | 'signup';
}

const REGISTERED_EMAILS = [
  'builder@developer.com',
  'admin@dlf.com',
  'sales@sobha.com',
  'superadmin@propsales.ai',
  'builder@prestigegroup.com',
  'vikram.roy@prestige.com',
  'rohan.s@prestige.com',
  'alexandra@propsales.ai'
];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onEnterApp,
  initialMode = 'login'
}) => {
  const { setActiveRole, reloadTenantData, activeTenant, triggerWorkspaceTransition } = useApp();

  // Mode: 'login' | 'signup' | 'forgot_email' | 'forgot_otp' | 'forgot_reset' | 'signup_otp'
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot_email' | 'forgot_otp' | 'forgot_reset' | 'signup_otp'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>('builder_admin');

  // Form Input State
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('builder@developer.com');
  const [password, setPassword] = useState('••••••••••••');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Error State: null | 'EMAIL_NOT_FOUND' | 'INVALID_PASSWORD' | 'EMAIL_ALREADY_EXISTS' | 'INACTIVE_ACCOUNT'
  type AuthErrorType = null | 'EMAIL_NOT_FOUND' | 'INVALID_PASSWORD' | 'EMAIL_ALREADY_EXISTS' | 'INACTIVE_ACCOUNT';
  const [authErrorType, setAuthErrorType] = useState<AuthErrorType>(null);
  const [authErrorMessage, setAuthErrorMessage] = useState<string>('');

  // OTP State
  const [otpCode, setOtpCode] = useState<string>('');
  const [otpResendTimer, setOtpResendTimer] = useState(60);
  const [otpError, setOtpError] = useState<string>('');
  const [emailSent, setEmailSent] = useState<boolean>(true);
  const [emailError, setEmailError] = useState<string>('');
  const [fallbackOtp, setFallbackOtp] = useState<string>('');
  const [pendingProfile, setPendingProfile] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setAuthErrorType(null);
      setAuthErrorMessage('');
      setOtpError('');
      setSuccessMessage('');
    }
  }, [isOpen, initialMode]);

  // OTP Resend Countdown Effect
  useEffect(() => {
    let timer: any;
    if ((mode === 'signup_otp' || mode === 'forgot_otp') && otpResendTimer > 0) {
      timer = setInterval(() => {
        setOtpResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [mode, otpResendTimer]);

  // Status State
  const [isLoading, setIsLoading] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen && !isTransitioning) return null;

  const clearAuthErrors = () => {
    setAuthErrorType(null);
    setAuthErrorMessage('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthErrors();

    const emailCheck = validateEmail(email, { required: true, label: 'Work Email' });
    if (!emailCheck.valid) {
      setAuthErrorType('EMAIL_NOT_FOUND');
      setAuthErrorMessage(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    setIsLoading(true);

    if (typeof window !== 'undefined') {
      localStorage.removeItem('propsales_simulated_trial_days');
    }

    const cleanEmail = email.trim().toLowerCase();
    logStep('auth.login_submit', { email: cleanEmail, selectedRole });

    try {
      const authRes: any = await signInWithEmail(cleanEmail, password);
      const resolvedRole = (authRes?.profile?.role || authRes?.user?.user_metadata?.role || selectedRole || 'builder_admin') as UserRole;
      logStep('auth.login_success', { email: cleanEmail, resolvedRole, tenantId: authRes?.profile?.tenant_id });
      setSelectedRole(resolvedRole);
      setIsLoading(false);
      triggerWorkspaceTransition();
      setActiveRole(resolvedRole);
      await reloadTenantData();
      logStep('auth.login_workspace_hydrated', { email: cleanEmail, resolvedRole });
    } catch (err: any) {
      setIsLoading(false);
      setIsTransitioning(false);
      const msg = err?.message || err?.toString() || '';
      logStep('auth.login_failed', { email: cleanEmail, error: msg }, 'WARN');
      console.error('Sign in attempt failed:', msg);

      if (msg.includes('ended your free trial') || msg.includes('ended the 30-day free trial') || msg.includes('revoked') || msg.includes('Activate a paid plan')) {
        setAuthErrorType('INACTIVE_ACCOUNT');
        setAuthErrorMessage(msg);
      } else if (msg.includes('Too many requests') || msg.includes('429') || msg.includes('Rate limit')) {
        setAuthErrorType('INACTIVE_ACCOUNT');
        setAuthErrorMessage(msg);
      } else if (msg.includes('does not exist') || msg.includes('404') || msg.includes('EMAIL_NOT_FOUND') || msg.includes('User not found') || msg.includes('No user account found')) {
        setAuthErrorType('EMAIL_NOT_FOUND');
        setAuthErrorMessage(`The entered email ID '${cleanEmail}' does not exist. Please check your email or create a new account.`);
      } else if (msg.includes('inactive') || msg.includes('403')) {
        setAuthErrorType('INACTIVE_ACCOUNT');
        setAuthErrorMessage(msg);
      } else {
        setAuthErrorType('INVALID_PASSWORD');
        setAuthErrorMessage(`Invalid password for ${cleanEmail}. Please re-check or reset your password.`);
      }
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthErrors();
    setOtpError('');
    setEmailError('');
    setFallbackOtp('');

    if (typeof window !== 'undefined') {
      localStorage.removeItem('propsales_simulated_trial_days');
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailCheck = validateEmail(cleanEmail, { required: true, label: 'Work Email' });
    if (!emailCheck.valid) {
      setAuthErrorType('EMAIL_NOT_FOUND');
      setAuthErrorMessage(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    if (password !== confirmPassword && password.length > 0 && confirmPassword.length > 0) {
      setIsLoading(false);
      return;
    }

    const nameToUse = fullName.trim() || cleanEmail.split('@')[0];
    const roleToUse = selectedRole === 'super_admin' ? 'super_admin' : selectedRole === 'sales_exec' ? 'sales_exec' : 'builder_admin';
    const tenantNameToUse = companyName.trim() || 'My Builder Workspace';

    setIsLoading(true);
    logStep('auth.signup_submit', { email: cleanEmail, role: roleToUse, tenantName: tenantNameToUse });
    try {
      const regRes = await apiService.registerUser({
        email: cleanEmail,
        password,
        name: nameToUse,
        tenantName: tenantNameToUse,
        role: roleToUse
      });

      if (!regRes || !regRes.success) {
        logStep('auth.signup_rejected', { email: cleanEmail, status: regRes?.status, error: regRes?.error }, 'WARN');
        setIsLoading(false);
        if (regRes?.status === 403 || regRes?.error?.includes('ended your free trial') || regRes?.error?.includes('revoked')) {
          setAuthErrorType('INACTIVE_ACCOUNT');
          setAuthErrorMessage(regRes?.error || `You have ended your free trial for "${cleanEmail}". Starting another free trial is blocked — please activate a paid plan.`);
        } else if (regRes?.status === 400 || regRes?.error?.includes('already exists')) {
          setAuthErrorType('EMAIL_ALREADY_EXISTS');
          setAuthErrorMessage(regRes?.error || `An account with mail id "${cleanEmail}" already exists. Please sign in instead.`);
        } else {
          setAuthErrorType('INVALID_PASSWORD');
          setAuthErrorMessage(regRes?.error || 'Registration failed. Please try again.');
        }
        return;
      }

      const finalTenantId = regRes.tenant_id || crypto.randomUUID();
      const finalTenantName = regRes.tenant_name || tenantNameToUse;
      logStep('auth.signup_registered_requesting_otp', { email: cleanEmail, tenantId: finalTenantId });
      setPendingProfile({
        id: regRes.id || crypto.randomUUID(),
        email: cleanEmail,
        name: nameToUse,
        role: roleToUse,
        tenant_id: finalTenantId,
        tenant_name: finalTenantName,
        plan: 'Free Trial',
        status: 'Trialing',
        joinedDate: new Date().toISOString().split('T')[0]
      });

      const otpRes = await apiService.sendSignupOtp(cleanEmail, nameToUse, false);
      logStep('auth.signup_otp_dispatched', {
        email: cleanEmail,
        emailSent: otpRes?.email_sent !== false,
        emailError: otpRes?.email_error || null,
      });
      setEmailSent(otpRes?.email_sent !== false);
      setEmailError(otpRes?.email_error || otpRes?.error || '');
      setFallbackOtp(otpRes?.fallback_otp ? String(otpRes.fallback_otp) : '');
      setOtpCode('');
      setOtpResendTimer(60);
      setSuccessMessage('');
      setIsLoading(false);
      setMode('signup_otp');
    } catch (err: any) {
      logStep('auth.signup_error', { email: cleanEmail, error: err?.message || String(err) }, 'ERROR');
      setIsLoading(false);
      setAuthErrorType('INVALID_PASSWORD');
      setAuthErrorMessage(err?.message || 'Unable to complete registration. Please try again.');
    }
  };

  const handleVerifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');

    const entered = otpCode.trim();
    if (!entered || entered.length < 6) {
      setOtpError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setIsLoading(true);
    const cleanKeyEmail = email.trim().toLowerCase();
    logStep('auth.signup_otp_verify_submit', { email: cleanKeyEmail });

    try {
      const res = await apiService.verifySignupOtp(cleanKeyEmail, entered);
      if (!res || !(res.verified || res.status === 'success')) {
        logStep('auth.signup_otp_verify_rejected', { email: cleanKeyEmail }, 'WARN');
        setIsLoading(false);
        setOtpError('Invalid or expired verification code. Please check your email inbox and enter the 6-digit OTP code.');
        return;
      }

      const verifiedUser = res.user || pendingProfile || {
        id: crypto.randomUUID(),
        email: cleanKeyEmail,
        name: fullName.trim() || cleanKeyEmail.split('@')[0],
        role: selectedRole || 'builder_admin',
        tenant_id: localStorage.getItem('propsales_active_tenant_id') || crypto.randomUUID(),
        tenant_name: companyName.trim() || 'Builder Workspace',
      };

      if (verifiedUser.tenant_id) {
        localStorage.setItem('propsales_active_tenant_id', verifiedUser.tenant_id);
      }
      localStorage.setItem('propsales_user_profile', JSON.stringify(verifiedUser));
      if (res.access_token) {
        localStorage.setItem('propsales_auth_token', res.access_token);
      }

      logStep('auth.signup_otp_verified_entering_app', {
        email: cleanKeyEmail,
        role: verifiedUser.role || selectedRole || 'builder_admin',
        tenantId: verifiedUser.tenant_id,
      });
      setIsLoading(false);
      setSuccessMessage('');
      triggerWorkspaceTransition();
      REGISTERED_EMAILS.push(cleanKeyEmail);
      const roleToActivate = (verifiedUser.role || selectedRole || 'builder_admin') as UserRole;
      setActiveRole(roleToActivate);
      onEnterApp(roleToActivate);
      await reloadTenantData();
    } catch (err: any) {
      logStep('auth.signup_otp_verify_error', { email: cleanKeyEmail, error: err?.message || String(err) }, 'WARN');
      setIsLoading(false);
      setOtpError(err?.message || 'Invalid or expired verification code. Please check your email inbox and enter the 6-digit OTP code.');
    }
  };

  const handleResendOtp = async () => {
    setOtpError('');
    setOtpCode('');
    setEmailError('');
    setFallbackOtp('');
    setOtpResendTimer(60);
    try {
      const isReset = mode === 'forgot_otp';
      logStep('auth.resend_otp_request', { email: email.trim().toLowerCase(), isReset });
      const res = await apiService.sendSignupOtp(email.trim(), fullName.trim(), isReset);
      const sent = res?.email_sent !== false;
      logStep('auth.resend_otp_result', { email: email.trim().toLowerCase(), emailSent: sent, emailError: res?.email_error || null });
      setEmailSent(sent);
      setEmailError(res?.email_error || res?.error || '');
      setFallbackOtp(res?.fallback_otp ? String(res.fallback_otp) : '');
      if (sent) {
        setSuccessMessage('📧 A new 6-digit security OTP has been sent to your email inbox.');
      } else {
        setSuccessMessage('');
      }
    } catch (err: any) {
      console.info('Resend OTP notice:', err?.message || err);
      setOtpError(err?.message || 'Failed to resend OTP.');
    }
  };

  const handleForgotEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthErrors();
    setOtpError('');
    setEmailError('');
    setFallbackOtp('');

    const emailCheck = validateEmail(email, { required: true, label: 'Account Email' });
    if (!emailCheck.valid) {
      setAuthErrorType('EMAIL_NOT_FOUND');
      setAuthErrorMessage(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    setIsLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    logStep('auth.forgot_password_request', { email: cleanEmail });
    const res = await apiService.forgotPassword(cleanEmail);
    setIsLoading(false);

    if (res && (res as any).success === false) {
      const errRes = res as any;
      logStep('auth.forgot_password_rejected', { email: cleanEmail, status: errRes.status, error: errRes.error }, 'WARN');
      if (errRes.status === 404 || (errRes.error && errRes.error.includes('does not exist'))) {
        setAuthErrorType('EMAIL_NOT_FOUND');
        setAuthErrorMessage(`The entered email ID '${cleanEmail}' does not exist. Please check your email or create a new account.`);
      } else {
        setAuthErrorType('INVALID_PASSWORD');
        setAuthErrorMessage(errRes.error || 'Failed to send password reset OTP.');
      }
      return;
    }

    const sent = (res as any)?.email_sent !== false;
    logStep('auth.forgot_password_otp_sent', { email: cleanEmail, emailSent: sent, emailError: (res as any)?.email_error || null });
    setEmailSent(sent);
    setEmailError((res as any)?.email_error || '');
    setFallbackOtp((res as any)?.fallback_otp ? String((res as any).fallback_otp) : '');
    setSuccessMessage(sent ? `📧 Security OTP code sent! Please check your email inbox at ${cleanEmail}.` : '');
    setOtpCode('');
    setMode('forgot_otp');
    setOtpResendTimer(60);
  };

  const handleVerifyForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');

    const entered = otpCode.trim();
    if (!entered || entered.length < 6) {
      setOtpError('Please enter the 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    const emailCheck = validateEmail(cleanEmail, { required: true, label: 'Work Email' });
    if (!emailCheck.valid) {
      setAuthErrorType('EMAIL_NOT_FOUND');
      setAuthErrorMessage(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    logStep('auth.forgot_otp_verify_submit', { email: cleanEmail });

    try {
      const res = await apiService.verifySignupOtp(cleanEmail, entered, false);
      if (res && (res.verified || res.status === 'success')) {
        logStep('auth.forgot_otp_verified', { email: cleanEmail });
        setIsLoading(false);
        setSuccessMessage('✅ OTP code verified successfully! Please enter your new password.');
        setMode('forgot_reset');
        setPassword('');
        setConfirmPassword('');
        return;
      }
    } catch (err: any) {
      logStep('auth.forgot_otp_verify_error', { email: cleanEmail, error: err?.message || String(err) }, 'WARN');
      console.info('Verify forgot OTP notice:', err?.message || err);
      setIsLoading(false);
      setOtpError(err?.message || 'Invalid or expired verification code. Please check your email inbox and enter the correct 6-digit OTP code.');
      return;
    }

    logStep('auth.forgot_otp_invalid', { email: cleanEmail }, 'WARN');
    setIsLoading(false);
    setOtpError('Invalid or expired verification code. Please check your email inbox and enter the correct 6-digit OTP code.');
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthErrors();
    setOtpError('');

    if (password !== confirmPassword) {
      return;
    }

    setIsLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    const emailCheck = validateEmail(cleanEmail, { required: true, label: 'Work Email' });
    if (!emailCheck.valid) {
      setAuthErrorType('EMAIL_NOT_FOUND');
      setAuthErrorMessage(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    logStep('auth.password_reset_submit', { email: cleanEmail });
    const res = await apiService.resetPassword(cleanEmail, otpCode.trim(), password);
    setIsLoading(false);

    if (res && (res as any).success === false) {
      logStep('auth.password_reset_failed', { email: cleanEmail, error: (res as any).error }, 'WARN');
      setOtpError((res as any).error || 'Failed to reset password. Please check your OTP code and try again.');
      return;
    }

    logStep('auth.password_reset_success', { email: cleanEmail });
    setSuccessMessage(`🎉 Password reset successfully for ${cleanEmail}! Please sign in with your new password.`);
    setMode('login');
    setPassword('');
    setConfirmPassword('');
  };


  const passwordMismatch = mode === 'signup' && confirmPassword.length > 0 && password !== confirmPassword;
  const isResetMismatch = mode === 'forgot_reset' && confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 dark:bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0a0f1d] text-slate-900 dark:text-white rounded-3xl p-5 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 relative my-auto">

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Branding */}
        <div className="flex items-center gap-3">
          <img
            src={ENV.BASE_PATH ? `${ENV.BASE_PATH}/favicon.png` : '/favicon.png'}
            alt="PropOS Logo"
            className="w-10 h-10 object-contain rounded-xl shadow-md shadow-blue-500/20 border border-slate-200 dark:border-slate-800"
          />
          <div>
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">PropOS</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Real Estate Sales Operating System</p>
          </div>
        </div>

        {/* Success / Status Alert Banner Popup */}
        {successMessage && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 space-y-1 animate-in fade-in shadow-sm">
            <div className="flex items-center gap-2 font-extrabold text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>System Notification</span>
            </div>
            <p className="text-xs font-semibold leading-snug">{successMessage}</p>
          </div>
        )}

        {/* MODE 1: LOGIN */}
        {mode === 'login' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">Sign In to Account</h4>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  clearAuthErrors();
                }}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Need an account? Sign Up
              </button>
            </div>

            {/* ERROR ALERT: EMAIL NOT FOUND */}
            {authErrorType === 'EMAIL_NOT_FOUND' && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 space-y-3 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
                  <div className="text-xs space-y-0.5">
                    <p className="font-extrabold text-sm text-rose-600 dark:text-rose-400">No user found with such mail id</p>
                    <p className="text-[11px] opacity-90">{authErrorMessage}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    clearAuthErrors();
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
                >
                  <Sparkles className="w-4 h-4" /> Create Account for {email}
                </button>
              </div>
            )}

            {/* ERROR ALERT: INVALID PASSWORD */}
            {authErrorType === 'INVALID_PASSWORD' && (
              <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-700 dark:text-purple-300 space-y-3 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <KeyRound className="w-5 h-5 shrink-0 mt-0.5 text-purple-500" />
                  <div className="text-xs space-y-0.5">
                    <p className="font-extrabold text-sm text-purple-600 dark:text-purple-400">Invalid Password</p>
                    <p className="text-[11px] opacity-90">{authErrorMessage}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot_email');
                    clearAuthErrors();
                  }}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
                >
                  <KeyRound className="w-4 h-4" /> Reset Password via OTP
                </button>
              </div>
            )}

            {/* ERROR ALERT: INACTIVE ACCOUNT */}
            {authErrorType === 'INACTIVE_ACCOUNT' && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 space-y-2 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
                  <div className="text-xs">
                    <p className="font-extrabold text-sm text-amber-600 dark:text-amber-400">Account Deactivated</p>
                    <p className="text-[11px] opacity-90 mt-0.5">{authErrorMessage}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">

              {/* Email Address */}
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearAuthErrors();
                    }}
                    placeholder="builder@developer.com"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none ${authErrorType === 'EMAIL_NOT_FOUND'
                        ? 'border-rose-500 focus:border-rose-500 ring-2 ring-rose-500/20'
                        : 'border-slate-200 dark:border-slate-800 focus:border-blue-500'
                      }`}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot_email');
                      clearAuthErrors();
                    }}
                    className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearAuthErrors();
                    }}
                    placeholder="••••••••••••"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none ${authErrorType === 'INVALID_PASSWORD'
                        ? 'border-purple-500 focus:border-purple-500 ring-2 ring-purple-500/20'
                        : 'border-slate-200 dark:border-slate-800 focus:border-blue-500'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Sign In */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 transition-all mt-2"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verifying Credentials...</span>
                  </div>
                ) : (
                  <>
                    <span>Sign In to Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>
          </div>
        )}

        {/* MODE 2: SIGNUP (Create your organization) */}
        {mode === 'signup' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">Create your organization</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Set up your workspace and developer account</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  clearAuthErrors();
                }}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0 ml-2"
              >
                Already have account? Sign In
              </button>
            </div>

            {/* ERROR ALERT: EMAIL ALREADY EXISTS */}
            {authErrorType === 'EMAIL_ALREADY_EXISTS' && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 space-y-3 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
                  <div className="text-xs space-y-0.5">
                    <p className="font-extrabold text-sm text-amber-600 dark:text-amber-400">Account Already Exists</p>
                    <p className="text-[11px] opacity-90">{authErrorMessage}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    clearAuthErrors();
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
                >
                  <ArrowRight className="w-4 h-4" /> Sign In with {email}
                </button>
              </div>
            )}

            {authErrorType === 'INVALID_PASSWORD' && authErrorMessage && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
                <div>
                  <p className="font-extrabold text-sm text-rose-600 dark:text-rose-400">Registration Error</p>
                  <p className="text-[11px] opacity-90 mt-0.5">{authErrorMessage}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSignupSubmit} className="space-y-4">

              {/* Company / Builder Name */}
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Company / Builder Name *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Prestige Group / DLF Developers"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Your Full Name */}
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Your Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Work Email */}
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Work Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearAuthErrors();
                    }}
                    placeholder="alex@company.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none ${passwordMismatch
                        ? 'border-rose-500 focus:border-rose-500'
                        : 'border-slate-200 dark:border-slate-800 focus:border-blue-500'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {passwordMismatch && (
                <p className="text-[11px] text-rose-500 font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Passwords do not match. Please re-check.
                </p>
              )}

              {/* Submit Signup */}
              <button
                type="submit"
                disabled={isLoading || passwordMismatch}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Preparing Email Verification...</span>
                  </div>
                ) : (
                  <>
                    <span>Create Organization & Send Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>
          </div>
        )}

        {/* MODE 3: SIGNUP OTP EMAIL VERIFICATION */}
        {mode === 'signup_otp' && (
          <div className="space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-md">
              <Mail className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {emailSent ? 'Check Your Email Inbox' : 'Verify Your Account'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {emailSent ? (
                  <>A 6-digit security verification code has been sent to <strong>{email}</strong>.</>
                ) : (
                  <>Email delivery to <strong>{email}</strong> was blocked by Brevo IP security. Use the fallback code below or authorise your IP.</>
                )}
              </p>
            </div>

            {/* Email delivery status / Brevo IP notice / Dev fallback banner */}
            {emailSent ? (
              <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-700 dark:text-blue-300 text-xs font-medium space-y-1.5 text-left animate-in fade-in">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-extrabold text-[11px] uppercase tracking-wider">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>6-Digit Security OTP Dispatched</span>
                </div>
                <p className="text-[12px] opacity-90 leading-relaxed">
                  A 6-digit verification code email has been sent to <strong>{email}</strong> from <code>{ENV.SUPPORT_EMAIL}</code>.
                </p>
                <div className="pt-1.5 border-t border-blue-500/20 text-[11px] text-blue-600/80 dark:text-blue-300/80 font-medium">
                  💡 <em>Check your inbox or spam folder for the 6-digit code.</em>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium space-y-2 text-left animate-in fade-in">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-extrabold text-[11px] uppercase tracking-wider">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Email Provider Delivery Blocked</span>
                </div>
                <p className="text-[11px] opacity-90 leading-relaxed break-words">
                  {emailError || 'Brevo blocked the SMTP request from an unauthorised IP address.'}
                </p>
                {fallbackOtp && (
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-amber-500/30 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold">Dev Fallback OTP:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-extrabold tracking-widest text-amber-400">{fallbackOtp}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode(fallbackOtp);
                          setOtpError('');
                        }}
                        className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Error Banner if invalid OTP entered */}
            {otpError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2 animate-in fade-in text-left">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{otpError}</span>
              </div>
            )}

            <form onSubmit={handleVerifySignupOtp} className="space-y-4">
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2 text-left">
                  Enter 6-Digit Code from Email *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value);
                    setOtpError('');
                  }}
                  placeholder="• • • • • •"
                  className={`w-full text-center tracking-[0.8em] font-mono text-2xl py-3 rounded-2xl bg-slate-50 dark:bg-[#060a14] border font-extrabold text-blue-600 dark:text-blue-400 focus:outline-none ${otpError ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-300 dark:border-slate-800 focus:border-blue-500'
                    }`}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Resend OTP in <strong>{otpResendTimer}s</strong></span>
                <button
                  type="button"
                  disabled={otpResendTimer > 0}
                  onClick={handleResendOtp}
                  className="text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1 disabled:opacity-40 disabled:no-underline"
                >
                  <RotateCcw className="w-3 h-3" /> Resend Code
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verifying Email Code...</span>
                  </div>
                ) : (
                  'Verify OTP & Open Dashboard'
                )}
              </button>
            </form>
          </div>
        )}

        {/* MODE 4: FORGOT PASSWORD - EMAIL */}
        {mode === 'forgot_email' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">Reset Account Password</h4>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Back to Sign In
              </button>
            </div>

            {/* ERROR ALERT: EMAIL NOT FOUND */}
            {authErrorMessage && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 space-y-3 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
                  <div className="text-xs space-y-0.5">
                    <p className="font-extrabold text-sm text-rose-600 dark:text-rose-400">Email ID Not Found</p>
                    <p className="text-[11px] opacity-90">{authErrorMessage}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    clearAuthErrors();
                  }}
                  className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
                >
                  <Sparkles className="w-4 h-4" /> Create New Account for {email}
                </button>
              </div>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter your registered work email address below to receive a 6-digit security OTP code.
            </p>

            <form onSubmit={handleForgotEmailSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="builder@developer.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? 'Sending Code...' : 'Send Password Reset OTP'}
              </button>
            </form>
          </div>
        )}

        {/* MODE 5: FORGOT PASSWORD - OTP */}
        {mode === 'forgot_otp' && (
          <div className="space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto shadow-md">
              <KeyRound className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {emailSent ? 'Verify Password Reset OTP' : 'Verify Password Reset Code'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {emailSent ? (
                  <>Enter the OTP code sent to <strong>{email}</strong>.</>
                ) : (
                  <>Email delivery to <strong>{email}</strong> was blocked by Brevo IP security. Use the fallback code below or authorise your IP.</>
                )}
              </p>
            </div>

            {emailSent ? (
              <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-700 dark:text-purple-300 text-xs font-medium space-y-1 text-left animate-in fade-in">
                <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-extrabold text-[11px] uppercase tracking-wider">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>Password Reset OTP Sent</span>
                </div>
                <p className="text-[12px] opacity-90">
                  Please check your email inbox for the 6-digit password reset code sent to <strong>{email}</strong>.
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium space-y-2 text-left animate-in fade-in">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-extrabold text-[11px] uppercase tracking-wider">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Email Provider Delivery Blocked</span>
                </div>
                <p className="text-[11px] opacity-90 leading-relaxed break-words">
                  {emailError || 'Brevo blocked the SMTP request from an unauthorised IP address.'}
                </p>
                {fallbackOtp && (
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-amber-500/30 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold">Dev Fallback OTP:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-extrabold tracking-widest text-amber-400">{fallbackOtp}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode(fallbackOtp);
                          setOtpError('');
                        }}
                        className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Error Banner if invalid OTP entered */}
            {otpError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2 animate-in fade-in text-left">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{otpError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyForgotOtp} className="space-y-4">
              <div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value);
                    setOtpError('');
                  }}
                  placeholder="• • • • • •"
                  className={`w-full text-center tracking-[0.8em] font-mono text-2xl py-3 rounded-2xl bg-slate-50 dark:bg-[#060a14] border font-extrabold text-purple-600 dark:text-purple-400 focus:outline-none ${otpError ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-300 dark:border-slate-800 focus:border-purple-500'
                    }`}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Resend OTP in <strong>{otpResendTimer}s</strong></span>
                <button
                  type="button"
                  disabled={otpResendTimer > 0}
                  onClick={handleResendOtp}
                  className="text-purple-600 dark:text-purple-400 font-bold hover:underline flex items-center gap-1 disabled:opacity-40 disabled:no-underline"
                >
                  <RotateCcw className="w-3 h-3" /> Resend Code
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verifying Code...</span>
                  </div>
                ) : (
                  'Verify & Set New Password'
                )}
              </button>
            </form>
          </div>
        )}

        {/* MODE 6: FORGOT PASSWORD - NEW PASSWORD */}
        {mode === 'forgot_reset' && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">Create New Password</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Enter a strong new password for <strong>{email}</strong>.</p>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-slate-50 dark:bg-[#060a14] text-xs font-bold text-slate-900 dark:text-white focus:outline-none ${isResetMismatch
                        ? 'border-rose-500 focus:border-rose-500'
                        : 'border-slate-200 dark:border-slate-800 focus:border-blue-500'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isResetMismatch && (
                <p className="text-[11px] text-rose-500 font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Passwords do not match.
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading || isResetMismatch}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? 'Updating Password...' : 'Save New Password & Sign In'}
              </button>
            </form>
          </div>
        )}

      </div>

      <WorkspaceTransitionOverlay
        isOpen={isTransitioning}
        tenantName={activeTenant?.name || companyName || 'Builder Workspace'}
        onComplete={() => {
          setIsTransitioning(false);
          onClose();
          onEnterApp(selectedRole || 'builder_admin');
        }}
      />
    </div>
  );
};
