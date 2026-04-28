import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ConsultMessage } from '../types';
import { SendIcon, LoaderIcon, RefreshIcon } from './Icons';
import { useCMS } from '../context/CMSContext';
import { EditableText } from './EditableText';

interface LiveConsultInterfaceProps {
  lessonId: number;
  candidateName: string;
}

export const LiveConsultInterface: React.FC<LiveConsultInterfaceProps> = ({ lessonId, candidateName }) => {
  const { get: cms } = useCMS();
  const [messages, setMessages] = useState<ConsultMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initThread = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('consult_threads')
        .select('*')
        .eq('user_id', user.id)
        .eq('lesson_id', lessonId)
        .maybeSingle();
        
      if (data) {
        setThreadId(data.id);
        fetchMessages(data.id);
      } else {
        const { data: newThread } = await supabase
          .from('consult_threads')
          .insert([{ user_id: user.id, user_name: candidateName, lesson_id: lessonId }])
          .select()
          .single();
        if (newThread) setThreadId(newThread.id);
      }
    };
    initThread();
  }, [lessonId, candidateName]);

  const fetchMessages = async (tId: string) => {
    const { data } = await supabase
      .from('consult_messages')
      .select('*')
      .eq('thread_id', tId)
      .order('created_at', { ascending: true });
    if (data) setMessages(data);
  };

  useEffect(() => {
    if (threadId) {
      const channel = supabase.channel(`messages-user-${threadId}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'consult_messages', filter: `thread_id=eq.${threadId}` },
          (payload) => { 
            const newMsg = payload.new as ConsultMessage;
            setMessages(prev => {
              if (prev.find(m => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
          }
        ).subscribe();
      return () => { supabase.removeChannel(channel); };
    }
  }, [threadId]);

  useEffect(() => { 
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; 
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || !threadId) return;
    
    setIsTyping(true);
    const { data: newMsg, error } = await supabase.from('consult_messages').insert([{
      thread_id: threadId,
      sender_role: 'student',
      message: input,
    }]).select().single();

    if (!error && newMsg) {
      setInput('');
      setMessages(prev => {
        if (prev.find(m => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
      // Reactivate thread if it was resolved
      await supabase.from('consult_threads').update({ status: 'open' }).eq('id', threadId);
    }
    setIsTyping(false);
  };

  return (
    <div className="flex flex-col h-[600px] -m-6 md:-m-10 relative">
      {threadId && (
         <button onClick={() => fetchMessages(threadId)} className="absolute top-6 right-6 z-10 bg-slate-900/80 border border-white/5 text-slate-400 p-2 rounded-lg text-[10px] uppercase font-bold tracking-widest hover:text-white hover:bg-slate-800 transition-all flex items-center gap-2 backdrop-blur-md">
            <RefreshIcon className="w-4 h-4" /> Sync
         </button>
      )}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 md:p-10 pt-16 space-y-8 scroll-smooth">
        {messages.length === 0 && (
          <div className="text-center text-slate-500 py-10 fade-in">
            <p className="text-sm">Initiate secure communication with the Master Logician.</p>
            <p className="text-[10px] font-mono uppercase tracking-widest mt-2">{candidateName} • Module {lessonId}</p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender_role === 'student' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-6 rounded-3xl leading-relaxed text-sm shadow-xl ${
              msg.sender_role === 'student' 
                ? 'bg-gold-600 text-white rounded-tr-none' 
                : 'bg-slate-950/60 text-slate-300 rounded-tl-none border border-white/5'
            }`}>
              <div className="text-[9px] uppercase tracking-widest opacity-50 mb-2 font-bold">
                {msg.sender_role === 'student' ? <EditableText contentKey="ui.tutor.candidate" fallback="Candidate" /> : <EditableText contentKey="ui.tutor.admin" fallback="Master Logician" />}
              </div>
              <div className="whitespace-pre-wrap">{msg.message}</div>
              <span className={`text-[9px] block mt-4 font-mono ${msg.sender_role === 'student' ? 'text-gold-200' : 'text-slate-500'}`}>
                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="p-8 bg-slate-950/80 backdrop-blur-md border-t border-white/5">
        <div className="flex gap-4 max-w-3xl mx-auto">
          <input 
            type="text" 
            value={input} 
            onChange={(e) => setInput(e.target.value)} 
            onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
            placeholder={cms('ui.tutor.placeholder', 'Type inquiry for verification...')} 
            className="flex-1 bg-slate-900/80 border border-white/10 text-white rounded-2xl px-6 py-4 focus:border-gold-500/50 focus:outline-none text-sm transition-all focus:ring-1 focus:ring-gold-500/10" 
          />
          <button 
            onClick={handleSend} 
            disabled={!input.trim() || isTyping || !threadId} 
            className="bg-gold-600 hover:bg-gold-500 disabled:opacity-30 text-white px-6 py-4 rounded-2xl shadow-lg shadow-gold-600/30 transition-all active:scale-95 flex items-center justify-center"
          >
            {isTyping ? <LoaderIcon className="w-5 h-5 animate-spin" /> : <SendIcon className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
