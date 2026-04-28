import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Lesson } from '../types';
import { 
  ArrowLeftIcon, CheckCircleIcon, LockIcon, MedalIcon, 
  BrainCircuitIcon, GraduationCapIcon, LoaderIcon 
} from './Icons';

interface UserDashboardProps {
  candidateName: string;
  email: string;
  lessons: Lesson[];
  completedLessonIds: number[];
  onBack: () => void;
  onHome?: () => void;
}

const UserDashboard: React.FC<UserDashboardProps> = ({
  candidateName,
  email,
  lessons,
  completedLessonIds,
  onBack,
  onHome,
}) => {
  const [joinDate, setJoinDate] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Fetch user's join date from Supabase auth
  useEffect(() => {
    const fetchUserMeta = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.created_at) {
          const date = new Date(user.created_at);
          setJoinDate(date.toLocaleDateString('en-US', { 
            month: 'long', year: 'numeric', day: 'numeric' 
          }));
        }
      } catch (err) {
        console.warn('Failed to fetch user meta:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchUserMeta();
  }, []);

  // Stats
  const totalLessons = lessons.length || 18;
  const completedCount = completedLessonIds.length;
  const progressPercent = Math.round((completedCount / totalLessons) * 100);
  const xp = completedCount * 10;
  const statusLabel = completedCount >= totalLessons ? 'Adept' : completedCount > 0 ? 'Scholar' : 'Initiate';
  const statusColor = completedCount >= totalLessons ? 'text-gold-400' : completedCount > 0 ? 'text-emerald-400' : 'text-slate-400';

  // Level breakdown
  const levels = ['Beginner', 'Intermediate', 'Advanced', 'Master'] as const;
  const levelData = useMemo(() => {
    return levels.map(level => {
      const levelLessons = lessons.filter(l => l.difficulty === level);
      const completed = levelLessons.filter(l => completedLessonIds.includes(l.id));
      const allDone = levelLessons.length > 0 && completed.length === levelLessons.length;
      return { level, total: levelLessons.length, completed: completed.length, allDone, lessons: levelLessons };
    });
  }, [lessons, completedLessonIds]);

  // Completed lessons for timeline
  const completedLessonsData = useMemo(() => {
    return lessons.filter(l => completedLessonIds.includes(l.id));
  }, [lessons, completedLessonIds]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <LoaderIcon className="w-10 h-10 text-gold-400" />
          <p className="text-[10px] text-gold-400 font-mono uppercase tracking-[0.3em] animate-pulse">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 md:p-8 max-w-6xl mx-auto relative">
      {/* Background Glows */}
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-gold-500/5 blur-[150px] rounded-full -z-10 animate-pulse-slow"></div>
      <div className="fixed bottom-0 right-1/4 w-[400px] h-[400px] bg-gold-600/5 blur-[120px] rounded-full -z-10 animate-pulse-slow"></div>

      {/* Action Buttons */}
      <div className="mb-8 fade-in flex items-center justify-between">
        {onHome && (
          <button 
            onClick={onHome}
            className="p-3 bg-slate-900 border border-white/10 rounded-2xl text-slate-400 hover:bg-slate-800 hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 group shadow-xl"
          >
            <ArrowLeftIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            Home
          </button>
        )}
        <button 
          onClick={onBack}
          className="p-3 px-6 bg-gold-600 hover:bg-gold-500 rounded-2xl text-white transition-all text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 group shadow-xl shadow-gold-600/20 ml-auto"
        >
          Start Lessons
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-1"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>

      {/* Page Title */}
      <header className="text-center mb-10 md:mb-14 fade-in">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif text-white tracking-tight mb-3">My Dashboard</h1>
        <div className="flex items-center justify-center gap-4">
          <div className="h-px w-12 bg-gradient-to-r from-transparent to-gold-500/50"></div>
          <p className="text-gold-500/60 text-[10px] font-mono uppercase tracking-[0.4em]">Personal Analytics</p>
          <div className="h-px w-12 bg-gradient-to-l from-transparent to-gold-500/50"></div>
        </div>
      </header>

      {/* ─── Section 1: Profile Card ─── */}
      <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 shadow-2xl mb-6 fade-in relative overflow-hidden group">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-gold-500/10 blur-[60px] rounded-full group-hover:bg-gold-500/20 transition-all duration-700"></div>
        
        <div className="flex flex-col sm:flex-row items-center gap-6 relative z-10">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 p-0.5 shadow-lg shadow-gold-600/20 shrink-0">
            <div className="w-full h-full rounded-2xl bg-slate-950 flex items-center justify-center">
              <span className="text-3xl font-serif text-gold-400 font-bold">{candidateName.charAt(0).toUpperCase()}</span>
            </div>
          </div>

          {/* Info */}
          <div className="text-center sm:text-left flex-1">
            <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-mono mb-1">Candidate Profile</p>
            <h2 className="text-2xl md:text-3xl font-serif text-white tracking-tight mb-1">{candidateName}</h2>
            <p className="text-slate-500 text-xs font-mono">{email}</p>
          </div>

          {/* Join Date */}
          <div className="text-center sm:text-right shrink-0">
            <p className="text-slate-600 text-[9px] uppercase tracking-widest font-mono mb-1">Member Since</p>
            <p className="text-slate-300 text-sm font-mono">{joinDate || 'Unknown'}</p>
          </div>
        </div>
      </div>

      {/* ─── Section 2: Overall Progress ─── */}
      <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 shadow-2xl mb-6 fade-in" style={{ animationDelay: '0.1s' }}>
        <div className="flex justify-between items-end mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gold-500/10 rounded-xl border border-gold-500/20 flex items-center justify-center">
              <BrainCircuitIcon className="w-5 h-5 text-gold-400" />
            </div>
            <div>
              <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-mono">Syllospherical Path</p>
              <p className="text-white font-serif text-lg">{completedCount} <span className="text-slate-600 text-xs">/ {totalLessons} Lessons</span></p>
            </div>
          </div>
          <span className="text-gold-400 font-mono text-sm font-bold">{progressPercent}%</span>
        </div>

        {/* Progress Bar */}
        <div className="h-3 w-full bg-slate-950 rounded-full border border-white/5 overflow-hidden p-0.5">
          <div 
            className="h-full bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600 rounded-full shadow-[0_0_15px_rgba(251,191,36,0.4)] transition-all duration-1000 ease-out relative overflow-hidden" 
            style={{ width: `${progressPercent}%` }}
          >
            {/* Shimmer Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-loading-bar"></div>
          </div>
        </div>
      </div>

      {/* ─── Section 3: Stats Row ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-6 fade-in" style={{ animationDelay: '0.2s' }}>
        {/* Completed */}
        <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 shadow-2xl text-center group hover:border-gold-500/20 transition-all duration-500">
          <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-500">
            <CheckCircleIcon className="w-7 h-7 text-emerald-400" />
          </div>
          <p className="text-3xl font-serif text-white mb-1">{completedCount}</p>
          <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-mono">Lessons Completed</p>
        </div>

        {/* XP */}
        <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 shadow-2xl text-center group hover:border-gold-500/20 transition-all duration-500">
          <div className="w-14 h-14 bg-gold-500/10 rounded-2xl border border-gold-500/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-500">
            <MedalIcon className="w-7 h-7 text-gold-400" />
          </div>
          <p className="text-3xl font-serif text-white mb-1">{xp}</p>
          <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-mono">Experience Points</p>
        </div>

        {/* Status */}
        <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 shadow-2xl text-center group hover:border-gold-500/20 transition-all duration-500">
          <div className="w-14 h-14 bg-gold-500/10 rounded-2xl border border-gold-500/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-500">
            <GraduationCapIcon className="w-7 h-7 text-gold-400" />
          </div>
          <p className={`text-3xl font-serif mb-1 ${statusColor}`}>{statusLabel}</p>
          <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-mono">Current Rank</p>
        </div>
      </div>

      {/* ─── Section 4: Level Breakdown ─── */}
      <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 shadow-2xl mb-6 fade-in" style={{ animationDelay: '0.3s' }}>
        <h3 className="text-lg font-serif text-white mb-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-gold-500/30 to-transparent"></div>
          <span className="text-gold-500/60 text-[10px] font-mono uppercase tracking-[0.3em]">Level Breakdown</span>
          <div className="h-px flex-1 bg-gradient-to-l from-gold-500/30 to-transparent"></div>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {levelData.map(({ level, total, completed, allDone }, idx) => {
            const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
            const isLocked = idx > 0 && !levelData[idx - 1].allDone;
            
            return (
              <div 
                key={level}
                className={`relative rounded-2xl border p-5 transition-all duration-500 ${
                  allDone 
                    ? 'bg-gold-500/5 border-gold-500/30 shadow-[0_0_20px_rgba(244,147,11,0.1)]'
                    : isLocked 
                      ? 'bg-slate-950/40 border-white/5 opacity-50'
                      : 'bg-slate-950/40 border-white/10 hover:border-gold-500/20'
                }`}
              >
                {/* Level Header */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
                    allDone ? 'text-gold-400' : isLocked ? 'text-slate-600' : 'text-slate-300'
                  }`}>
                    {level}
                  </span>
                  {allDone ? (
                    <CheckCircleIcon className="w-5 h-5 text-gold-400" />
                  ) : isLocked ? (
                    <LockIcon className="w-4 h-4 text-slate-600" />
                  ) : null}
                </div>

                {/* Mini Progress Bar */}
                <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden mb-3">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${
                      allDone 
                        ? 'bg-gradient-to-r from-gold-500 to-gold-400' 
                        : isLocked 
                          ? 'bg-slate-700'
                          : 'bg-gradient-to-r from-gold-600 to-gold-500'
                    }`}
                    style={{ width: `${isLocked ? 0 : percent}%` }}
                  ></div>
                </div>

                {/* Count */}
                <p className={`text-xs font-mono ${isLocked ? 'text-slate-600' : 'text-slate-400'}`}>
                  {isLocked ? 'Locked' : `${completed} / ${total} done`}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Section 5: Completed Lessons Timeline ─── */}
      <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 shadow-2xl fade-in" style={{ animationDelay: '0.4s' }}>
        <h3 className="text-lg font-serif text-white mb-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-gold-500/30 to-transparent"></div>
          <span className="text-gold-500/60 text-[10px] font-mono uppercase tracking-[0.3em]">Completed Lessons</span>
          <div className="h-px flex-1 bg-gradient-to-l from-gold-500/30 to-transparent"></div>
        </h3>

        {completedLessonsData.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-800/50 rounded-2xl border border-white/5 flex items-center justify-center mx-auto mb-4">
              <GraduationCapIcon className="w-8 h-8 text-slate-600" />
            </div>
            <p className="text-slate-500 text-sm mb-1">No lessons completed yet</p>
            <p className="text-slate-600 text-[10px] font-mono uppercase tracking-widest">Start your journey to become an Adept!</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
            {completedLessonsData.map((lesson, idx) => (
              <div 
                key={lesson.id}
                className="flex items-center gap-4 p-4 rounded-2xl bg-slate-950/40 border border-white/5 hover:border-gold-500/20 transition-all duration-300 group"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                {/* Check Icon */}
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <CheckCircleIcon className="w-5 h-5 text-emerald-400" />
                </div>

                {/* Lesson Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{lesson.title}</p>
                  <p className="text-slate-500 text-[10px] font-mono uppercase tracking-widest">{lesson.topic}</p>
                </div>

                {/* Difficulty Badge */}
                <span className={`text-[9px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg border shrink-0 ${
                  lesson.difficulty === 'Beginner' ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5' :
                  lesson.difficulty === 'Intermediate' ? 'text-blue-400 border-blue-500/20 bg-blue-500/5' :
                  lesson.difficulty === 'Advanced' ? 'text-purple-400 border-purple-500/20 bg-purple-500/5' :
                  'text-gold-400 border-gold-500/20 bg-gold-500/5'
                }`}>
                  {lesson.difficulty}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Spacer */}
      <div className="h-12"></div>
    </div>
  );
};

export default UserDashboard;
