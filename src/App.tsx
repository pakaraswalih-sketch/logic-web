import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useCMS } from './context/CMSContext';
import { EditableText } from './components/EditableText';
import { EditableHTML } from './components/EditableHTML';
import { AdminInspector } from './components/AdminInspector';
import { supabase } from './lib/supabaseClient';
import { logActivity, getLessons } from './lib/adminService';
import { startHeartbeat } from './lib/heartbeat';
import { createRoot } from 'react-dom/client';
import { DIFFICULTY_COLORS } from './constants';
import { Lesson, LessonContent, QuizQuestion, ChatMessage, Tab } from './types';
import * as GeminiService from './services/geminiService';
import { 
  BookOpenIcon, BrainCircuitIcon, ArrowLeftIcon, 
  CheckCircleIcon, XCircleIcon, SendIcon, 
  MessageSquareIcon, LoaderIcon, SearchIcon,
  GraduationCapIcon, LightbulbIcon, Volume2Icon, TurtleIcon,
  LockIcon, MedalIcon, MailIcon
} from './components/Icons';
import SyllogismValidator from './components/SyllogismValidator';
import FloatingHeader from './components/FloatingHeader';
import AuthModal from './components/AuthModals';
import UserDashboard from './components/UserDashboard';
import AdminQuizEditor from './components/AdminQuizEditor';
import { AdminConsultDesk } from './components/AdminConsultDesk';
import { LiveConsultInterface } from './components/LiveConsultInterface';
import { useGlassHighlight } from './hooks/useGlassHighlight';


// --- Types ---
type AppView = 'landing' | 'enrollment' | 'levelSelection' | 'dashboard' | 'lesson' | 'signupSuccess' | 'userDashboard' | 'adminConsult';
type AuthModalMode = 'login' | 'signup' | null;

interface Candidate {
  name: string;
  level: string;
}

// --- Landing Component (Home) ---
const Landing = ({ 
  onOpenAuth, 
  isLoggedIn, 
  onEnterApp 
}: { 
  onOpenAuth: (mode: 'login' | 'signup') => void;
  isLoggedIn: boolean;
  onEnterApp: () => void;
}) => {
  const { containerRef, highlightRef, handleMouseMove, handleMouseEnter, handleMouseLeave } = useGlassHighlight();
  const { get: cms } = useCMS();

  const handleStartContinue = () => {
    if (isLoggedIn) {
      onEnterApp();
    } else {
      onOpenAuth('signup');
    }
  };

  const handleLoginContinue = () => {
    if (isLoggedIn) {
      onEnterApp();
    } else {
      onOpenAuth('login');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#020617] p-4 sm:p-6 text-center relative">
      {/* Floating Header */}
      <header 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="fixed top-6 md:top-8 left-1/2 -translate-x-1/2 z-50 rounded-full bg-slate-900/40 backdrop-blur-md border border-white/5 shadow-2xl flex items-center justify-center px-6 py-4 md:px-14 md:py-5 transition-all w-[90%] sm:w-auto overflow-hidden group hover:bg-slate-900/50"
      >
        <div 
          ref={highlightRef}
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_120px_at_var(--x,0)_var(--y,0),_rgba(255,255,255,0.06),_transparent_100%)] opacity-0 transition-opacity duration-500"
        />
        <nav className="flex items-center gap-4 sm:gap-8 md:gap-16 w-full justify-between sm:justify-center">
          <button onClick={handleLoginContinue} className="text-xs md:text-sm text-slate-300 hover:text-white font-medium transition-colors tracking-widest">{isLoggedIn ? <EditableText contentKey="ui.nav.dashboard" fallback="Dashboard" /> : <EditableText contentKey="ui.nav.login" fallback="Login" />}</button>
          <button className="text-xs md:text-sm text-slate-300 hover:text-white font-medium transition-colors tracking-widest"><EditableText contentKey="ui.nav.about" fallback="About" /></button>
          <button className="text-xs md:text-sm text-slate-300 hover:text-white font-medium transition-colors tracking-widest hidden sm:block"><EditableText contentKey="ui.nav.contact" fallback="Contact" /></button>
          <button onClick={handleStartContinue} className="text-xs md:text-sm text-slate-300 hover:text-white font-medium transition-colors tracking-widest">{isLoggedIn ? <EditableText contentKey="ui.nav.continue" fallback="Continue" /> : <EditableText contentKey="ui.nav.signup" fallback="Signup" />}</button>
        </nav>
      </header>

      <div className="relative z-10 fade-in flex flex-col items-center mt-16 md:mt-0">
        <div className="mb-8 md:mb-10 flex items-center justify-center relative group">
          <div className="absolute inset-0 bg-gold-500/20 blur-3xl rounded-full scale-150 opacity-50 group-hover:opacity-80 transition-opacity"></div>
          <BrainCircuitIcon className="w-20 h-20 md:w-32 md:h-32 text-gold-400 relative z-10 drop-shadow-[0_0_20px_rgba(244,147,11,0.4)]" />
        </div>
        <h1 className="text-5xl sm:text-6xl md:text-8xl font-serif text-white mb-4 tracking-tight w-full max-w-[100vw]">
            <EditableText contentKey="hero.headline" fallback="SYLLOSPHERE" disableIcon />
        </h1>
        <p className="text-slate-500 font-mono tracking-[0.2em] uppercase mb-10 md:mb-12 text-[10px] sm:text-xs px-4">
            <EditableText contentKey="hero.subheadline" fallback="Logic Verification System" disableIcon />
        </p>
        <button 
            onClick={handleStartContinue}
            className="w-full sm:w-auto px-8 py-3 md:px-10 md:py-4 border border-gold-500/20 bg-gold-400/5 text-gold-400 font-medium rounded-xl transition-all hover:bg-gold-500/10 hover:border-gold-500/40 hover:scale-105 active:scale-95"
        >
            {isLoggedIn
              ? <EditableText contentKey="hero.cta_secondary_label" fallback="Enter Sphere" />
              : <EditableText contentKey="hero.cta_primary_label" fallback="Get Start" />}
        </button>
      </div>
    </div>
  );
};

