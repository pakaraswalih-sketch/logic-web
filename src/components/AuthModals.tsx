import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { XCircleIcon, LoaderIcon, EyeIcon, EyeOffIcon } from './Icons';

// ─── Shared Types ────────────────────────────────────────────────────────────
type ModalMode = 'login' | 'signup';

interface AuthModalProps {
  initialMode: ModalMode;
  onClose: () => void;
  onSuccess: (email: string) => void;
  onNeedsVerification: (email: string) => void;
}

// ─── Helper ──────────────────────────────────────────────────────────────────
const parseSupabaseError = (msg: string): string => {
  if (msg.includes('Invalid login credentials')) return 'Incorrect email or password.';
  if (msg.includes('Email not confirmed')) return 'Please confirm your email first.';
  if (msg.includes('User already registered')) return 'An account with this email already exists.';
  if (msg.includes('Password should be at least')) return 'Password must be at least 6 characters.';
  if (msg.includes('Unable to validate email')) return 'Please enter a valid email address.';
  if (msg.includes('rate limit')) return 'Too many attempts. Please wait a moment.';
  return msg;
};

// ─── Auth Modal ───────────────────────────────────────────────────────────────
const AuthModal: React.FC<AuthModalProps> = ({ initialMode, onClose, onSuccess, onNeedsVerification }) => {
  const [mode, setMode] = useState<ModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const resetState = () => {
    setError('');
    setMessage('');
  };

  const switchMode = (m: ModalMode) => {
    setMode(m);
    resetState();
    setEmail('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    resetState();

    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`
          }
        });
        if (signUpError) throw signUpError;
        if (data.user && !data.session) {
          // Email confirmation required
          onNeedsVerification(email);
        } else if (data.session) {
          onSuccess(email);
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        if (data.session) {
          onSuccess(email);
        }
      }
    } catch (err: any) {
      setError(parseSupabaseError(err.message || 'Something went wrong. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Modal Card */}
      <div className="relative w-full max-w-md bg-slate-900/80 border border-white/5 rounded-3xl shadow-2xl p-6 sm:p-8 max-h-[95vh] overflow-y-auto fade-in scrollbar-hide">

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 text-slate-600 hover:text-slate-400 transition-colors"
          aria-label="Close"
        >
          <XCircleIcon className="w-5 h-5" />
        </button>

        {/* Brand */}
        <h2 className="text-2xl font-serif text-white mb-1 text-center">
          {mode === 'login' ? 'Welcome Back' : 'Create Account'}
        </h2>
        <p className="text-[10px] text-gold-500/60 font-mono uppercase tracking-[0.3em] text-center mb-8">
          {mode === 'login' ? 'Sign in to continue' : 'Join Syllosphere'}
        </p>

        {/* Tab Toggle */}
        <div className="flex bg-slate-950/60 rounded-xl p-1 mb-6 border border-white/5">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`flex-1 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
              mode === 'login'
                ? 'bg-gold-600 text-white shadow-lg shadow-gold-600/20'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`flex-1 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
              mode === 'signup'
                ? 'bg-gold-600 text-white shadow-lg shadow-gold-600/20'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Signup
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-widest font-mono block mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-slate-950/60 border border-white/10 rounded-xl p-4 text-white text-sm focus:border-gold-500/50 focus:outline-none focus:ring-1 focus:ring-gold-500/10 transition-all placeholder:text-slate-700"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-widest font-mono block mb-1.5">
              Password
            </label>
            <div className="relative group/pass">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950/60 border border-white/10 rounded-xl p-4 pr-12 text-white text-sm focus:border-gold-500/50 focus:outline-none focus:ring-1 focus:ring-gold-500/10 transition-all placeholder:text-slate-700"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-gold-500/80 transition-colors"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
            {mode === 'signup' && (
              <p className="text-[9px] text-slate-600 font-mono mt-1.5 pl-1">
                Minimum 6 characters required
              </p>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="p-3.5 bg-rose-900/20 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-start gap-2">
              <XCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Message */}
          {message && (
            <div className="p-3.5 bg-emerald-900/20 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs">
              {message}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all uppercase tracking-widest text-xs shadow-lg shadow-gold-600/20 flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <>
                <LoaderIcon className="w-4 h-4 animate-spin" />
                {mode === 'login' ? 'Signing In...' : 'Creating Account...'}
              </>
            ) : (
              mode === 'login' ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>

        {/* Footer toggle */}
        <p className="text-center text-slate-600 text-[10px] font-mono mt-6">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
            className="text-gold-500 hover:text-gold-400 transition-colors underline-offset-2 hover:underline"
          >
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthModal;
