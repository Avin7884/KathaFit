'use client';

import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { api, apiBaseUrl, type SessionUser } from '../lib/api';

type Mode = 'login' | 'register';

interface LoginResponse { user: SessionUser; }

function PasswordField({ id, label, autoComplete }: {
  id: string;
  label: string;
  autoComplete: 'current-password' | 'new-password';
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password">
        <input id={id} name={id} type={visible ? 'text' : 'password'}
          placeholder="Enter your password" autoComplete={autoComplete}
          minLength={autoComplete === 'new-password' ? 8 : undefined}
          required />
        <button type="button" onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Hide ' + label.toLowerCase() : 'Show ' + label.toLowerCase()}
          aria-pressed={visible}>{visible ? 'Hide' : 'Show'}</button>
      </div>
    </div>
  );
}

export function AuthPage({ mode }: { mode: Mode }) {
  const register = mode === 'register';
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const [googleError, setGoogleError] = useState('');

  useEffect(() => {
    let active = true;
    api.get<{ enabled: boolean }>('/auth/google/status')
      .then(({ data }) => { if (active) setGoogleEnabled(data.enabled); })
      .catch(() => { if (active) setGoogleEnabled(false); });
    const errors: Record<string, string> = {
      cancelled: 'Google sign-in was cancelled. Please try again.',
      invalid: 'This sign-in request has expired. Please start again.',
      unavailable: 'Google sign-in is not configured.',
      existing: 'An account with this email already exists. Please use your original sign-in method.',
      failed: 'We could not complete Google sign-in. Please try again.'
    };
    const code = new URLSearchParams(window.location.search).get('google_error');
    if (code && Object.prototype.hasOwnProperty.call(errors, code)) setGoogleError(errors[code]);
    return () => { active = false; };
  }, []);

  function handleGoogle() {
    const origin = apiBaseUrl.replace(/\/$/, '');
    window.location.assign(origin + '/auth/google?mode=' + mode);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim().toLowerCase();
    const password = String(form.get('password') ?? '');
    const name = String(form.get('name') ?? '').trim();

    setError('');
    setSuccess('');

    if (register && !name) {
      setError('Please enter your full name.');
      return;
    }

    if (register && password !== form.get('confirmPassword')) {
      setError('Your passwords do not match.');
      return;
    }

    setPending(true);
    try {
      if (register) {
        await api.post('/auth/register', { name, email, password });
        setSuccess('Account created. You can now log in.');
      } else {
        const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
        router.replace(data.user.role === 'ADMIN' ? '/admin' : '/catalogue');
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (!err.response) {
          setError('Unable to connect to the account service. Please try again when the server is running.');
        } else if (err.response.status === 401 && !register) {
          setError('The email or password is incorrect.');
        } else if (err.response.status === 409 && register) {
          setError('An account with this email already exists. Please log in.');
        } else if (err.response.status === 404) {
          setError('The account service is not available yet.');
        } else if (err.response.status === 429) {
          setError('Too many attempts. Please wait and try again.');
        } else {
          setError('We could not complete your request. Please check your details and try again.');
        }
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-editorial">
        <div className="auth-editorial-copy">
          <p className="eyebrow">Fashion that fits you</p>
          <h2>Find what feels like you.</h2>
          <p>Discover considered everyday pieces and confidently choose your own fit.</p>
        </div>
        <div className="auth-art" aria-hidden="true">
          <div className="auth-art-orbit" />
          <div className="garment"><span /></div>
        </div>
      </div>

      <div className="auth-content">
        <div className="auth-card">
          <Link href="/catalogue" className="auth-back">← Back to catalogue</Link>
          <h1>{register ? 'Create your account.' : 'Welcome back.'}</h1>
          <p className="auth-intro">
            {register ? 'Make your next fit a little more personal.' : 'Log in to continue your KathaFit journey.'}
          </p>
          {!success && <div className="google-auth-section">
            <button type="button" className="google-auth-button" onClick={handleGoogle} disabled={!googleEnabled || pending}>
              Continue with Google
            </button>
            {googleEnabled === false && <p className="auth-hint google-auth-hint">Google sign-in is not available right now.</p>}
            {googleError && <p role="alert" className="auth-error">{googleError}</p>}
            <div className="auth-divider"><span>or use email</span></div>
          </div>}
          {success ? (
            <div className="auth-success" role="status">
              <p>{success}</p>
              <Link className="button auth-submit" href="/login">Continue to login <span aria-hidden="true">→</span></Link>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              {register && <div className="auth-field">
                <label htmlFor="name">Full name</label>
                <input id="name" name="name" type="text" placeholder="Your full name" autoComplete="name" required maxLength={100} />
              </div>}
              <div className="auth-field">
                <label htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required maxLength={254} />
              </div>
              <PasswordField id="password" label="Password" autoComplete={register ? 'new-password' : 'current-password'} />
              {register && <>
                <p className="auth-hint">Use at least 8 characters.</p>
                <PasswordField id="confirmPassword" label="Confirm password" autoComplete="new-password" />
              </>}
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="button auth-submit" disabled={pending} type="submit">
                {pending ? 'Please wait…' : register ? 'Create account' : 'Log in'}
                <span aria-hidden="true">→</span>
              </button>
            </form>
          )}
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to KathaFit?'}{' '}
            <Link href={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