// --- Enrollment Component ---
const Enrollment = ({ onConfirm, onBack }: { onConfirm: (name: string) => void, onBack: () => void }) => {
  const [name, setName] = useState('');
  const { get: cms } = useCMS();
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) onConfirm(name);
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617] p-4 sm:p-6">
        <div className="w-full max-w-md fade-in">
            <div className="bg-slate-900/40 p-6 sm:p-8 rounded-3xl border border-white/5 shadow-2xl">
                <h2 className="text-2xl font-serif text-white mb-6 text-center"><EditableText contentKey="ui.enrollment.title" fallback="Identity Registration" disableIcon /></h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <input 
                            required
                            type="text" 
                            className="w-full bg-slate-950/50 border border-white/10 p-4 rounded-xl text-white focus:border-gold-500 outline-none transition-all placeholder:text-slate-700 text-center"
                            placeholder={cms('ui.enrollment.placeholder', 'Enter Name')}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <button type="submit" className="w-full py-4 bg-gold-600 text-white font-bold rounded-xl hover:bg-gold-500 transition-all uppercase tracking-widest text-xs">
                        <EditableText contentKey="ui.enrollment.confirm" fallback="CONFIRM" disableIcon />
                    </button>
                    <button 
                        type="button"
                        onClick={onBack}
                        className="w-full text-slate-600 hover:text-slate-400 text-[10px] uppercase tracking-widest transition-colors"
                    >
                        <EditableText contentKey="ui.enrollment.cancel" fallback="Cancel" disableIcon />
                    </button>
                </form>
            </div>
        </div>
    </div>
  );
};

