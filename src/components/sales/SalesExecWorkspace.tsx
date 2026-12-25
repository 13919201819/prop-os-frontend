import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  PhoneCall,
  CalendarCheck,
  Flame,
  CheckCircle2,
  Clock,
  User,
  Plus,
  Send,
  Sparkles,
  MessageSquare,
  FileText,
  Star,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Lead, LeadStatus } from '../../types';
import { LiveHitlInboxPanel } from '../builder/LiveHitlInboxPanel';
import { LeadConversionPipeline } from '../builder/LeadConversionPipeline';
import { BuilderAdminDashboard } from '../builder/BuilderAdminDashboard';

export const SalesExecWorkspace: React.FC = () => {
  const { leads, bookings, activeProject, canViewAdminDashboard, updateLeadStatus, addSalesNote, markLeadContacted } = useApp();

  const [execTab, setExecTab] = useState<'leads' | 'conversion' | 'admin_metrics'>('leads');

  const execDisplayName = (() => {
    try {
      const p = localStorage.getItem('propsales_user_profile');
      if (p) {
        const parsed = JSON.parse(p);
        if (parsed?.name) return String(parsed.name);
      }
    } catch { }
    return 'Sales Executive';
  })();

  // Strictly scoped to active project when one is selected in top Navbar
  const assignedLeads = leads.filter(l => {
    if (activeProject?.id && activeProject.id !== 'none') {
      return !l.projectId || l.projectId === activeProject.id;
    }
    return true;
  });

  const [selectedLead, setSelectedLead] = useState<Lead | null>(assignedLeads[0] || null);
  const [noteInput, setNoteInput] = useState('');
  const [callModal, setCallModal] = useState(false);
  const [callingState, setCallingState] = useState<'idle' | 'calling' | 'connected'>('idle');

  useEffect(() => {
    if (assignedLeads.length > 0) {
      if (!selectedLead || !assignedLeads.some(l => l.id === selectedLead.id)) {
        setSelectedLead(assignedLeads[0]);
      }
    } else {
      setSelectedLead(null);
    }
  }, [activeProject?.id, leads]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteInput.trim()) return;
    addSalesNote(selectedLead.id, noteInput, `${execDisplayName} (Sales Exec)`);
    setNoteInput('');
    const updated = leads.find(l => l.id === selectedLead.id);
    if (updated) setSelectedLead({ ...updated });
  };

  const handleSimulateCall = () => {
    if (selectedLead) {
      markLeadContacted(selectedLead.id, {
        channel: 'Call',
        note: `${execDisplayName} initiated buyer outreach call`,
      });
    }
    setCallModal(true);
    setCallingState('calling');
    setTimeout(() => setCallingState('connected'), 1500);
  };

  const closedCount = assignedLeads.filter(l => l.status === 'Closed Won' || l.status === 'Site Visit Booked').length;
  const convPct = assignedLeads.length > 0 ? ((closedCount / assignedLeads.length) * 100).toFixed(1) : '0.0';

  return (
    <div className="p-4 md:p-6 w-full space-y-6 animate-in fade-in">
      
      {/* Header Banner + Workspace Tab Switcher */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-950 text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Briefcase className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
              Sales Executive Console • {execDisplayName}
              {activeProject?.name ? ` • ${activeProject.name}` : ''}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Assigned Leads, Quotes &amp; Site Visits</h1>
          <p className="text-sm text-emerald-100/80 mt-1 max-w-xl">
            Manage follow-ups, mark leads contacted, send &amp; share buyer quotes via WhatsApp, and close sales for {activeProject?.name || 'your projects'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/15 text-xs font-bold">
            <button
              type="button"
              onClick={() => setExecTab('leads')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                execTab === 'leads' ? 'bg-emerald-500 text-slate-950' : 'text-emerald-100 hover:text-white'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5" /> Assigned Leads &amp; Calls
            </button>
            <button
              type="button"
              onClick={() => setExecTab('conversion')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                execTab === 'conversion' ? 'bg-[#00E5FF] text-slate-950' : 'text-emerald-100 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" /> Lead → Quote → Buyer
            </button>
            {canViewAdminDashboard && (
              <button
                type="button"
                onClick={() => setExecTab('admin_metrics')}
                className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                  execTab === 'admin_metrics' ? 'bg-amber-400 text-slate-950' : 'text-amber-200 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Admin Metrics
              </button>
            )}
          </div>

          <div className="text-right pl-2">
            <span className="text-[10px] uppercase font-bold text-emerald-300">Pipeline Progress</span>
            <p className="text-xl font-extrabold text-white">{convPct}%</p>
          </div>
        </div>
      </div>

      {execTab === 'conversion' && <LeadConversionPipeline />}

      {execTab === 'admin_metrics' && canViewAdminDashboard && <BuilderAdminDashboard />}

      {execTab === 'leads' && (
      <>
      {/* Live Human-in-the-Loop Chat Takeover Console */}
      <LiveHitlInboxPanel defaultExpanded={true} />

      {/* Grid: Assigned Lead Cards (Left) & Call / Note Workspace (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Assigned Lead List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Assigned Priority Leads ({assignedLeads.length})
          </h2>

          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {assignedLeads.map(lead => {
              const isSelected = selectedLead?.id === lead.id;
              return (
                <div
                  key={lead.id}
                  onClick={() => setSelectedLead(lead)}
                  className={`p-4 rounded-2xl border cursor-pointer transition ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{lead.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      lead.leadScore === 'HOT' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-600'
                    }`}>
                      🔥 {lead.leadScore}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-2">
                    <span>{lead.phone}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">{lead.budget}</span>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                    Summary: {lead.conversationSummary}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span>Status: <strong className="text-emerald-600">{lead.status}</strong></span>
                    {lead.visitDate && <span>Visit: <strong>{lead.visitDate.split('T')[0]}</strong></span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lead Execution Detail (7 cols) */}
        {selectedLead ? (
          <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            
            {/* Header Action Row */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{selectedLead.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedLead.preferredConfig} • {selectedLead.budget} • {selectedLead.phone}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSimulateCall}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-lg shadow-emerald-500/20"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Call Buyer Now
                </button>
              </div>
            </div>

            {/* AI Summary card */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> AI Executive Briefing
              </span>
              <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">{selectedLead.conversationSummary}</p>
            </div>

            {/* Sales Notes Section */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Follow-up Call Notes</h4>
              
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedLead.notes.map(n => (
                  <div key={n.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200 mb-1">
                      <span>{n.author}</span>
                      <span className="text-[10px] text-slate-400">{n.date}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{n.text}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveNote} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Record customer reaction or follow-up promise..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" /> Log Note
                </button>
              </form>
            </div>

          </div>
        ) : (
          <div className="lg:col-span-7 p-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 text-xs">
            Select a lead to initiate call or record follow-up notes.
          </div>
        )}

      </div>
      </>
      )}

      {/* Simulated Call Modal */}
      {callModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 shadow-2xl text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center animate-pulse">
              <PhoneCall className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-bold">{selectedLead?.name}</h3>
              <p className="text-xs text-slate-400 mt-1">{selectedLead?.phone}</p>
              <span className="inline-block mt-3 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-bold text-xs border border-emerald-500/20">
                {callingState === 'calling' ? 'Dialing Buyer...' : 'Connected (00:14)'}
              </span>
            </div>

            <div className="pt-4 flex justify-center">
              <button
                onClick={() => setCallModal(false)}
                className="px-6 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-600/30"
              >
                End Call & Log Result
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
