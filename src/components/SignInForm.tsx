'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { sanitizeCallbackUrl } from '@/lib/auth';

interface SignInFormProps {
  callbackUrl: string;
  environmentMode: 'production' | 'development';
}

export function SignInForm({
  callbackUrl,
  environmentMode,
}: SignInFormProps) {
  const searchParams = useSearchParams();
  const targetUrl = sanitizeCallbackUrl(
    searchParams.get('callbackUrl') || callbackUrl
  );
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [tfaCode, setTfaCode] = useState('');
  const [step, setStep] = useState<'credentials' | 'tfa'>('credentials');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wrongAttempt, setWrongAttempt] = useState<number>(0);

  async function verifySessionAndNavigate() {
    const sessRes = await fetch('/api/auth/session', { cache: 'no-store' });
    const sessData = (await sessRes.json().catch(() => ({}))) as {
      authenticated?: boolean;
    };
    if (!sessRes.ok || !sessData.authenticated) {
      setError(
        'Login succeeded, but your browser did not store the session cookie. Please ensure cookies are enabled for this site and try again.'
      );
      setLoading(false);
      return;
    }
    window.location.assign(targetUrl);
  }

  async function handleCredentialsSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    const trimmedUserId = userId.trim();
    if (!trimmedUserId || !password) {
      setError('Please enter your User ID and password.');
      return;
    }

    setLoading(true);
    setError(null);
    setWrongAttempt(0);

    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: trimmedUserId, password }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        status?: string;
        message?: string;
        wrongLoginAttempt?: number;
      };

      if (res.ok && data.status === 'two_factor') {
        setStep('tfa');
        setLoading(false);
        return;
      }

      if (res.ok && data.status === 'success') {
        await verifySessionAndNavigate();
        return;
      }

      setError(data.message || 'Invalid User ID or password.');
      if (typeof data.wrongLoginAttempt === 'number' && data.wrongLoginAttempt > 0) {
        setWrongAttempt(data.wrongLoginAttempt);
      }
      setLoading(false);
    } catch {
      setError('Network error while signing in. Please try again.');
      setLoading(false);
    }
  }

  async function handleTfaSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    const trimmedCode = tfaCode.trim();
    if (!trimmedCode) {
      setError('Please enter the verification code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/tfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId.trim(), code: trimmedCode }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        status?: string;
        message?: string;
      };

      if (res.ok && data.status === 'success') {
        await verifySessionAndNavigate();
        return;
      }

      setError(data.message || 'Verification code is invalid.');
      setLoading(false);
    } catch {
      setError('Network error while verifying code. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row bg-white dark:bg-slate-950">
      {/* Left Brand Panel */}
      <section className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0a192f] to-[#001529] px-6 py-12 text-white lg:w-1/2 lg:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(0,242,254,0.16)_0%,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -right-36 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(2,132,199,0.18)_0%,transparent_70%)]"
        />

        <div className="relative z-10 flex max-w-md flex-col items-center text-center">
          <img
            src="/images/dyno-logo-full.png"
            alt="DynoTools Logo"
            className="mb-6 w-60 sm:w-80 h-auto object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.35)]"
          />
          <p className="text-lg sm:text-xl font-light tracking-[0.15em] text-slate-200 mb-3">
            Build &bull; <span className="font-semibold text-[#00f2fe]">Automate</span> &bull; Deploy
          </p>
          <p className="text-sm text-slate-300/90 leading-relaxed">
            Use your existing DynoTools account credentials to access platform architecture, developer guides, and implementation recipes.
          </p>
        </div>
      </section>

      {/* Right Sign-In Form Panel */}
      <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[#0a192f] shadow-md shadow-sky-900/20">
              <img
                src="/images/dyno-logo-icon.png"
                alt="DynoTools Icon"
                className="h-10 w-10 object-contain"
              />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {step === 'credentials' ? 'Welcome Back' : 'Two-Factor Verification'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {step === 'credentials'
                ? 'Sign in with your DynoTools account to open documentation'
                : `Enter the verification code sent for ${userId.trim()}`}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <Lock className="h-3 w-3 text-sky-600 dark:text-sky-400" />
              <span>
                {environmentMode === 'production'
                  ? 'Production Auth Server'
                  : 'Development Auth Server'}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p>{error}</p>
                {wrongAttempt > 0 && (
                  <p className="mt-0.5 text-xs opacity-90">
                    Failed login attempt: {wrongAttempt}
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 'credentials' ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="userId"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  User ID*
                </label>
                <input
                  id="userId"
                  name="userId"
                  type="text"
                  autoComplete="username"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter your email or user ID"
                  className="h-10 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-3 focus:ring-sky-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Password*
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="h-10 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-3 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-3 focus:ring-sky-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !userId.trim() || !password}
                className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white shadow-sm shadow-sky-600/25 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Log In</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleTfaSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="tfaCode"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Verification Code*
                </label>
                <input
                  id="tfaCode"
                  name="tfaCode"
                  type="text"
                  required
                  value={tfaCode}
                  onChange={(e) => setTfaCode(e.target.value)}
                  placeholder="Enter your 2FA code"
                  className="h-10 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-3 focus:ring-sky-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !tfaCode.trim()}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white shadow-sm shadow-sky-600/25 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verify &amp; Continue</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setTfaCode('');
                  setError(null);
                }}
                className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
              >
                Use a different account
              </button>
            </form>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <span>DynoTools Docs Access</span>
          </div>
        </div>
      </section>
    </div>
  );
}