// --- Signup Success Component ---
const SignupSuccess = ({ email, onGoToLogin }: { email: string, onGoToLogin: () => void }) => {
  const { get: cms } = useCMS();
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');

  const isGmail = email.toLowerCase().includes('@gmail.com') || email.toLowerCase().includes('@googlemail.com');

  const handleOpenEmail = () => {
    if (isGmail) {
      window.open('https://mail.google.com', '_blank', 'noopener,noreferrer');
    } else {
      const domain = email.split('@')[1];
      if (domain) {
        window.open(`https://${domain}`, '_blank', 'noopener,noreferrer');
      } else {
        alert("Please open your email client.");
      }
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendMsg('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email
      });
      if (error) throw error;
      setResendMsg('Email sent successfully!');
    } catch (err: any) {
      setResendMsg('Failed: ' + (err.message || 'Try again later.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617] p-4 sm:p-6 text-center">
      <div className="w-full max-w-lg fade-in">
        <div className="bg-slate-900/40 p-8 sm:p-12 rounded-3xl border border-white/5 shadow-2xl relative overflow-hidden flex flex-col items-center">
          
          {/* Background Glow */}
          <div className="absolute top-0 w-full h-1/2 bg-emerald-500/10 blur-[60px] rounded-full scale-150 -z-10"></div>

          <div className="w-20 h-20 bg-emerald-500/10 rounded-full border border-emerald-500/20 flex items-center justify-center mb-8 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
            <CheckCircleIcon className="w-10 h-10 text-emerald-400" />
          </div>

          <h2 className="text-3xl font-serif text-white mb-2"><EditableText contentKey="ui.signup.title" fallback="Account Created" disableIcon /></h2>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed">
            A verification link has been sent to <br/>
            <strong className="text-white font-mono">{email}</strong>
          </p>

          <div className="bg-slate-950/50 border border-gold-500/10 rounded-xl p-5 mb-8 w-full">
            <p className="text-gold-400 text-xs font-mono uppercase tracking-widest leading-relaxed">
              <EditableText contentKey="ui.signup.verify_note" fallback="Please check your inbox and verify your account before logging in." disableIcon />
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full">
            <button 
              onClick={handleOpenEmail}
              className="w-full py-4 bg-white hover:bg-slate-200 text-slate-900 font-bold rounded-xl transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-3 shadow-lg hover:shadow-white/20 hover:-translate-y-0.5"
            >
               <MailIcon className="w-4 h-4" />
               {isGmail ? <EditableText contentKey="ui.signup.open_gmail" fallback="Open Gmail" disableIcon /> : <EditableText contentKey="ui.signup.open_email" fallback="Open Email Provider" disableIcon />}
            </button>

            <button 
              onClick={onGoToLogin}
              className="w-full py-4 border border-white/10 hover:border-white/30 text-white font-bold rounded-xl transition-all uppercase tracking-widest text-xs"
            >
              <EditableText contentKey="ui.signup.go_login" fallback="Go to Login" disableIcon />
            </button>
          </div>

          <div className="mt-8 flex flex-col items-center gap-2">
            <button 
              onClick={handleResend}
              disabled={resending}
              className="text-slate-500 hover:text-gold-400 text-[10px] uppercase font-mono tracking-widest transition-colors disabled:opacity-50"
            >
              {resending ? 'Sending...' : <EditableText contentKey="ui.signup.resend" fallback="Resend Verification Email" disableIcon />}
            </button>
            {resendMsg && (
              <p className={`text-[10px] font-mono tracking-wider ${resendMsg.includes('Failed') ? 'text-rose-400' : 'text-emerald-400'}`}>
                {resendMsg}
              </p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

// --- Level Selection Component ---
const LevelSelection = ({ 
  unlockedLevels, 
  onSelectLevel, 
  onBack,
  candidateName,
  completedCount,
  totalCount
}: { 
  unlockedLevels: string[], 
  onSelectLevel: (level: string) => void,
  onBack: () => void,
  candidateName: string,
  completedCount: number,
  totalCount: number
}) => {
  const [popupMessage, setPopupMessage] = useState<string | null>(null);
  const { get: cms } = useCMS();
  const levels = ['Beginner', 'Intermediate', 'Advanced', 'Master'];

  const handleLevelClick = (level: string) => {
    if (unlockedLevels.includes(level)) {
      onSelectLevel(level);
    } else {
      setPopupMessage(cms('ui.levels.locked_msg', 'Complete the previous level to unlock this.'));
      setTimeout(() => setPopupMessage(null), 3000);
    }
  };

  return (
    <div className="min-h-screen p-8 max-w-4xl mx-auto flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-gold-500/10 blur-[120px] rounded-full animate-pulse-slow"></div>
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-gold-600/10 blur-[120px] rounded-full animate-pulse-slow delay-1000"></div>

      {/* --- User Personal Dashboard --- */}
      <div className="w-full max-w-3xl mb-12 fade-in z-20">
        <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden group">
          {/* Dashboard Accent Glow */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-gold-500/10 blur-[60px] rounded-full group-hover:bg-gold-500/20 transition-all duration-700"></div>
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
            {/* Left: Identity */}
            <div className="flex items-center gap-5 w-full md:w-auto">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 p-0.5 shadow-lg shadow-gold-600/20">
                <div className="w-full h-full rounded-2xl bg-slate-950 flex items-center justify-center">
                  <span className="text-2xl font-serif text-gold-400 font-bold">{candidateName.charAt(0).toUpperCase()}</span>
                </div>
              </div>
              <div>
                <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-mono mb-1"><EditableText contentKey="ui.profile.label" fallback="Candidate Profile" /></p>
                <h3 className="text-2xl font-serif text-white tracking-tight">{candidateName}</h3>
              </div>
            </div>

            {/* Center: Progression */}
            <div className="flex-1 w-full max-w-md">
              <div className="flex justify-between items-end mb-3">
                <span className="text-slate-400 text-[10px] uppercase font-mono tracking-widest"><EditableText contentKey="ui.profile.path_label" fallback="Syllospherical Path" /></span>
                <span className="text-gold-400 font-mono text-xs font-bold">{Math.round((completedCount/totalCount)*100)}% <EditableText contentKey="ui.profile.verified" fallback="Verified" /></span>
              </div>
              <div className="h-2 w-full bg-slate-950 rounded-full border border-white/5 overflow-hidden p-0.5">
                <div 
                  className="h-full bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600 rounded-full shadow-[0_0_10px_rgba(251,191,36,0.3)] transition-all duration-1000 ease-out" 
                  style={{ width: `${(completedCount/totalCount)*100}%` }}
                ></div>
              </div>
            </div>

            {/* Right: Stats */}
            <div className="flex items-center gap-8 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-white/5 pt-6 md:pt-0">
               <div className="text-center md:text-right">
                  <p className="text-slate-500 text-[9px] uppercase tracking-widest font-mono mb-1"><EditableText contentKey="ui.profile.verified" fallback="Verified" /></p>
                  <p className="text-white font-serif text-lg">{completedCount} <span className="text-slate-600 text-xs">/ {totalCount}</span></p>
               </div>
               <div className="h-10 w-px bg-white/5 hidden md:block"></div>
               <div className="text-center md:text-right">
                  <p className="text-slate-500 text-[9px] uppercase tracking-widest font-mono mb-1"><EditableText contentKey="ui.profile.status" fallback="Status" /></p>
                  <p className="text-gold-400 font-serif text-lg">{completedCount >= totalCount ? <EditableText contentKey="ui.profile.adept" fallback="Adept" /> : <EditableText contentKey="ui.profile.initiate" fallback="Initiate" />}</p>
               </div>
            </div>
          </div>
        </div>
      </div>

      <header className="mb-10 md:mb-20 text-center z-10 fade-in">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif text-white mb-4 md:mb-6 tracking-tight drop-shadow-sm"><EditableText contentKey="ui.levels.title" fallback="Course Levels" /></h1>
        <div className="h-1.5 w-24 md:w-32 bg-gradient-to-r from-transparent via-gold-500 to-transparent mx-auto rounded-full"></div>
      </header>

      <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-12 md:gap-20 w-full max-w-3xl z-10 fade-in">
        {levels.map((level, index) => {
          const isUnlocked = unlockedLevels.includes(level);
          return (
            <button
              key={level}
              onClick={() => handleLevelClick(level)}
              className={`flex flex-col items-center group transition-all duration-500 ${isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed'} w-[40%] sm:w-auto`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="relative">
                {/* Outer Ring */}
                <div className={`absolute -inset-4 rounded-full transition-all duration-500 ${
                  isUnlocked 
                    ? 'bg-gold-500/0 group-hover:bg-gold-500/10 border-2 border-transparent group-hover:border-gold-500/20 scale-110' 
                    : 'bg-transparent'
                }`}></div>

                {/* Main Badge */}
                <div className={`w-28 h-28 sm:w-32 sm:h-32 md:w-44 md:h-44 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 relative z-10 ${
                  isUnlocked 
                    ? 'bg-gradient-to-br from-amber-300 via-gold-500 to-amber-600 scale-105 group-hover:scale-110 group-hover:-translate-y-2 shadow-gold-500/40' 
                    : 'bg-slate-800/50 border-4 border-slate-700/50 opacity-50 grayscale'
                }`}>
                  {/* Inner Shine */}
                  {isUnlocked && (
                    <div className="absolute inset-2 rounded-full border border-white/20 bg-gradient-to-tl from-transparent to-white/10"></div>
                  )}

                  {isUnlocked ? (
                    <MedalIcon size={48} className="text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] sm:scale-125 md:scale-150" />
                  ) : (
                    <div className="relative transform sm:scale-110 md:scale-125">
                      <MedalIcon size={48} className="text-slate-600" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <LockIcon size={24} className="text-slate-400" />
                      </div>
                    </div>
                  )}

                  {/* Status Indicator */}
                  {isUnlocked && (
                    <div className="absolute -bottom-2 md:bottom-2 right-2 md:right-4 bg-emerald-500 text-white p-1.5 md:p-2 rounded-full shadow-xl border-4 border-[#020617] transform translate-y-1/4">
                      <CheckCircleIcon className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-10 flex flex-col items-center">
                <span className={`text-xl font-bold uppercase tracking-[0.2em] transition-all duration-300 ${
                  isUnlocked ? 'text-gold-400 group-hover:text-gold-200 group-hover:tracking-[0.3em]' : 'text-slate-600'
                }`}>
                  {level}
                </span>
                {isUnlocked ? (
                  <div className="h-0.5 w-0 group-hover:w-full bg-gold-500 mt-2 transition-all duration-500 rounded-full"></div>
                ) : (
                  <span className="text-[10px] text-slate-700 mt-2 font-mono uppercase tracking-widest"><EditableText contentKey="ui.levels.locked_label" fallback="Locked" /></span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {popupMessage && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur-xl border border-gold-500/30 text-gold-200 px-10 py-5 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom-8 fade-in duration-500 z-50 flex items-center gap-4">
          <div className="w-10 h-10 bg-gold-500/20 rounded-full flex items-center justify-center">
            <LockIcon size={20} className="text-gold-500" />
          </div>
          <span className="text-sm font-bold uppercase tracking-widest">{popupMessage}</span>
        </div>
      )}

      <button 
        onClick={onBack}
        className="mt-24 text-slate-600 hover:text-gold-500 text-[10px] uppercase tracking-[0.4em] transition-all font-mono group flex items-center gap-3"
      >
        <div className="w-8 h-px bg-slate-800 group-hover:bg-gold-500/50 transition-all"></div>
        <EditableText contentKey="ui.levels.return_btn" fallback="Return to Identity" />
        <div className="w-8 h-px bg-slate-800 group-hover:bg-gold-500/50 transition-all"></div>
      </button>
    </div>
  );
};

// --- Dashboard Component (Lesson Page) ---
const Dashboard = ({ 
  candidate, 
  activeLevel,
  onSelectLesson, 
  onBackToLevels,
  completedLessonIds,
  lessons,
  isAdmin
}: { 
  candidate: Candidate, 
  activeLevel: string,
  onSelectLesson: (id: number) => void, 
  onBackToLevels: () => void,
  completedLessonIds: number[],
  lessons: Lesson[],
  isAdmin?: boolean
}) => {
  const { get: cms } = useCMS();
  const levelLessons = useMemo(() => {
    return lessons.filter(l => l.difficulty === activeLevel);
  }, [activeLevel, lessons]);

  return (
    <div className="min-h-screen p-8 max-w-5xl mx-auto relative">
      {/* Background Glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-64 bg-gold-500/5 blur-[100px] rounded-full -z-10"></div>

      <header className="mb-14 md:mb-20 flex flex-col items-center fade-in relative w-full">
        <div className="relative mb-6 md:mb-0 md:absolute md:top-0 md:left-4 z-10">
             <button onClick={onBackToLevels} className="p-3 bg-slate-900 border border-gold-500/20 rounded-2xl text-gold-400 hover:bg-gold-600 hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 group shadow-xl">
                <ArrowLeftIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                <EditableText contentKey="ui.dashboard.levels_btn" fallback="Levels" />
             </button>
        </div>
        <div className="text-center w-full px-4">
          <h1 className="text-4xl sm:text-5xl font-serif text-white mb-3 tracking-tight uppercase drop-shadow-sm break-words">{activeLevel}</h1>
          <div className="flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-gold-500/50"></div>
            <p className="text-gold-500/60 text-[10px] font-mono uppercase tracking-[0.4em]"><EditableText contentKey="ui.dashboard.modules_label" fallback="Verification Modules" /></p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-gold-500/50"></div>
          </div>
        </div>
      </header>

      <div className="flex flex-col items-center gap-10 sm:gap-16 mb-24 md:mb-32">
        {/* Group lessons in rows of 3 */}
        {Array.from({ length: Math.ceil(levelLessons.length / 3) }).map((_, rowIndex) => (
          <div key={rowIndex} className="flex flex-wrap justify-center gap-6 sm:gap-10 md:gap-24 w-full fade-in" style={{ animationDelay: `${rowIndex * 0.1}s` }}>
            {levelLessons.slice(rowIndex * 3, rowIndex * 3 + 3).map((lesson, idx) => {
              const isCompleted = completedLessonIds.includes(lesson.id);
              const globalIdx = rowIndex * 3 + idx;
              const isUnlocked = isAdmin || globalIdx === 0 || completedLessonIds.includes(levelLessons[globalIdx - 1].id);
              
              return (
                <button 
                  key={lesson.id} 
                  onClick={() => isUnlocked && onSelectLesson(lesson.id)}
                  className={`flex flex-col items-center w-24 sm:w-36 md:w-48 group transition-all duration-500 ${!isUnlocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="relative">
                    {/* Hover Glow */}
                    {isUnlocked && (
                      <div className="absolute -inset-4 bg-gold-500/0 group-hover:bg-gold-500/10 rounded-full blur-xl transition-all duration-500"></div>
                    )}

                    {/* Badge Container */}
                    <div className={`w-24 h-24 sm:w-28 sm:h-28 md:w-36 md:h-36 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 relative z-10 ${
                      isCompleted 
                        ? 'bg-gradient-to-br from-amber-300 via-gold-500 to-amber-600 border-4 border-white/20 group-hover:scale-110 group-hover:-translate-y-2 shadow-gold-500/30' 
                        : isUnlocked 
                          ? 'bg-slate-900 border-4 border-gold-500/40 group-hover:border-gold-500 group-hover:scale-110 group-hover:-translate-y-2 shadow-lg' 
                          : 'bg-slate-800/50 border-4 border-slate-700/50 opacity-40 grayscale'
                    }`}>
                      {/* Inner Shine for unlocked/completed */}
                      {isUnlocked && (
                        <div className="absolute inset-2 rounded-full border border-white/10 bg-gradient-to-tl from-transparent to-white/5"></div>
                      )}

                      {isCompleted ? (
                        <div className="relative">
                          <MedalIcon size={48} className="text-white drop-shadow-lg" />
                          <div className="absolute -top-1 -right-1 bg-emerald-500 text-white p-1 rounded-full shadow-lg border-2 border-[#020617]">
                            <CheckCircleIcon size={14} />
                          </div>
                        </div>
                      ) : isUnlocked ? (
                        <MedalIcon size={48} className="text-gold-400 group-hover:text-gold-200 transition-colors" />
                      ) : (
                        <LockIcon size={36} className="text-slate-600" />
                      )}
                    </div>
                  </div>

                  <div className="mt-8 text-center px-2">
                    <span className={`text-[11px] font-bold uppercase tracking-[0.2em] transition-all duration-300 block ${
                      isUnlocked ? 'text-slate-200 group-hover:text-gold-400' : 'text-slate-600'
                    }`}>
                      {lesson.title}
                    </span>
                    {isCompleted && (
                      <span className="text-[9px] text-emerald-500 font-mono uppercase tracking-widest mt-1 block"><EditableText contentKey="ui.lesson.verified" fallback="Verified" /></span>
                    )}
                    {!isUnlocked && (
                      <span className="text-[9px] text-slate-700 font-mono uppercase tracking-widest mt-1 block"><EditableText contentKey="ui.lesson.locked" fallback="Locked" /></span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};



// --- Lesson View Component ---
const LessonView = ({ lesson, candidate, onBack, onComplete }: { lesson: Lesson; candidate: Candidate; onBack: () => void; onComplete: () => void }) => {
  const { get: cms, updateContent, isAdmin } = useCMS();
  const [activeTab, setActiveTab] = useState<Tab>('learn');
  const [content, setContent] = useState<LessonContent | null>(lesson.content || null);
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(lesson.quiz || null);
  const [chatService, setChatService] = useState<GeminiService.ChatService | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [isEditingQuiz, setIsEditingQuiz] = useState(false);
  
  const [loadingStates, setLoadingStates] = useState({ 
    content: !lesson.content, 
    quiz: !lesson.quiz && activeTab === 'quiz',
  });
  const [errors, setErrors] = useState({ content: false, quiz: false });

  const fetchContent = useCallback(async () => {
    if (lesson.content) {
        setContent(lesson.content);
        setLoadingStates(s => ({ ...s, content: false }));
        return;
    }
    setLoadingStates(s => ({ ...s, content: true }));
    setErrors(e => ({ ...e, content: false }));
    try {
      const data = await GeminiService.generateLessonContent(lesson.topic, lesson.description);
      setContent(data);
    } catch (err) {
      setErrors(e => ({ ...e, content: true }));
    } finally {
      setLoadingStates(s => ({ ...s, content: false }));
    }
  }, [lesson]);

  const fetchQuiz = useCallback(async () => {
    // Check SMS first for customized overrides
    if (cms[`lesson.${lesson.id}.quiz`]) {
       try {
           setQuiz(JSON.parse(cms[`lesson.${lesson.id}.quiz`]));
           setLoadingStates(s => ({ ...s, quiz: false }));
           return;
       } catch(e) {}
    }

    if (lesson.quiz) {
        setQuiz(lesson.quiz);
        setLoadingStates(s => ({ ...s, quiz: false }));
        return;
    }
    setLoadingStates(s => ({ ...s, quiz: true }));
    setErrors(e => ({ ...e, quiz: false }));
    try {
      const data = await GeminiService.generateQuiz(lesson.topic);
      setQuiz(data);
    } catch (err) {
      setErrors(e => ({ ...e, quiz: true }));
    } finally {
      setLoadingStates(s => ({ ...s, quiz: false }));
    }
  }, [lesson]);

  useEffect(() => { 
    if (!content && !loadingStates.content && !errors.content) fetchContent(); 
  }, [fetchContent, content, loadingStates.content, errors.content]);

  useEffect(() => {
    if (activeTab === 'quiz' && !quiz && !loadingStates.quiz && !errors.quiz) fetchQuiz();
    if (activeTab === 'tutor' && !chatService) setChatService(new GeminiService.ChatService());
  }, [activeTab, quiz, chatService, fetchQuiz, loadingStates.quiz, errors.quiz]);

  return (
    <div className={`min-h-screen flex flex-col max-w-5xl mx-auto md:p-6 p-4 transition-all duration-500 ${focusMode ? 'max-w-3xl' : ''}`}>
      {!focusMode && (
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 border-b border-white/5 pb-4 fade-in">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-2 bg-gold-600/10 border border-gold-500/20 rounded-xl text-gold-400 hover:bg-gold-600 hover:text-white transition-all shadow-[0_0_15px_rgba(234,179,8,0.1)]"><ArrowLeftIcon /></button>
            <div>
              <h2 className="text-2xl font-serif text-white">{lesson.title}</h2>
              <p className="text-xs text-gold-500/60 uppercase tracking-widest font-mono">Sphere: {lesson.topic}</p>
            </div>
          </div>
          <div className="flex gap-1 bg-slate-900/80 p-1 rounded-xl border border-white/5 backdrop-blur-md overflow-x-auto no-scrollbar">
            <TabButton active={activeTab === 'learn'} onClick={() => setActiveTab('learn')} icon={<BookOpenIcon className="w-4 h-4" />} label={cms('ui.tabs.theory', 'Theory')} />
            <TabButton active={activeTab === 'quiz'} onClick={() => setActiveTab('quiz')} icon={<GraduationCapIcon className="w-4 h-4" />} label={cms('ui.tabs.validate', 'Validate')} />
            <TabButton active={activeTab === 'tutor'} onClick={() => setActiveTab('tutor')} icon={<MessageSquareIcon className="w-4 h-4" />} label={cms('ui.tabs.consult', 'Consult')} />
          </div>
        </div>
      )}

      <div className={`flex-1 bg-slate-900/40 border border-white/5 rounded-3xl p-6 md:p-10 min-h-[500px] shadow-2xl relative overflow-hidden transition-all duration-500 ${focusMode ? 'bg-slate-950/80 border-gold-500/10' : ''}`}>
        {focusMode && (
          <button 
            onClick={() => setFocusMode(false)}
            className="absolute top-6 right-6 p-2 text-slate-600 hover:text-gold-400 transition-colors z-20"
            title="Exit Focus Mode"
          >
            <XCircleIcon className="w-6 h-6" />
          </button>
        )}
        
        {activeTab === 'learn' && (
          <div className="fade-in max-w-3xl mx-auto h-full">
            {!focusMode && (
              <div className="flex justify-end mb-4">
                <button 
                  onClick={() => setFocusMode(true)}
                  className="text-[10px] text-slate-500 hover:text-gold-400 font-mono uppercase tracking-widest flex items-center gap-2 transition-colors"
                >
                  <LightbulbIcon className="w-3 h-3" />
                  <EditableText contentKey="ui.lesson.focus_btn" fallback="Enter Focus Mode" />
                </button>
              </div>
            )}
            {loadingStates.content ? <LoadingState message={cms('ui.lesson.loading', 'Decoding verification protocols...')} /> :
             errors.content ? <ErrorRetry onRetry={fetchContent} /> :
             content ? <>
                {!focusMode && (
                  <div className="mb-8 p-6 bg-gold-900/10 border border-gold-500/20 rounded-2xl text-gold-200/90 italic text-sm leading-relaxed relative">
                    <span className="text-gold-500 font-bold not-italic mr-2">LOGIC_SUMMARY:</span>
                    <EditableText contentKey={`lesson.${lesson.id}.summary`} fallback={content.summary} />
                  </div>
                )}
                <EditableHTML 
                  contentKey={`lesson.${lesson.id}.htmlContent`} 
                  fallbackHTML={content.htmlContent}
                  className={`markdown-content text-slate-300 ${focusMode ? 'prose-lg' : ''}`} 
                />
                {lesson.id === 18 && (
                  <div className="mt-12 pt-12 border-t border-white/5">
                    <SyllogismValidator />
                  </div>
                )}
             </> : <div className="flex items-center justify-center h-full"><button onClick={fetchContent} className="text-gold-400 uppercase font-bold text-xs tracking-widest">Re-Initialize Link</button></div>}
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="fade-in max-w-2xl mx-auto w-full h-full flex flex-col relative">
             {isAdmin && quiz && !loadingStates.quiz && (
              <div className="absolute -top-14 right-0 z-10 flex gap-2">
                 <button 
                   onClick={() => setIsEditingQuiz(!isEditingQuiz)} 
                   className="text-[10px] bg-slate-800 text-slate-300 px-4 py-2 rounded-xl hover:bg-slate-700 font-bold uppercase tracking-widest border border-white/5 shadow-lg"
                 >
                    {isEditingQuiz ? 'Preview Quiz' : 'Edit Quiz'}
                 </button>
              </div>
            )}
            {loadingStates.quiz ? <LoadingState message={cms('ui.quiz.loading', 'Generating integrity checks...')} /> :
             errors.quiz ? <ErrorRetry onRetry={fetchQuiz} /> :
             isEditingQuiz && quiz ? <AdminQuizEditor initialQuiz={quiz} onSave={async (newQuiz) => {
                  setQuiz(newQuiz);
                  setIsEditingQuiz(false);
                  updateContent(`lesson.${lesson.id}.quiz`, JSON.stringify(newQuiz));
                }} onCancel={() => setIsEditingQuiz(false)} /> :
             quiz ? <QuizInterface questions={quiz} onComplete={onComplete} /> : null}
          </div>
        )}

        {activeTab === 'tutor' && (
          <div className="fade-in h-full">
            <LiveConsultInterface lessonId={lesson.id} candidateName={candidate.name} />
          </div>
        )}
      </div>
      
      {/* Reset Tool for stuck sessions */}
      <div className="mt-4 flex justify-end">
          <button 
            onClick={() => {
                setLoadingStates({ content: false, quiz: false });
                setErrors({ content: false, quiz: false });
                setContent(null);
                setQuiz(null);
                fetchContent();
            }}
            className="text-[10px] text-slate-600 hover:text-gold-500 font-mono uppercase tracking-widest transition-colors flex items-center gap-2"
          >
              <LoaderIcon className="w-3 h-3" />
              <EditableText contentKey="ui.lesson.reset_btn" fallback="Recycle Logical Stream" />
          </button>
      </div>
    </div>
  );
};

// --- Sub Components ---
const TabButton = ({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) => (
  <button onClick={onClick} className={`flex items-center gap-2 px-5 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all duration-300 shrink-0 ${active ? 'bg-gold-600 text-white shadow-lg shadow-gold-600/30 scale-105' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}>
    {icon}<span className="hidden md:inline">{label}</span>
  </button>
);

const LoadingState = ({ message }: { message: string }) => (
  <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-gold-400 gap-6">
    <div className="relative"><div className="absolute inset-0 bg-gold-500/20 blur-xl rounded-full animate-pulse"></div><LoaderIcon className="w-12 h-12 relative z-10" /></div>
    <p className="font-mono text-[10px] tracking-[0.3em] uppercase animate-pulse text-center max-w-[250px]">{message}</p>
    <div className="w-32 h-0.5 bg-slate-800 rounded-full overflow-hidden">
        <div className="h-full bg-gold-500 animate-loading-bar"></div>
    </div>
  </div>
);

const ErrorRetry = ({ onRetry }: { onRetry: () => void }) => (
  <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-rose-500/80 gap-6 text-center">
    <XCircleIcon className="w-10 h-10" />
    <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest font-bold">Protocol Breach / Uplink Error</p>
        <p className="text-[10px] text-slate-500 max-w-xs">Failed to synchronize with the logic sphere. Please re-authenticate your request.</p>
    </div>
    <button onClick={onRetry} className="bg-rose-900/20 border border-rose-500/30 text-rose-400 px-8 py-3 rounded-xl text-xs font-bold hover:bg-rose-900/40 transition-all uppercase tracking-widest shadow-lg shadow-rose-900/10">Re-verify Link</button>
  </div>
);

const QuizInterface = ({ questions, onComplete }: { questions: QuizQuestion[]; onComplete: () => void }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>([]);

  const question = questions[currentIndex];

  useEffect(() => {
    if (question?.type === 'word-bank' && question.wordBank) {
      setAvailableWords([...question.wordBank]);
      setSelectedWords([]);
    }
    setShowResult(false);
    setSelectedOption(null);
  }, [currentIndex, question]);

  const handleSelectOption = (idx: number) => {
    if (showResult) return;
    setSelectedOption(idx);
    const correct = idx === question.correctAnswer;
    setIsCorrect(correct);
    setShowResult(true);
    if (correct) setScore(s => s + 1);
  };

  const handleWordClick = (word: string, index: number) => {
    if (showResult) return;
    setSelectedWords([...selectedWords, word]);
    const newAvailable = [...availableWords];
    newAvailable.splice(index, 1);
    setAvailableWords(newAvailable);
  };

  const handleRemoveWord = (word: string, index: number) => {
    if (showResult) return;
    const newSelected = [...selectedWords];
    newSelected.splice(index, 1);
    setSelectedWords(newSelected);
    setAvailableWords([...availableWords, word]);
  };

  const handleCheckWordBank = () => {
    if (showResult) return;
    const correct = JSON.stringify(selectedWords) === JSON.stringify(question.correctSequence);
    setIsCorrect(correct);
    setShowResult(true);
    if (correct) setScore(s => s + 1);
  };

  const handleNext = () => {
    setShowResult(false);
    if (currentIndex === questions.length - 1) {
      onComplete();
    }
    setCurrentIndex(prev => prev + 1);
  };

  const { get: cms } = useCMS();
  if (currentIndex >= questions.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center fade-in py-10">
        <div className="w-24 h-24 bg-gold-500/10 rounded-full flex items-center justify-center mb-6 border border-gold-500/20"><GraduationCapIcon className="w-12 h-12 text-gold-400" /></div>
        <h3 className="text-3xl font-serif text-white mb-2"><EditableText contentKey="ui.quiz.complete_title" fallback="Evaluation Complete" /></h3>
        <p className="text-slate-500 font-mono text-xs uppercase tracking-widest mb-8">Verification Accuracy: {score} / {questions.length}</p>
        <button onClick={() => { setCurrentIndex(0); setScore(0); }} className="bg-gold-600 hover:bg-gold-500 text-white px-10 py-4 rounded-xl font-bold uppercase tracking-widest text-xs transition-all shadow-xl shadow-gold-600/20"><EditableText contentKey="ui.quiz.restart_btn" fallback="Restart Protocol" /></button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* Progress Bar */}
      <div className="w-full h-2 bg-slate-800 rounded-full mb-8 overflow-hidden">
        <div 
          className="h-full bg-gold-500 transition-all duration-500" 
          style={{ width: `${((currentIndex) / questions.length) * 100}%` }}
        ></div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">
            {question.type === 'word-bank' ? 'Tap what you hear' : question.question}
          </h2>
        </div>

        {question.type === 'word-bank' ? (
          <div className="flex flex-col flex-1">
            {/* Character and Audio */}
            <div className="flex items-center gap-6 mb-12">
              <div className="w-24 h-24 bg-gold-500/20 rounded-full flex items-center justify-center relative">
                <BrainCircuitIcon className="w-12 h-12 text-gold-400" />
                <div className="absolute -right-2 top-0 bg-slate-900 border border-white/10 p-2 rounded-xl shadow-xl">
                   <div className="flex gap-2">
                      <button className="p-2 bg-gold-600 rounded-lg text-white hover:bg-gold-500 transition-colors">
                        <Volume2Icon size={20} />
                      </button>
                      <button className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
                        <TurtleIcon size={20} />
                      </button>
                   </div>
                </div>
              </div>
              <div className="flex-1 p-4 bg-slate-800/50 rounded-2xl border border-white/5 relative">
                <div className="absolute left-0 top-1/2 -translate-x-full -translate-y-1/2 w-0 h-0 border-t-[10px] border-t-transparent border-b-[10px] border-b-transparent border-r-[15px] border-r-slate-800/50"></div>
                <p className="text-slate-400 italic text-sm">"Listen carefully to the logical sequence..."</p>
              </div>
            </div>

            {/* Selection Area */}
            <div className="min-h-[100px] border-y border-white/10 py-6 mb-8 flex flex-wrap gap-2 items-center">
              {selectedWords.map((word, idx) => (
                <button 
                  key={`selected-${idx}`}
                  onClick={() => handleRemoveWord(word, idx)}
                  className="px-4 py-2 bg-slate-900 border border-gold-500/30 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-all animate-in fade-in zoom-in duration-200"
                >
                  {word}
                </button>
              ))}
              {selectedWords.length === 0 && (
                <div className="w-full text-center text-slate-600 font-mono text-[10px] uppercase tracking-widest">Select words below</div>
              )}
            </div>

            {/* Word Bank */}
            <div className="flex flex-wrap gap-3 justify-center mb-12">
              {availableWords.map((word, idx) => (
                <button 
                  key={`bank-${idx}`}
                  onClick={() => handleWordClick(word, idx)}
                  className="px-5 py-3 bg-slate-800 border border-white/10 text-white rounded-xl text-sm font-medium hover:bg-slate-700 active:scale-95 transition-all shadow-lg"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 flex-1">
            {question.options.map((opt, idx) => {
              let styles = "border-white/5 bg-white/5 hover:border-gold-500/40 hover:bg-gold-500/5";
              if (showResult) {
                if (idx === question.correctAnswer) styles = "border-emerald-500/40 bg-emerald-900/10 text-emerald-300";
                else if (idx === selectedOption) styles = "border-rose-500/40 bg-rose-900/10 text-rose-300";
                else styles = "border-white/5 opacity-30 grayscale";
              } else if (selectedOption === idx) styles = "border-gold-500 bg-gold-900/10 text-gold-200";
              return (
                <button key={idx} onClick={() => handleSelectOption(idx)} disabled={showResult} className={`w-full text-left p-6 rounded-2xl border transition-all duration-300 group ${styles}`}>
                  <div className="flex items-center"><span className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center font-mono text-[10px] mr-5 border border-white/5 group-hover:border-gold-500/30 transition-colors">{String.fromCharCode(65 + idx)}</span><span className="text-sm font-medium">{opt}</span></div>
                </button>
              );
            })}
          </div>
        )}

        {/* Action Area */}
        <div className="mt-auto pt-6">
          {!showResult ? (
            <button 
              onClick={question.type === 'word-bank' ? handleCheckWordBank : undefined}
              disabled={question.type === 'word-bank' ? selectedWords.length === 0 : selectedOption === null}
              className={`w-full py-5 rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] transition-all border ${
                (question.type === 'word-bank' ? selectedWords.length > 0 : selectedOption !== null)
                ? 'bg-gold-600 text-white border-gold-500 shadow-xl shadow-gold-600/20' 
                : 'bg-slate-800 text-slate-500 border-white/5 cursor-not-allowed'
              }`}
            >
              <EditableText contentKey="ui.quiz.check_btn" fallback="Check Protocol" />
            </button>
          ) : (
            <div className={`p-6 rounded-2xl border animate-in slide-in-from-bottom-4 duration-300 ${isCorrect ? 'border-emerald-500/20 bg-emerald-900/10' : 'border-rose-500/20 bg-rose-900/10'}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  {isCorrect ? <CheckCircleIcon className="text-emerald-500" /> : <XCircleIcon className="text-rose-500" />}
                  <div>
                    <h4 className={`font-bold text-lg ${isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isCorrect ? <EditableText contentKey="ui.quiz.correct_label" fallback="Excellent! Meaning:" /> : <EditableText contentKey="ui.quiz.wrong_label" fallback="Incorrect. Target:" />}
                    </h4>
                    {question.translation && (
                      <p className="text-white font-medium">{question.translation}</p>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-slate-400 text-xs mb-6 leading-relaxed">{question.explanation}</p>
              <button 
                onClick={handleNext} 
                className={`w-full py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${
                  isCorrect ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                } text-white`}
              >
                <EditableText contentKey="ui.quiz.continue_btn" fallback="Continue" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const { isAdmin } = useCMS();
  const [view, setView] = useState<AppView>('landing');
  const [candidate, setCandidate] = useState<Candidate>({ name: '', level: 'Novice' });
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [completedLessonIds, setCompletedLessonIds] = useState<number[]>([]);
  const [activeLevel, setActiveLevel] = useState<string>('Beginner');
  const [isSyncing, setIsSyncing] = useState(false);
  const [authModal, setAuthModal] = useState<AuthModalMode>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [userEmail, setUserEmail] = useState('');

  // ── Restore session on page load ────────────────────────────────────────
  const loadProgressFromSupabase = async () => {
    setIsSyncing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_progress')
        .select('completed_lessons')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Supabase load error:', error);
      } else if (data && data.completed_lessons) {
        setCompletedLessonIds(data.completed_lessons);
      }
    } catch (err) {
      console.error('Failed to load progress:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Supabase: Lesson complete ആകുമ്പോൾ save ചെയ്യുക
  const saveProgressToSupabase = async (newCompletedIds: number[]) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('user_progress')
        .upsert(
          { user_id: user.id, user_name: candidate.name, completed_lessons: newCompletedIds, updated_at: new Date().toISOString() },
          { onConflict: 'user_id' }
        );

      if (error) {
        console.error('Supabase save error:', error);
      }
    } catch (err) {
      console.error('Failed to save progress:', err);
    }
  };

  const fetchLessons = async () => {
    const data = await getLessons();
    if (data && data.length > 0) setLessons(data);
  };

  useEffect(() => {
    const restoreSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        const email = session.user.email;
        const name = email.split('@')[0];
        setCandidate({ name, level: 'Novice' });
        setUserEmail(email);
        await loadProgressFromSupabase();
        // We DON'T setView('userDashboard') here. Let the user stay on Landing until they choose to continue.
      }
      setSessionChecked(true);

      // Admin quick-login trigger
      if (window.location.pathname === '/admin') {
        if (!session?.user) {
          setAuthModal('login');
        }
        window.history.replaceState({}, '', '/');
      }
    };
    restoreSession();

    // Fetch lessons from Supabase
    fetchLessons();

    // Start heartbeat to keep Supabase free tier alive
    const stopHeartbeat = startHeartbeat();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        setView('landing');
        setCandidate({ name: '', level: 'Novice' });
        setCompletedLessonIds([]);
        setActiveLessonId(null);
        setActiveLevel('Beginner');
      }
    });
    return () => {
      subscription.unsubscribe();
      stopHeartbeat();
    };
  }, []);

  // ── Auth handlers ────────────────────────────────────────────────────────
  const handleAuthSuccess = async (email: string) => {
    const name = email.split('@')[0];
    setAuthModal(null);
    setCandidate({ name, level: 'Novice' });
    setUserEmail(email);
    await loadProgressFromSupabase();
    setView('userDashboard');
  };

  const handleNeedsVerification = (email: string) => {
    setPendingEmail(email);
    setAuthModal(null);
    setView('signupSuccess');
  };

  // ── Logout ───────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const unlockedLevels = useMemo(() => {
    const levels = ['Beginner', 'Intermediate', 'Advanced', 'Master'];
    if (isAdmin) return levels;
    const unlocked = ['Beginner'];
    
    for (let i = 0; i < levels.length - 1; i++) {
      const currentLevel = levels[i];
      const nextLevel = levels[i + 1];
      const levelLessons = lessons.filter(l => l.difficulty === currentLevel);
      const allCompleted = levelLessons.length > 0 && levelLessons.every(l => completedLessonIds.includes(l.id));
      
      if (allCompleted) {
        unlocked.push(nextLevel);
      } else {
        break;
      }
    }
    return unlocked;
  }, [completedLessonIds, lessons, isAdmin]);

  const handleEnrollment = async (name: string) => { 
    setCandidate({ ...candidate, name }); 
    await loadProgressFromSupabase();
    setView('userDashboard'); 
  };

  const handleSelectLevel = (level: string) => {
    setActiveLevel(level);
    setView('dashboard');
  };

  const activeLesson = useMemo(() => lessons.find(l => l.id === activeLessonId), [activeLessonId, lessons]);

  const handleCompleteLesson = () => {
    if (activeLessonId && !completedLessonIds.includes(activeLessonId)) {
      const newIds = [...completedLessonIds, activeLessonId];
      setCompletedLessonIds(newIds);
      // Supabase-ൽ progress save ചെയ്യുക
      if (candidate.name) {
        saveProgressToSupabase(newIds);
        // Activity log-ൽ രേഖപ്പെടുത്തുക
        logActivity(candidate.name, 'completed_lesson', { lessonId: activeLessonId });

      }
    }
  };

  const showHeader = ['userDashboard', 'levelSelection', 'dashboard', 'lesson', 'adminConsult'].includes(view);

  return (
    <div className={`bg-[#020617] min-h-screen text-slate-200 font-sans selection:bg-gold-500/30 overflow-x-hidden ${showHeader ? 'md:pt-28' : ''}`}>
      <AdminInspector lessons={lessons} onRefreshLessons={async () => {
        const data = await getLessons();
        if (data && data.length > 0) setLessons(data);
      }} />
      {showHeader && (
        <FloatingHeader 
          candidateName={candidate.name} 
          activeLevel={activeLevel} 
          onLogout={handleLogout} 
          onDashboard={() => setView('userDashboard')} 
          onAdminConsult={() => setView('adminConsult')}
          isAdmin={isAdmin}
        />
      )}

      {/* Auth Modal */}
      {authModal && (
        <AuthModal
          initialMode={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={handleAuthSuccess}
          onNeedsVerification={handleNeedsVerification}
        />
      )}

      {view === 'landing' && <Landing onOpenAuth={(mode) => setAuthModal(mode)} isLoggedIn={!!candidate.name} onEnterApp={() => setView('userDashboard')} />}
      {view === 'signupSuccess' && <SignupSuccess email={pendingEmail} onGoToLogin={() => { setView('landing'); setAuthModal('login'); }} />}
      {view === 'enrollment' && <Enrollment onConfirm={handleEnrollment} onBack={() => setView('landing')} />}
      {view === 'userDashboard' && (
        <UserDashboard
          candidateName={candidate.name}
          email={userEmail}
          lessons={lessons}
          completedLessonIds={isAdmin ? lessons.map(l => l.id) : completedLessonIds}
          onBack={() => setView('levelSelection')}
          onHome={() => setView('landing')}
        />
      )}
      {view === 'levelSelection' && (
        <LevelSelection 
          unlockedLevels={unlockedLevels} 
          onSelectLevel={(level) => {
            setActiveLevel(level);
            setView('dashboard');
          }}
          onBack={() => setView('landing')}
          candidateName={candidate.name}
          completedCount={completedLessonIds.length}
          totalCount={lessons.length || 18}
        />
      )}
      {view === 'dashboard' && (
        <Dashboard 
          candidate={candidate} 
          activeLevel={activeLevel}
          onSelectLesson={(id) => {
            setActiveLessonId(id);
            setView('lesson');
          }}
          onBackToLevels={() => setView('levelSelection')}
          completedLessonIds={completedLessonIds}
          lessons={lessons}
          isAdmin={isAdmin}
        />
      )}
      {view === 'adminConsult' && isAdmin && (
        <AdminConsultDesk
          lessons={lessons}
          onBack={() => setView('userDashboard')}
        />
      )}
      {view === 'lesson' && activeLesson && (
        <LessonView 
          lesson={activeLesson}
          candidate={candidate}
          onBack={() => setView('dashboard')} 
          onComplete={handleCompleteLesson}
        />
      )}
    </div>
  );
}

