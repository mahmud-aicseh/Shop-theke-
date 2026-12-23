import {useState} from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import {ArrowLeft, Check, Copy, ExternalLink, Eye, EyeOff, Lock} from 'lucide-react';
import firebaseConfig from '../../../firebase-applet-config.json';
import {auth, googleProvider} from '../../lib/firebase';

const FIREBASE_AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
const FIREBASE_AUTH_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

interface AdminLoginGateProps {
  brandName: string;
  onExitDashboard: () => void;
}

function friendlyAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as {code: unknown}).code)
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method → Email/Password, or use Google Sign-In below.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Firebase sign-in yet. Add the domain below to Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid User ID / Email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address as your User ID.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Log In instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in.';
  }
}

export function AdminLoginGate({
  brandName,
  onExitDashboard,
}: AdminLoginGateProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [providerDisabled, setProviderDisabled] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(
    null,
  );
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [notice, setNotice] = useState('');

  const handleCopyDomain = async () => {
    if (!unauthorizedDomain) return;
    try {
      await navigator.clipboard.writeText(unauthorizedDomain);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const applyAuthError = (err: unknown) => {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as {code: unknown}).code)
        : '';
    if (code === 'auth/operation-not-allowed') {
      setProviderDisabled(true);
    }
    if (code === 'auth/unauthorized-domain') {
      setUnauthorizedDomain(window.location.hostname);
    }
    setError(friendlyAuthError(err));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setProviderDisabled(false);
    setUnauthorizedDomain(null);
    setNotice('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your administrator email address as the User ID.');
      return;
    }

    setBusy(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence,
      );

      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      } else if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password,
        );
        await sendEmailVerification(cred.user);
        setNotice(
          'Account created. Check your inbox to verify your email before accessing admin controls.',
        );
      } else {
        await sendPasswordResetEmail(auth, cleanEmail);
        setNotice('Password reset link sent to your email address.');
      }
    } catch (err) {
      applyAuthError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setProviderDisabled(false);
    setUnauthorizedDomain(null);
    setNotice('');
    setBusy(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence,
      );
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      applyAuthError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F0F0EC] px-4 py-12 text-[#141413]">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="font-display text-4xl font-semibold tracking-[0.14em] text-[#141413]">
            {brandName}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#575753]">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Admin Panel Sign In</span>
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="border border-[#E5E5E2] bg-white p-7"
        >
          {error && (
            <div className="mb-4 space-y-2 border-l-2 border-red-700 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800">
              <p>{error}</p>
              {providerDisabled && (
                <a
                  href={FIREBASE_AUTH_PROVIDERS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#141413] underline underline-offset-4"
                >
                  Open Firebase Sign-in Method Settings
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {unauthorizedDomain && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2 border border-red-200 bg-white px-2.5 py-1.5 text-[11px] text-[#141413]">
                    <span className="min-w-0 truncate font-mono">
                      {unauthorizedDomain}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyDomain}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium text-[#141413] hover:text-[#2C4A3E]"
                    >
                      {copiedDomain ? (
                        <>
                          <Check className="h-3 w-3" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={FIREBASE_AUTH_SETTINGS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#141413] underline underline-offset-4"
                  >
                    Open Firebase Authorized Domains
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {notice && (
            <div className="mb-4 border-l-2 border-[#2C4A3E] bg-[#F4F8F6] px-3 py-2.5 text-xs leading-relaxed text-[#2C4A3E]">
              {notice}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="admin-user-id"
                className="block text-xs font-medium text-[#141413]"
              >
                User ID (Email Address)
              </label>
              <input
                id="admin-user-id"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="mt-1.5 min-h-[42px] w-full border border-[#D4D4CE] bg-[#FAFAFA] px-3 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    autoComplete={
                      mode === 'register' ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="min-h-[42px] w-full border border-[#D4D4CE] bg-[#FAFAFA] pr-10 pl-3 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#575753] hover:text-[#141413]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-0.5">
              {mode === 'login' ? (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#575753]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#141413]"
                  />
                  Remember Me
                </label>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={busy}
                className="min-h-[40px] cursor-pointer bg-[#141413] px-5 text-xs font-medium text-white transition-colors hover:bg-[#2C4A3E] disabled:opacity-60"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Log In'
                    : mode === 'register'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </button>
            </div>
          </div>

          <div className="my-5 flex items-center gap-3 text-[11px] text-[#787872]">
            <span className="h-px flex-1 bg-[#E5E5E2]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#E5E5E2]" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="min-h-[40px] w-full cursor-pointer border border-[#141413] bg-white px-4 text-xs font-medium text-[#141413] transition-colors hover:bg-[#141413] hover:text-white disabled:opacity-60"
          >
            Continue with Google
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#575753]">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setProviderDisabled(false);
                  setUnauthorizedDomain(null);
                  setNotice('');
                }}
                className="cursor-pointer hover:text-[#141413] hover:underline"
              >
                Lost your password?
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setProviderDisabled(false);
                  setUnauthorizedDomain(null);
                  setNotice('');
                }}
                className="cursor-pointer hover:text-[#141413] hover:underline"
              >
                Set up password login
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setProviderDisabled(false);
                setUnauthorizedDomain(null);
                setNotice('');
              }}
              className="cursor-pointer hover:text-[#141413] hover:underline"
            >
              ← Back to Log In
            </button>
          )}
        </div>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={onExitDashboard}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#575753] hover:text-[#141413]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {brandName}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
