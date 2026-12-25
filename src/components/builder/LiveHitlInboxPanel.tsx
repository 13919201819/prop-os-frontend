import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  UserCheck,
  Send,
  RefreshCw,
  Bot,
  Phone,
  Sparkles,
  CheckCircle2,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';

interface HitlMessage {
  role: 'user' | 'assistant' | 'human_agent' | 'system';
  content: string;
  sender_name?: string | null;
  timestamp?: number;
}

interface HitlSession {
  session_id: string;
  tenant_id?: string;
  hitl_status: 'ai' | 'pending_human' | 'human_active';
  assigned_executive?: { name?: string; role?: string; phone?: string } | null;
  escalation_reason?: string | null;
  context?: {
    buyer_name?: string | null;
    buyer_phone?: string | null;
    preferred_config?: string | null;
    budget_hint?: string | null;
    active_topic?: string | null;
  };
  message_count: number;
  last_message: string;
  updated_at?: number;
  messages: HitlMessage[];
}

export const LiveHitlInboxPanel: React.FC<{ defaultExpanded?: boolean }> = ({ defaultExpanded = false }) => {
  const { activeTenant, currentUser, salesExecutives } = useApp();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [sessions, setSessions] = useState<HitlSession[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiService.listHitlSessions(activeTenant?.id);
      const list: HitlSession[] = Array.isArray(res?.sessions) ? res.sessions : [];
      setSessions(list);
      if (list.length > 0 && (!selectedId || !list.some(s => s.session_id === selectedId))) {
        setSelectedId(list[0].session_id);
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      setLoading(false);
    }
  }, [activeTenant?.id, selectedId]);

  useEffect(() => {
    loadSessions();
    const timer = setInterval(loadSessions, expanded ? 4000 : 12000);
    return () => clearInterval(timer);
  }, [loadSessions, expanded]);

  const pendingCount = sessions.filter(s => s.hitl_status === 'pending_human' || s.hitl_status === 'human_active').length;
  const activeSession = sessions.find(s => s.session_id === selectedId) || sessions[0] || null;

  const agentName = currentUser?.name || salesExecutives?.[0]?.name || 'Senior Sales Executive';
  const agentRole = currentUser?.role === 'builder_admin' ? 'Builder Sales Lead' : 'Sales Executive';

  const handleSendHumanReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !replyText.trim() || sending) return;
    setSending(true);
    try {
      const updated = await apiService.sendHitlReply({
        sessionId: activeSession.session_id,
        message: replyText.trim(),
        tenantId: activeTenant?.id,
        agentName,
        agentRole,
      });
      setReplyText('');
      setSessions(prev =>
        prev.map(s =>
          s.session_id === activeSession.session_id
            ? {
                ...s,
                hitl_status: 'human_active',
                messages: updated?.messages || s.messages,
                last_message: replyText.trim(),
              }
            : s
        )
      );
    } finally {
      setSending(false);
    }
  };

  const handleHandBackToAi = async () => {
    if (!activeSession || sending) return;
    setSending(true);
    try {
      const updated = await apiService.resolveHitlSession(activeSession.session_id, activeTenant?.id, agentName);
      setSessions(prev =>
        prev.map(s =>
          s.session_id === activeSession.session_id
            ? { ...s, hitl_status: 'ai', messages: updated?.messages || s.messages }
            : s
        )
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm overflow-hidden">
      <div
        onClick={() => setExpanded(prev => !prev)}
        className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#111114] transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-[#32D74B]">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Human-in-the-Loop Live Handoffs &amp; Short-Term Memory Inbox
              </h3>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 animate-pulse">
                  {pendingCount} Active Handoff{pendingCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Take over live buyer conversations seamlessly with full short-term conversation memory (no repeated questions).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              loadSessions();
            }}
            className="p-2 rounded-lg border border-slate-200 dark:border-[#1F1F22] text-slate-500 hover:text-slate-900 dark:hover:text-white"
            title="Refresh live buyer sessions"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-700 dark:text-white flex items-center gap-1">
            {expanded ? 'Hide Console' : `Open Console (${sessions.length})`}
            <ChevronRight className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          </span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-200 dark:border-[#1F1F22] grid grid-cols-1 lg:grid-cols-12 min-h-[340px]">
          {/* Session List */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#1F1F22] p-3 space-y-2 max-h-[420px] overflow-y-auto bg-slate-50/50 dark:bg-black/40">
            {sessions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-neutral-400 space-y-1.5">
                <MessageSquare className="w-6 h-6 mx-auto text-slate-400" />
                <p className="font-semibold">No buyer chats in memory yet.</p>
                <p>When a visitor chats in the widget or clicks "Talk to Human", their session &amp; context appear here live.</p>
              </div>
            ) : (
              sessions.map(sess => {
                const isSel = activeSession?.session_id === sess.session_id;
                const badge =
                  sess.hitl_status === 'pending_human'
                    ? { text: 'Needs Human', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' }
                    : sess.hitl_status === 'human_active'
                      ? { text: 'Human Live', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-[#32D74B] border-emerald-500/30' }
                      : { text: 'AI Active', cls: 'bg-sky-500/10 text-sky-700 dark:text-[#00E5FF] border-sky-500/20' };

                return (
                  <div
                    key={sess.session_id}
                    onClick={() => setSelectedId(sess.session_id)}
                    className={`p-3 rounded-xl border cursor-pointer transition space-y-1 ${
                      isSel
                        ? 'bg-white dark:bg-[#111114] border-sky-500 dark:border-[#00E5FF] shadow-sm'
                        : 'bg-white/60 dark:bg-[#0A0A0A] border-slate-200 dark:border-[#1F1F22] hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {sess.context?.buyer_name || `Buyer #${sess.session_id.slice(0, 6)}`}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badge.cls}`}>{badge.text}</span>
                    </div>
                    <div className="flex flex-wrap gap-1 text-[10px] text-slate-500 dark:text-neutral-400">
                      {sess.context?.preferred_config && <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-black">{sess.context.preferred_config}</span>}
                      {sess.context?.budget_hint && <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-black">{sess.context.budget_hint}</span>}
                      {sess.context?.buyer_phone && <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-black">{sess.context.buyer_phone}</span>}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-neutral-300 truncate">{sess.last_message}</p>
                  </div>
                );
              })
            )}
          </div>

          {/* Active Session Transcript + Human Reply Box */}
          <div className="lg:col-span-8 flex flex-col justify-between p-4 space-y-3">
            {!activeSession ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                Select a conversation on the left to inspect its Short-Term Memory and reply directly.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-[#1F1F22]">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {activeSession.context?.buyer_name || `Buyer #${activeSession.session_id.slice(0, 6)}`}
                      </span>
                      {activeSession.context?.buyer_phone && (
                        <span className="text-[11px] font-mono text-emerald-600 dark:text-[#32D74B] flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {activeSession.context.buyer_phone}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                      STM Context: Config <strong>{activeSession.context?.preferred_config || 'Open'}</strong> • Budget{' '}
                      <strong>{activeSession.context?.budget_hint || 'Unspecified'}</strong> • Topic{' '}
                      <strong>{activeSession.context?.active_topic || 'General'}</strong>
                    </p>
                  </div>

                  {activeSession.hitl_status !== 'ai' && (
                    <button
                      type="button"
                      onClick={handleHandBackToAi}
                      disabled={sending}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-700 dark:text-white hover:border-sky-500 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5 text-sky-500" /> Hand Back to AI
                    </button>
                  )}
                </div>

                <div className="flex-1 max-h-[250px] overflow-y-auto space-y-2.5 pr-1">
                  {activeSession.messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl text-xs max-w-[85%] ${
                        m.role === 'user'
                          ? 'bg-slate-100 dark:bg-[#141414] text-slate-900 dark:text-white ml-0 mr-auto'
                          : m.role === 'human_agent'
                            ? 'bg-emerald-600 text-white ml-auto mr-0'
                            : 'bg-sky-50 dark:bg-[#081920] border border-sky-200 dark:border-[#00E5FF]/30 text-slate-800 dark:text-neutral-200 ml-auto mr-0'
                      }`}
                    >
                      <span className="text-[10px] font-bold opacity-80 block mb-0.5">
                        {m.role === 'user'
                          ? activeSession.context?.buyer_name || 'Buyer'
                          : m.role === 'human_agent'
                            ? m.sender_name || agentName
                            : 'AI Assistant'}
                      </span>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendHumanReply} className="flex gap-2 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
                  <input
                    type="text"
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    placeholder={`Reply personally as ${agentName} (pauses AI auto-replies)...`}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" /> Reply as Human
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
