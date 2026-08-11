import React, { useState } from 'react';
import {
  Users,
  Flame,
  Search,
  Phone,
  Mail,
  Sparkles,
  MessageSquare,
  Mic,
  FileText,
  UserPlus,
  Building,
  CheckCircle2,
  Check,
  Calendar,
  Download,
  LayoutGrid,
  Table as TableIcon,
  Eye,
  Filter
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Lead, LeadScoreCategory, LeadStatus, FlatConfig } from '../../types';

export const LeadManager: React.FC = () => {
  const {
    leads,
    updateLeadStatus,
    addSalesNote,
    addNewLead,
    projects,
    activeProject
  } = useApp();

  // Filters State
  const [scoreFilter, setScoreFilter] = useState<'ALL' | LeadScoreCategory>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [timelineFilter, setTimelineFilter] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // View Mode State: 'cards' or 'table'
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [selectedLead, setSelectedLead] = useState<Lead | null>(leads[0] || null);
  const [newNoteText, setNewNoteText] = useState('');
  const [activeTab, setActiveTab] = useState<'transcript' | 'voice' | 'notes'>('transcript');
  
  // Manual Lead Creation Modal State
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State for Manual Lead
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualProjectId, setManualProjectId] = useState(activeProject?.id || '');
  const [manualConfig, setManualConfig] = useState<FlatConfig>('3 BHK');
  const [manualBudget, setManualBudget] = useState('₹1.20 Crore');
  const [manualSource, setManualSource] = useState<Lead['source']>('Walk-in / Office');
  const [manualScore, setManualScore] = useState<LeadScoreCategory>('HOT');
  const [manualNotes, setManualNotes] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Date Filtering Helper
  const matchesDateTimeline = (createdAt: string) => {
    if (timelineFilter === 'ALL') return true;
    const leadDate = new Date(createdAt).getTime();
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;

    if (timelineFilter === 'TODAY') {
      return (now - leadDate) <= oneDay;
    } else if (timelineFilter === 'WEEK') {
      return (now - leadDate) <= 7 * oneDay;
    } else if (timelineFilter === 'MONTH') {
      return (now - leadDate) <= 30 * oneDay;
    }
    return true;
  };

  const filteredLeads = leads.filter(l => {
    const matchesScore = scoreFilter === 'ALL' || l.leadScore === scoreFilter;
    const matchesSource = sourceFilter === 'ALL' || l.source === sourceFilter;
    const matchesTime = matchesDateTimeline(l.createdAt || new Date().toISOString());
    const matchesSearch = l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          l.phone.includes(searchTerm) ||
                          l.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          l.projectName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesScore && matchesSource && matchesTime && matchesSearch;
  });

  // Source Stats Breakdown
  const sourceStats = {
    webWidget: leads.filter(l => l.source === 'AI Web Widget').length,
    whatsApp: leads.filter(l => l.source === 'WhatsApp Bot').length,
    voiceAi: leads.filter(l => l.source === 'ElevenLabs Voice AI').length,
    walkIn: leads.filter(l => l.source === 'Walk-in / Office' || l.source === 'Manual Builder Entry').length,
    channelPartner: leads.filter(l => l.source === 'Channel Partner' || l.source === 'Direct Referral').length
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newNoteText.trim()) return;
    addSalesNote(selectedLead.id, newNoteText, 'Builder Admin');
    setNewNoteText('');
    const updated = leads.find(l => l.id === selectedLead.id);
    if (updated) setSelectedLead({ ...updated });
  };

  const handleCreateManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim() || !manualPhone.trim()) return;

    const proj = projects.find(p => p.id === manualProjectId) || activeProject;

    const created = await addNewLead({
      name: manualName,
      phone: manualPhone,
      email: manualEmail || `${manualName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      projectId: proj.id,
      projectName: proj.name,
      budget: manualBudget,
      preferredConfig: manualConfig,
      leadScore: manualScore,
      source: manualSource,
      scoreReason: `Manually added by Builder Admin. High intent buyer requirement: ${manualNotes || 'Standard inquiry'}.`,
      conversationSummary: manualNotes || 'Direct walk-in inquiry logged manually by builder sales team.'
    });

    setIsManualModalOpen(false);
    setSelectedLead(created);

    setManualName('');
    setManualPhone('');
    setManualEmail('');
    setManualNotes('');
    showToast(`Lead for "${created.name}" created successfully!`);
  };

  // Export CSV Functionality
  const handleExportCSV = () => {
    const headers = ['Lead ID', 'Name', 'Phone', 'Email', 'Project', 'Source', 'Budget', 'Config', 'Lead Score', 'Status', 'Created Date'];
    const rows = filteredLeads.map(l => [
      l.id,
      `"${l.name}"`,
      `"${l.phone}"`,
      `"${l.email}"`,
      `"${l.projectName}"`,
      `"${l.source}"`,
      `"${l.budget}"`,
      `"${l.preferredConfig}"`,
      l.leadScore,
      l.status,
      `"${new Date(l.createdAt || Date.now()).toLocaleDateString()}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `PropSales_Leads_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${filteredLeads.length} leads to CSV!`);
  };

  const getSourceBadge = (source: Lead['source']) => {
    switch (source) {
      case 'WhatsApp Bot':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
            <MessageSquare className="w-3 h-3 text-emerald-500" /> WhatsApp
          </span>
        );
      case 'ElevenLabs Voice AI':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center gap-1">
            <Mic className="w-3 h-3 text-purple-500" /> Voice AI
          </span>
        );
      case 'Walk-in / Office':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center gap-1">
            <Building className="w-3 h-3 text-indigo-500" /> Walk-in
          </span>
        );
      case 'Manual Builder Entry':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1">
            <UserPlus className="w-3 h-3 text-amber-500" /> Manual Entry
          </span>
        );
      case 'Channel Partner':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 flex items-center gap-1">
            <Users className="w-3 h-3 text-teal-500" /> Broker / Partner
          </span>
        );
      case 'AI Web Widget':
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-500" /> AI Web Widget
          </span>
        );
    }
  };

  return (
    <div className="p-4 md:p-6 w-full space-y-6 animate-in fade-in transition-colors">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-2xl animate-in slide-in-from-top-4">
          <Check className="w-5 h-5 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-5 h-5 text-rose-500" />
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Lead Management & Structured Timeline Intelligence
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Qualified Leads & Channel Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Filter all leads across entire timeline (Today, This Week, All Time), view structured tables, or export CSV reports.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition"
          >
            <Download className="w-4 h-4 text-emerald-500" /> Export CSV
          </button>
          
          <button
            onClick={() => setIsManualModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-md transition"
          >
            <UserPlus className="w-4 h-4" /> + Add Manual Lead
          </button>
        </div>
      </div>

      {/* Lead Capture Source Breakdown Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-500" /> AI Web Widget
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.webWidget} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <MessageSquare className="w-3 h-3 text-emerald-500" /> WhatsApp Bot
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.whatsApp} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Mic className="w-3 h-3 text-purple-500" /> AI Voice Phone
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.voiceAi} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Building className="w-3 h-3 text-indigo-500" /> Walk-in / Manual
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.walkIn} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Users className="w-3 h-3 text-teal-500" /> Brokers / Partners
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.channelPartner} Leads</p>
        </div>
      </div>

      {/* Comprehensive Filter Toolbar & View Switcher */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search lead by name, phone, email, or project..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Filters Grid */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Timeline Date Filter */}
          <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl text-xs">
            <Calendar className="w-3.5 h-3.5 text-brand-500" />
            <select
              value={timelineFilter}
              onChange={(e) => setTimelineFilter(e.target.value as any)}
              className="bg-transparent font-bold text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="ALL">All Timeline History</option>
              <option value="TODAY">Captured Today</option>
              <option value="WEEK">Last 7 Days (This Week)</option>
              <option value="MONTH">Last 30 Days (This Month)</option>
            </select>
          </div>

          {/* Source Filter */}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Sources</option>
            <option value="AI Web Widget">AI Web Widget</option>
            <option value="WhatsApp Bot">WhatsApp Bot</option>
            <option value="ElevenLabs Voice AI">AI Voice Phone</option>
            <option value="Walk-in / Office">Walk-in / Office</option>
            <option value="Manual Builder Entry">Manual Builder Entry</option>
            <option value="Channel Partner">Channel Partner / Broker</option>
          </select>

          {/* Lead Score Filter */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {(['ALL', 'HOT', 'WARM', 'COLD'] as const).map(sc => (
              <button
                key={sc}
                onClick={() => setScoreFilter(sc)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  scoreFilter === sc
                    ? sc === 'HOT' ? 'bg-rose-600 text-white shadow' :
                      sc === 'WARM' ? 'bg-amber-600 text-white shadow' :
                      sc === 'COLD' ? 'bg-blue-600 text-white shadow' :
                      'bg-slate-900 dark:bg-slate-800 text-white shadow'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sc}
              </button>
            ))}
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                viewMode === 'cards' ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                viewMode === 'table' ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Structured Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* VIEW MODE 1: STRUCTURED DATA TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <TableIcon className="w-4 h-4 text-brand-500" /> Structured Lead Records Data Table ({filteredLeads.length} Leads)
            </h2>
            <span className="text-xs text-slate-400 font-medium">Click any row to inspect conversation details</span>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-950/60">
                <th className="p-3">Buyer Contact</th>
                <th className="p-3">Target Project</th>
                <th className="p-3">Origin Source</th>
                <th className="p-3">Budget & Config</th>
                <th className="p-3">AI Lead Score</th>
                <th className="p-3">Pipeline Status</th>
                <th className="p-3">Captured Date</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-500 italic">
                    No lead records match the selected timeline or source filters.
                  </td>
                </tr>
              ) : (
                filteredLeads.map(l => (
                  <tr
                    key={l.id}
                    onClick={() => {
                      setSelectedLead(l);
                      setViewMode('cards');
                    }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer transition"
                  >
                    <td className="p-3">
                      <span className="font-extrabold text-slate-900 dark:text-white block">{l.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono block">{l.phone}</span>
                    </td>

                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                      {l.projectName}
                    </td>

                    <td className="p-3">
                      {getSourceBadge(l.source)}
                    </td>

                    <td className="p-3">
                      <span className="font-bold text-slate-900 dark:text-white block">{l.budget}</span>
                      <span className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold block">{l.preferredConfig}</span>
                    </td>

                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        l.leadScore === 'HOT' ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20' :
                        l.leadScore === 'WARM' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                        'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      }`}>
                        {l.leadScore}
                      </span>
                    </td>

                    <td className="p-3 font-extrabold text-emerald-600 dark:text-emerald-400">
                      {l.status}
                    </td>

                    <td className="p-3 text-[10px] font-mono text-slate-400">
                      {new Date(l.createdAt || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>

                    <td className="p-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLead(l);
                          setViewMode('cards');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold hover:bg-brand-100 flex items-center gap-1 ml-auto"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW MODE 2: CARDS STREAM VIEW & INSPECTION */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Lead List (5 cols) */}
          <div className="lg:col-span-5 space-y-3 max-h-[700px] overflow-y-auto pr-1">
            {filteredLeads.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                No leads match the selected filters.
              </div>
            ) : (
              filteredLeads.map(lead => {
                const isSelected = selectedLead?.id === lead.id;
                return (
                  <div
                    key={lead.id}
                    onClick={() => setSelectedLead(lead)}
                    className={`p-4 rounded-2xl border transition cursor-pointer space-y-2.5 ${
                      isSelected
                        ? 'bg-brand-50/80 dark:bg-slate-850 border-brand-500 dark:border-brand-500 shadow-md ring-1 ring-brand-500/20'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white">{lead.name}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          lead.leadScore === 'HOT' ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20' :
                          lead.leadScore === 'WARM' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                          'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        }`}>
                          {lead.leadScore}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{lead.budget}</span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{lead.conversationSummary}</p>

                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-200 dark:border-slate-800/80">
                      <div className="flex items-center gap-2">
                        {getSourceBadge(lead.source)}
                        <span className="text-slate-400 font-mono text-[10px]">{lead.phone}</span>
                      </div>
                      <span className="font-bold text-brand-600 dark:text-brand-400">{lead.status}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Selected Lead Deep Inspection (7 cols) */}
          {selectedLead ? (
            <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 flex flex-col justify-between">
              
              {/* Top Details Header */}
              <div className="space-y-4">
                <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{selectedLead.name}</h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20">
                        🔥 {selectedLead.leadScore} LEAD
                      </span>
                      {getSourceBadge(selectedLead.source)}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      <span className="flex items-center gap-1 font-mono"><Phone className="w-3.5 h-3.5" /> {selectedLead.phone}</span>
                      <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {selectedLead.email}</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Project: {selectedLead.projectName}</span>
                    </div>
                  </div>

                  {/* Pipeline Status Selector */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Pipeline Status</label>
                    <select
                      value={selectedLead.status}
                      onChange={(e) => updateLeadStatus(selectedLead.id, e.target.value as LeadStatus)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold text-xs focus:outline-none"
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Site Visit Booked">Site Visit Booked</option>
                      <option value="Negotiation">Negotiation</option>
                      <option value="Closed Won">Closed Won</option>
                      <option value="Lost">Lost</option>
                    </select>
                  </div>
                </div>

                {/* Requirements Summary Grid */}
                <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Budget</span>
                    <p className="font-extrabold text-slate-900 dark:text-white mt-0.5">{selectedLead.budget}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Configuration</span>
                    <p className="font-extrabold text-brand-600 dark:text-brand-400 mt-0.5">{selectedLead.preferredConfig}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Timeline</span>
                    <p className="font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{selectedLead.timeline}</p>
                  </div>
                </div>

                {/* AI Score Justification */}
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-xs flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-amber-700 dark:text-amber-300">Lead Intelligence Summary:</span>
                    <p className="text-slate-700 dark:text-slate-300 mt-0.5">{selectedLead.scoreReason}</p>
                  </div>
                </div>

                {/* Conversation Intelligence & Notes Tabs */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setActiveTab('transcript')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                          activeTab === 'transcript' ? 'bg-brand-500 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Chat History ({selectedLead.chatHistory?.length || 0})
                      </button>
                      <button
                        onClick={() => setActiveTab('voice')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                          activeTab === 'voice' ? 'bg-purple-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" /> Voice Call Transcripts
                      </button>
                      <button
                        onClick={() => setActiveTab('notes')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                          activeTab === 'notes' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" /> Internal Notes ({selectedLead.notes?.length || 0})
                      </button>
                    </div>
                  </div>

                  {/* Tab Content */}
                  {activeTab === 'transcript' && (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {(!selectedLead.chatHistory || selectedLead.chatHistory.length === 0) ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic p-3 text-center bg-slate-50 dark:bg-slate-950 rounded-xl">
                          "{selectedLead.conversationSummary}"
                        </p>
                      ) : (
                        selectedLead.chatHistory.map((msg, i) => (
                          <div key={i} className={`p-2.5 rounded-xl text-xs ${
                            msg.sender === 'user' ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-900 dark:text-brand-200 border border-brand-200 dark:border-brand-500/20' : 'bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                          }`}>
                            <span className="font-bold text-[10px] text-slate-400 uppercase block mb-0.5">{msg.sender === 'user' ? selectedLead.name : 'PropSales AI Assistant'}</span>
                            <p>{msg.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === 'notes' && (
                    <div className="space-y-3">
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {selectedLead.notes?.map((note) => (
                          <div key={note.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold mb-1">
                              <span>{note.author}</span>
                              <span>{note.date}</span>
                            </div>
                            <p className="text-slate-800 dark:text-slate-200">{note.text}</p>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleAddNote} className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Add internal sales executive note..."
                          value={newNoteText}
                          onChange={(e) => setNewNoteText(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
                        />
                        <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs">
                          Add Note
                        </button>
                      </form>
                    </div>
                  )}
                </div>

              </div>

            </div>
          ) : (
            <div className="lg:col-span-7 p-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-slate-500">
              Select a lead from the left stream to view full conversation intelligence & sales notes.
            </div>
          )}

        </div>
      )}

      {/* Modal: Manual Lead Creation Modal */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateManualLead} className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-brand-500" /> Manually Add New Lead
              </h3>
              <span className="text-xs text-slate-400 font-medium">Log walk-in buyers or phone inquiries</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Buyer Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rajesh Kumar"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="+91 98765 43210"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="rajesh@example.com"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Project</label>
                <select
                  value={manualProjectId}
                  onChange={(e) => setManualProjectId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Preferred Flat Config</label>
                <select
                  value={manualConfig}
                  onChange={(e) => setManualConfig(e.target.value as FlatConfig)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Budget Range</label>
                <input
                  type="text"
                  placeholder="e.g. ₹1.25 Crore"
                  value={manualBudget}
                  onChange={(e) => setManualBudget(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Lead Origin Source</label>
                <select
                  value={manualSource}
                  onChange={(e) => setManualSource(e.target.value as Lead['source'])}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Walk-in / Office">🏢 Walk-in / Office Visitor</option>
                  <option value="Manual Builder Entry">➕ Manual Entry</option>
                  <option value="Channel Partner">🤝 Channel Partner / Broker</option>
                  <option value="Direct Referral">👤 Direct Referral</option>
                  <option value="WhatsApp Bot">🟢 WhatsApp Inbound</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Initial Lead Score</label>
                <select
                  value={manualScore}
                  onChange={(e) => setManualScore(e.target.value as LeadScoreCategory)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  <option value="HOT">🔥 HOT Lead (Ready to Buy)</option>
                  <option value="WARM">🟠 WARM Lead (Exploring)</option>
                  <option value="COLD">COLD Lead (Inquiry Only)</option>
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Initial Notes / Requirement Summary</label>
              <textarea
                rows={2}
                placeholder="Walk-in buyer interested in 3 BHK garden view unit. Requested site visit for Sunday."
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-brand-600 text-white font-extrabold text-xs shadow-md hover:bg-brand-500"
              >
                Save & Add Lead
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
