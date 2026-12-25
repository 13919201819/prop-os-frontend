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
  Filter,
  Edit3,
  SlidersHorizontal,
  UserCheck,
  ArrowLeft,
  AlertTriangle,
  Trash2,
  UploadCloud,
  FileSpreadsheet,
  RefreshCw,
  AlertCircle,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import { Lead, LeadScoreCategory, LeadStatus, FlatConfig } from '../../types';
import { validateEmail, validatePhone, sanitizePhoneInput, blockNonPhoneKeyDown } from '../../lib/validators';
import { ActionFeedbackModal, ActionFeedbackData } from '../ui/ActionFeedbackModal';
import { LiveHitlInboxPanel } from './LiveHitlInboxPanel';

const MAX_BULK_LEADS_BYTES = 5 * 1024 * 1024;

const SAMPLE_LEADS_CSV = [
  'Name,Phone,Email,Preferred Config,Budget,Lead Score,Source,Status,Timeline,Project Name,Notes',
  'Ananya Sharma,9876543210,ananya@example.com,3 BHK,₹1.25 Crore,HOT,Walk-in / Office,New,Immediate,,Looking for east-facing 3 BHK unit with parking',
  'Rohan Verma,9812345678,rohan@example.com,2 BHK,₹85 Lakhs,WARM,Channel Partner,Contacted,1-3 Months,,Requested floor plan brochure and payment schedule',
  'Meera Patel,9988776655,meera@example.com,4 BHK Bungalow,₹2.40 Crore,HOT,Direct Referral,New,Immediate,,Interested in weekend family site tour',
].join('\n');

export const LeadManager: React.FC = () => {
  const {
    leads,
    updateLeadStatus,
    updateLeadDetails,
    deleteLead,
    addSalesNote,
    addNewLead,
    bulkUploadLeads,
    projects,
    activeProject,
    salesExecutives
  } = useApp();

  // Filters State
  const [scoreFilter, setScoreFilter] = useState<'ALL' | LeadScoreCategory>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [timelineFilter, setTimelineFilter] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // View Mode State: 'cards' or 'structured' (persisted across page reloads)
  const [viewMode, setViewModeState] = useState<'cards' | 'structured'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_view_mode_leads');
      if (saved === 'cards' || saved === 'structured') return saved;
    }
    return 'cards';
  });
  const setViewMode = (mode: 'cards' | 'structured') => {
    setViewModeState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_view_mode_leads', mode);
    }
  };
  const [structuredTab, setStructuredTabState] = useState<'table' | 'inspector'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_leads_structured_tab');
      if (saved === 'table' || saved === 'inspector') return saved;
    }
    return 'table';
  });
  const setStructuredTab = (tab: 'table' | 'inspector') => {
    setStructuredTabState(tab);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_leads_structured_tab', tab);
    }
  };

  // Navigation Page View State ('list' | 'add' | 'edit' | 'detail')
  const [pageMode, setPageMode] = useState<'list' | 'add' | 'edit' | 'detail'>('list');

  const [selectedLead, setSelectedLead] = useState<Lead | null>(leads[0] || null);
  const [duplicateMatch, setDuplicateMatch] = useState<Lead | null>(null);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [newNoteText, setNewNoteText] = useState('');
  const [activeTab, setActiveTab] = useState<'transcript' | 'voice' | 'notes'>('transcript');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<ActionFeedbackData | null>(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [lastBulkErrors, setLastBulkErrors] = useState<{ row: number; name: string; reason: string }[]>([]);
  const [manualFormError, setManualFormError] = useState<string | null>(null);
  const [editFormError, setEditFormError] = useState<string | null>(null);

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

  // Edit Lead Form State
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editProjectId, setEditProjectId] = useState('');
  const [editConfig, setEditConfig] = useState<FlatConfig>('3 BHK');
  const [editBudget, setEditBudget] = useState('₹1.20 Crore');
  const [editSource, setEditSource] = useState<Lead['source']>('Walk-in / Office');
  const [editScore, setEditScore] = useState<LeadScoreCategory>('HOT');
  const [editStatus, setEditStatus] = useState<LeadStatus>('New');
  const [editExecId, setEditExecId] = useState('');
  const [editVisitDate, setEditVisitDate] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const handleOpenAddLead = () => {
    setManualFormError(null);
    setManualName('');
    setManualPhone('');
    setManualEmail('');
    setManualProjectId(activeProject?.id || '');
    setManualConfig('3 BHK');
    setManualBudget('₹1.20 Crore');
    setManualSource('Walk-in / Office');
    setManualScore('HOT');
    setManualNotes('');
    setPageMode('add');
  };

  const openEditLeadModal = (lead: Lead) => {
    setEditFormError(null);
    setSelectedLead(lead);
    setEditName(lead.name || '');
    setEditPhone(sanitizePhoneInput(lead.phone || ''));
    setEditEmail(lead.email || '');
    setEditProjectId(lead.projectId || activeProject?.id || '');
    setEditConfig((lead.preferredConfig as FlatConfig) || '3 BHK');
    setEditBudget(lead.budget || '₹1.20 Crore');
    setEditSource(lead.source || 'Walk-in / Office');
    setEditScore(lead.leadScore || 'HOT');
    setEditStatus(lead.status || 'New');
    setEditExecId(lead.assignedSalesExecId || '');
    setEditVisitDate(lead.visitDate ? lead.visitDate.split('T')[0] : '');
    setEditNotes(lead.conversationSummary || '');
    setPageMode('edit');
  };

  const handleEditLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setEditFormError(null);

    const phoneRes = validatePhone(editPhone, { required: true, label: 'Phone number' });
    if (!phoneRes.valid) {
      setEditFormError(phoneRes.error || 'Invalid phone number.');
      return;
    }
    const emailRes = validateEmail(editEmail, { required: false, label: 'Email address' });
    if (!emailRes.valid) {
      setEditFormError(emailRes.error || 'Invalid email address.');
      return;
    }

    const proj = projects.find(p => p.id === editProjectId) || activeProject;
    const exec = salesExecutives.find(ev => ev.id === editExecId);

    const updatePayload: Partial<Lead> = {
      name: editName.trim(),
      phone: phoneRes.normalized,
      email: emailRes.normalized,
      projectId: proj.id,
      projectName: proj.name,
      budget: editBudget,
      preferredConfig: editConfig,
      source: editSource,
      leadScore: editScore,
      status: editStatus,
      assignedSalesExecId: editExecId,
      assignedSalesExecName: exec ? exec.name : undefined,
      visitDate: editVisitDate,
      conversationSummary: editNotes
    };

    await updateLeadDetails(selectedLead.id, updatePayload);
    setSelectedLead({
      ...selectedLead,
      ...updatePayload
    });
    setPageMode('list');
    setActionFeedback({
      actionType: 'updated',
      title: 'Lead Record Updated!',
      subtitle: `Changes for "${editName.trim()}" have been saved.`,
      details: [
        { label: 'Buyer Name', value: editName.trim() },
        { label: 'Phone', value: phoneRes.normalized },
        { label: 'Target Project', value: proj.name },
        { label: 'Status / Score', value: `${editStatus} (${editScore})` },
      ],
    });
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const openBulkImportModal = () => {
    setBulkFile(null);
    setBulkError(null);
    setLastBulkErrors([]);
    setIsBulkModalOpen(true);
  };

  const handleBulkFileChange = (file: File | null) => {
    setBulkError(null);
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['csv', 'xlsx', 'xlsm'].includes(ext)) {
      setBulkError('Unsupported format. Please select an Excel (.xlsx) or CSV (.csv) file.');
      return;
    }
    if (file.size > MAX_BULK_LEADS_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setBulkError(`"${file.name}" (${sizeMb} MB) exceeds the 5 MB upload limit.`);
      return;
    }
    setBulkFile(file);
  };

  const handleDownloadLeadsTemplate = async (format: 'xlsx' | 'csv') => {
    const url = apiService.getBulkLeadsTemplateUrl(format);
    try {
      const resp = await fetch(url);
      if (resp.ok) {
        const blob = await resp.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `leads_import_template.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
        return;
      }
    } catch {
      // fallback to client CSV generation below
    }
    if (format === 'csv') {
      const blob = new Blob([SAMPLE_LEADS_CSV], { type: 'text/csv;charset=utf-8;' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'leads_import_template.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } else {
      setBulkError('Unable to reach backend to generate .xlsx template. Try CSV template or verify server.');
    }
  };

  const handleBulkUploadSubmit = async () => {
    if (!bulkFile) {
      setBulkError('Please choose an Excel (.xlsx) or CSV (.csv) lead file first.');
      return;
    }
    setIsBulkUploading(true);
    setBulkError(null);
    try {
      const result = await bulkUploadLeads(bulkFile);
      setLastBulkErrors(result.errors || []);
      setBulkFile(null);
      setIsBulkModalOpen(false);
      setActionFeedback({
        actionType: 'created',
        title: 'Buyer Leads Imported!',
        subtitle: `Processed ${result.uploaded_count} valid buyer lead(s) into ${activeProject?.name || 'your workspace'}.`,
        details: [
          { label: 'New Leads Added', value: String(result.inserted_count) },
          { label: 'Existing Updated', value: String(result.updated_count) },
          { label: 'Skipped / Invalid Rows', value: String(result.skipped_count) },
          ...(result.errors && result.errors.length > 0
            ? [{ label: 'First Issue', value: `Row ${result.errors[0].row}: ${result.errors[0].reason}` }]
            : []),
        ],
      });
    } catch (err: any) {
      setBulkError(err?.message || 'Bulk lead import failed. Check required Name and 10-digit Phone columns.');
    } finally {
      setIsBulkUploading(false);
    }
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

  const projectLeads = leads.filter(l => {
    if (activeProject?.id && activeProject.id !== 'none') {
      return !l.projectId || l.projectId === activeProject.id;
    }
    return true;
  });

  const filteredLeads = projectLeads.filter(l => {
    const matchesScore = scoreFilter === 'ALL' || l.leadScore === scoreFilter;
    const matchesSource = sourceFilter === 'ALL' || l.source === sourceFilter;
    const matchesTime = matchesDateTimeline(l.createdAt || new Date().toISOString());
    const matchesSearch = l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm) ||
      l.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.projectName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesScore && matchesSource && matchesTime && matchesSearch;
  });

  // Source Stats Breakdown (Scoped to active project)
  const sourceStats = {
    webWidget: projectLeads.filter(l => l.source === 'AI Web Widget').length,
    whatsApp: projectLeads.filter(l => l.source === 'WhatsApp Bot').length,
    voiceAi: projectLeads.filter(l => l.source === 'ElevenLabs Voice AI').length,
    walkIn: projectLeads.filter(l => l.source === 'Walk-in / Office' || l.source === 'Manual Builder Entry').length,
    channelPartner: projectLeads.filter(l => l.source === 'Channel Partner' || l.source === 'Direct Referral').length
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newNoteText.trim()) return;
    const noteContent = newNoteText.trim();
    addSalesNote(selectedLead.id, noteContent, 'Builder Admin');
    setNewNoteText('');
    const updated = leads.find(l => l.id === selectedLead.id);
    if (updated) setSelectedLead({ ...updated });
    setActionFeedback({
      actionType: 'updated',
      title: 'Sales Note Added!',
      subtitle: `Internal follow-up note attached to ${selectedLead.name}.`,
      details: [
        { label: 'Lead', value: selectedLead.name },
        { label: 'Note', value: noteContent },
      ],
    });
  };

  const handleModifyDuplicate = () => {
    if (!duplicateMatch) return;
    const match = duplicateMatch;
    setDuplicateMatch(null);
    openEditLeadModal(match);
  };

  const handleCreateManualLead = async (e: React.FormEvent, force: boolean = false) => {
    e.preventDefault();
    setManualFormError(null);
    if (!manualName.trim()) {
      setManualFormError('Buyer full name is required.');
      return;
    }

    const phoneRes = validatePhone(manualPhone, { required: true, label: 'Phone number' });
    if (!phoneRes.valid) {
      setManualFormError(phoneRes.error || 'Invalid phone number.');
      return;
    }
    const emailRes = validateEmail(manualEmail, { required: false, label: 'Email address' });
    if (!emailRes.valid) {
      setManualFormError(emailRes.error || 'Invalid email address.');
      return;
    }

    if (!force) {
      const trimmedPhone = phoneRes.normalized.replace(/\D/g, '');
      const trimmedEmail = emailRes.normalized;

      const match = leads.find(l => {
        const leadPhoneDigits = l.phone ? l.phone.replace(/\D/g, '') : '';
        const phoneMatches = !!(trimmedPhone && leadPhoneDigits && (leadPhoneDigits.endsWith(trimmedPhone) || trimmedPhone.endsWith(leadPhoneDigits)));
        const emailMatches = !!(trimmedEmail && l.email && l.email.trim().toLowerCase() === trimmedEmail);
        return phoneMatches || emailMatches;
      });

      if (match) {
        setDuplicateMatch(match);
        return;
      }
    }

    const proj = projects.find(p => p.id === manualProjectId) || activeProject;

    const created = await addNewLead({
      name: manualName.trim(),
      phone: phoneRes.normalized,
      email: emailRes.normalized || `${manualName.trim().toLowerCase().replace(/\s+/g, '.')}@example.com`,
      projectId: proj.id,
      projectName: proj.name,
      budget: manualBudget,
      preferredConfig: manualConfig,
      leadScore: manualScore,
      source: manualSource,
      scoreReason: `Manually added by Builder Admin. High intent buyer requirement: ${manualNotes || 'Standard inquiry'}.`,
      conversationSummary: manualNotes || 'Direct walk-in inquiry logged manually by builder sales team.'
    });

    setDuplicateMatch(null);
    setPageMode('list');
    setSelectedLead(created);

    setManualName('');
    setManualPhone('');
    setManualEmail('');
    setManualNotes('');
    setActionFeedback({
      actionType: 'created',
      title: 'Lead Added Successfully!',
      subtitle: `"${created.name}" is now saved in your Qualified Leads pipeline.`,
      details: [
        { label: 'Buyer Name', value: created.name },
        { label: 'Phone', value: created.phone },
        { label: 'Project', value: created.projectName },
        { label: 'Budget / Config', value: `${created.budget} • ${created.preferredConfig}` },
      ],
    });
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
    link.setAttribute('download', `PropOS_Leads_Report_${new Date().toISOString().split('T')[0]}.csv`);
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

  if (pageMode === 'add') {
    return (
      <div className="p-4 md:p-6 max-w-7xl w-full mx-auto space-y-6 animate-in fade-in">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPageMode('list')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-extrabold transition flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-sm shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Leads</span>
            </button>
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-500/20 shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Manually Add New Lead</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Log walk-in buyers or phone inquiries into the builder leads pool.</p>
            </div>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <form onSubmit={handleCreateManualLead} className="space-y-6">
            {manualFormError && (
              <div className="p-3.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{manualFormError}</span>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Buyer Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rajesh Kumar"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Phone Number * (10 Digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  placeholder="9876543210"
                  value={manualPhone}
                  onKeyDown={blockNonPhoneKeyDown}
                  onChange={(e) => {
                    setManualFormError(null);
                    setManualPhone(sanitizePhoneInput(e.target.value));
                  }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Email Address</label>
                <input
                  type="email"
                  placeholder="rajesh@example.com"
                  value={manualEmail}
                  onChange={(e) => {
                    setManualFormError(null);
                    setManualEmail(e.target.value);
                  }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Target Project</label>
                <select
                  value={manualProjectId}
                  onChange={(e) => setManualProjectId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Preferred Flat Config</label>
                <select
                  value={manualConfig}
                  onChange={(e) => setManualConfig(e.target.value as FlatConfig)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Budget Range</label>
                <input
                  type="text"
                  placeholder="e.g. ₹1.25 Crore"
                  value={manualBudget}
                  onChange={(e) => setManualBudget(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Lead Origin Source</label>
                <select
                  value={manualSource}
                  onChange={(e) => setManualSource(e.target.value as Lead['source'])}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="Walk-in / Office">🏢 Walk-in / Office Visitor</option>
                  <option value="Manual Builder Entry">➕ Manual Entry</option>
                  <option value="Channel Partner">🤝 Channel Partner / Broker</option>
                  <option value="Direct Referral">👤 Direct Referral</option>
                  <option value="WhatsApp Bot">🟢 WhatsApp Inbound</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Initial Lead Score</label>
                <select
                  value={manualScore}
                  onChange={(e) => setManualScore(e.target.value as LeadScoreCategory)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="HOT">🔥 HOT Lead (Ready to Buy)</option>
                  <option value="WARM">🟠 WARM Lead (Exploring)</option>
                  <option value="COLD">COLD Lead (Inquiry Only)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Initial Notes / Requirement Summary</label>
              <textarea
                rows={3}
                placeholder="Walk-in buyer interested in 3 BHK garden view unit. Requested site visit for Sunday."
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPageMode('list')}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl text-xs font-extrabold text-white bg-brand-600 hover:bg-brand-500 shadow-lg shadow-brand-500/20 transition cursor-pointer flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>Save & Add Lead</span>
              </button>
            </div>
          </form>
        </div>

        {/* Modal: Duplicate Lead Warning Confirmation */}
        {duplicateMatch && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
            <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
              <div className="flex items-center gap-3.5 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 border border-amber-500/20">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">Existing Lead Detected</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">A lead record with matching contact details already exists.</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-2.5">
                <div className="flex justify-between items-center gap-4">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">Existing Buyer Name</span>
                  <span className="font-extrabold text-slate-900 dark:text-white text-sm truncate max-w-[220px] text-right">{duplicateMatch.name}</span>
                </div>
                <div className="flex justify-between items-center gap-4">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">Phone Number</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300 font-mono text-right">{duplicateMatch.phone}</span>
                </div>
                {duplicateMatch.email && (
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">Email Address</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[220px] text-right" title={duplicateMatch.email}>{duplicateMatch.email}</span>
                  </div>
                )}
                <div className="flex justify-between items-center gap-4">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">Target Project</span>
                  <span className="font-bold text-brand-600 dark:text-brand-400 truncate max-w-[220px] text-right" title={duplicateMatch.projectName}>{duplicateMatch.projectName}</span>
                </div>
                <div className="flex justify-between items-center gap-4">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">Pipeline Status</span>
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    {duplicateMatch.status}
                  </span>
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                Would you like to modify this existing lead record instead of creating a duplicate entry?
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setDuplicateMatch(null)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={(e) => handleCreateManualLead(e, true)}
                  className="w-full px-3 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-500/20 transition cursor-pointer text-center"
                >
                  Create Duplicate
                </button>
                <button
                  type="button"
                  onClick={handleModifyDuplicate}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold shadow-md transition cursor-pointer flex items-center justify-center gap-1.5 text-center"
                >
                  <Edit3 className="w-3.5 h-3.5 shrink-0" /> Modify Existing
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (pageMode === 'edit' && selectedLead) {
    return (
      <div className="p-4 md:p-6 max-w-7xl w-full mx-auto space-y-6 animate-in fade-in">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPageMode('list')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-extrabold transition flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-sm shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Leads</span>
            </button>
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-500/20 shrink-0">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Edit Lead: {selectedLead.name}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Update buyer profile, status, sales executive assignment, and scheduled visit dates.</p>
            </div>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <form onSubmit={handleEditLeadSubmit} className="space-y-6">
            {editFormError && (
              <div className="p-3.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{editFormError}</span>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Buyer Full Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Phone Number * (10 Digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  placeholder="9876543210"
                  value={editPhone}
                  onKeyDown={blockNonPhoneKeyDown}
                  onChange={(e) => {
                    setEditFormError(null);
                    setEditPhone(sanitizePhoneInput(e.target.value));
                  }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Email Address</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => {
                    setEditFormError(null);
                    setEditEmail(e.target.value);
                  }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Target Project</label>
                <select
                  value={editProjectId}
                  onChange={(e) => setEditProjectId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Preferred Flat Config</label>
                <select
                  value={editConfig}
                  onChange={(e) => setEditConfig(e.target.value as FlatConfig)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Budget Range</label>
                <input
                  type="text"
                  value={editBudget}
                  onChange={(e) => setEditBudget(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Lead Origin Source</label>
                <select
                  value={editSource}
                  onChange={(e) => setEditSource(e.target.value as Lead['source'])}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="AI Web Widget">🤖 AI Web Widget</option>
                  <option value="WhatsApp Bot">🟢 WhatsApp Bot</option>
                  <option value="ElevenLabs Voice AI">📞 ElevenLabs Voice AI</option>
                  <option value="Walk-in / Office">🏢 Walk-in / Office</option>
                  <option value="Manual Builder Entry">➕ Manual Builder Entry</option>
                  <option value="Channel Partner">🤝 Channel Partner / Broker</option>
                  <option value="Direct Referral">👤 Direct Referral</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Lead Score</label>
                <select
                  value={editScore}
                  onChange={(e) => setEditScore(e.target.value as LeadScoreCategory)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="HOT">🔥 HOT Lead</option>
                  <option value="WARM">🟠 WARM Lead</option>
                  <option value="COLD">COLD Lead</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Pipeline Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as LeadStatus)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Site Visit Booked">Site Visit Booked</option>
                  <option value="Quote Sent">Quote Sent</option>
                  <option value="Negotiation">Negotiation</option>
                  <option value="Closed Won">Closed Won</option>
                  <option value="Lost">Lost</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Assigned Sales Executive</label>
                <select
                  value={editExecId}
                  onChange={(e) => setEditExecId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="">-- Select Sales Executive --</option>
                  {salesExecutives.map(exec => (
                    <option key={exec.id} value={exec.id}>{exec.name} ({exec.role})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Scheduled Site Visit Date</label>
                <input
                  type="date"
                  value={editVisitDate}
                  onChange={(e) => setEditVisitDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Conversation Intelligence / Lead Notes</label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLeadToDelete(selectedLead)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Lead</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPageMode('list')}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-extrabold text-white bg-brand-600 hover:bg-brand-500 shadow-lg shadow-brand-500/20 transition cursor-pointer flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Lead Changes</span>
                </button>
              </div>
            </div>
          </form>
        </div>
        {renderFeedbackAndDeleteModals()}
      </div>
    );
  }

  function renderFeedbackAndDeleteModals() {
    return (
      <>
        {leadToDelete && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
            <div className="w-full max-w-md bg-white dark:bg-[#0A0A0A] rounded-2xl p-6 border border-slate-200 dark:border-[#1F1F22] shadow-2xl space-y-4">
              <div className="flex items-center gap-3.5 border-b border-slate-200 dark:border-[#1F1F22] pb-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 border border-rose-500/20">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Lead Record</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">This action cannot be undone.</p>
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-700 dark:text-neutral-300 leading-relaxed">
                Are you sure you want to permanently delete the lead record for <strong className="text-slate-900 dark:text-white font-bold">{leadToDelete.name}</strong> ({leadToDelete.phone})?
              </p>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-[#1F1F22]">
                <button
                  type="button"
                  onClick={() => setLeadToDelete(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const deleted = leadToDelete;
                    deleteLead(deleted.id);
                    if (selectedLead?.id === deleted.id) {
                      const remaining = leads.filter(l => l.id !== deleted.id);
                      setSelectedLead(remaining[0] || null);
                    }
                    setLeadToDelete(null);
                    if (pageMode !== 'list') setPageMode('list');
                    setActionFeedback({
                      actionType: 'deleted',
                      title: 'Lead Deleted!',
                      subtitle: `Lead record for "${deleted.name}" has been permanently removed.`,
                      details: [
                        { label: 'Buyer Name', value: deleted.name },
                        { label: 'Phone', value: deleted.phone },
                      ],
                    });
                  }}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Confirm Delete</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <ActionFeedbackModal
          feedback={actionFeedback}
          onClose={() => setActionFeedback(null)}
        />

        {/* Bulk Import Leads Modal (Excel / CSV) */}
        {isBulkModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-2xl overflow-hidden text-slate-900 dark:text-white">
              <div className="p-5 border-b border-slate-200 dark:border-[#1F1F22] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold">Bulk Import Leads (Excel / CSV)</h3>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Upload buyer enquiries with 10-digit phone &amp; email validation
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-3 text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-800 dark:text-white">Download Ready-to-Fill Format Template</p>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Columns: <span className="font-semibold text-sky-600 dark:text-[#00E5FF]">Name*</span>,{' '}
                      <span className="font-semibold text-sky-600 dark:text-[#00E5FF]">Phone (10 Digits)*</span>, Email, Preferred Config, Budget, Lead Score (HOT/WARM/COLD), Source, Status, Timeline, Project Name, Notes
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadLeadsTemplate('xlsx')}
                      className="px-3.5 py-2 rounded-lg bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Excel (.xlsx) Template
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadLeadsTemplate('csv')}
                      className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-700 dark:text-white hover:border-sky-500 dark:hover:border-[#00E5FF] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" />
                      Download CSV (.csv) Template
                    </button>
                  </div>
                </div>

                {bulkError && (
                  <div className="p-3.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{bulkError}</span>
                  </div>
                )}

                <label className="relative flex flex-col items-center justify-center p-7 rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#1F1F22] bg-slate-50 dark:bg-[#050505] hover:border-sky-500 dark:hover:border-[#00E5FF] transition text-center cursor-pointer space-y-2">
                  <UploadCloud className="w-8 h-8 text-sky-600 dark:text-[#00E5FF]" />
                  <p className="text-xs font-bold">
                    {bulkFile ? bulkFile.name : 'Click to Choose Excel (.xlsx) or CSV (.csv) Leads Sheet'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {bulkFile
                      ? `${(bulkFile.size / 1024).toFixed(1)} KB • Ready to import`
                      : 'Supports .xlsx, .xlsm, .csv (Max 5 MB) • Updates existing matching leads cleanly'}
                  </p>
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xlsm"
                    onChange={e => {
                      handleBulkFileChange(e.target.files?.[0] || null);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>

                {lastBulkErrors.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-[#1A1405] border border-amber-200 dark:border-amber-500/30 max-h-24 overflow-y-auto space-y-1 text-[11px] text-amber-800 dark:text-amber-300">
                    {lastBulkErrors.map((errItem, idx) => (
                      <div key={idx}>
                        Row {errItem.row} ({errItem.name || 'N/A'}): {errItem.reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-200 dark:border-[#1F1F22] flex items-center justify-end gap-2.5 bg-slate-50 dark:bg-black">
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-600 dark:text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!bulkFile || isBulkUploading}
                  onClick={handleBulkUploadSubmit}
                  className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isBulkUploading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Importing Leads...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>Upload &amp; Import Leads</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  if (pageMode === 'detail' && selectedLead) {
    const detailExecName =
      selectedLead.assignedSalesExecName ||
      (selectedLead.assignedSalesExecId
        ? salesExecutives.find(ev => ev.id === selectedLead.assignedSalesExecId)?.name
        : 'Unassigned') ||
      'Unassigned';

    return (
      <div className="p-4 md:p-6 w-full space-y-6 animate-in fade-in">
        {/* Clean Top Navigation Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-[16px] p-5 sm:p-6 shadow-sm">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setPageMode('list')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-black dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-neutral-200 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Leads</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">{selectedLead.name}</h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${
                    selectedLead.leadScore === 'HOT'
                      ? 'bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] border-rose-200 dark:border-[#FF453A]/30'
                      : selectedLead.leadScore === 'WARM'
                        ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                        : 'bg-sky-50 dark:bg-[#082F49] text-sky-600 dark:text-[#00E5FF] border-sky-200 dark:border-[#00E5FF]/30'
                  }`}
                >
                  {selectedLead.leadScore} LEAD
                </span>
                {getSourceBadge(selectedLead.source)}
              </div>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                Lead Profile &amp; Conversation Intelligence • Project: <strong className="text-slate-800 dark:text-white">{selectedLead.projectName || 'General Inquiry'}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={selectedLead.status}
              onChange={(e) => {
                const nextStatus = e.target.value as LeadStatus;
                updateLeadStatus(selectedLead.id, nextStatus);
                setSelectedLead({ ...selectedLead, status: nextStatus });
                setActionFeedback({
                  actionType: 'updated',
                  title: 'Lead Pipeline Status Updated!',
                  subtitle: `Status for "${selectedLead.name}" updated to ${nextStatus}.`,
                  details: [
                    { label: 'Buyer', value: selectedLead.name },
                    { label: 'Project', value: selectedLead.projectName },
                    { label: 'New Status', value: nextStatus },
                  ],
                });
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-slate-900 dark:text-white font-bold text-xs focus:outline-none cursor-pointer"
            >
              <option value="New">Status: New</option>
              <option value="Contacted">Status: Contacted</option>
              <option value="Site Visit Booked">Status: Site Visit Booked</option>
              <option value="Quote Sent">Status: Quote Sent</option>
              <option value="Negotiation">Status: Negotiation</option>
              <option value="Closed Won">Status: Closed Won</option>
              <option value="Lost">Status: Lost</option>
            </select>

            <button
              type="button"
              onClick={() => openEditLeadModal(selectedLead)}
              className="px-4 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black font-bold text-xs flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Lead
            </button>

            <button
              type="button"
              onClick={() => setLeadToDelete(selectedLead)}
              className="p-2 rounded-xl bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] hover:bg-rose-100 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-[#FF453A]/30 transition cursor-pointer"
              title="Delete Lead"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-Column Lead Metadata Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Buyer Contact</span>
            <p className="font-mono font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {selectedLead.phone}
            </p>
            <p className="text-slate-500 dark:text-neutral-400 truncate flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-sky-500 shrink-0" /> {selectedLead.email || '—'}
            </p>
          </div>

          <div className="p-4 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Budget &amp; Configuration</span>
            <p className="font-bold text-sm text-slate-900 dark:text-white watt-mono">{selectedLead.budget || '—'}</p>
            <p className="font-semibold text-sky-600 dark:text-[#00E5FF]">{selectedLead.preferredConfig || '—'}</p>
          </div>

          <div className="p-4 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Purchase Timeline</span>
            <p className="font-bold text-sm text-emerald-600 dark:text-[#32D74B]">{selectedLead.timeline || 'Immediate'}</p>
            <p className="text-slate-500 dark:text-neutral-400">Source: {selectedLead.source}</p>
          </div>

          <div className="p-4 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Assigned Exec &amp; Visit</span>
            <p className="font-bold text-sm text-slate-900 dark:text-white">{detailExecName}</p>
            <p className="font-mono text-slate-500 dark:text-neutral-400">
              {selectedLead.visitDate ? selectedLead.visitDate.split('T')[0] : 'No visit scheduled'}
            </p>
          </div>
        </div>

        {/* AI Intelligence Summary + Interaction Tabs */}
        <div className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-[16px] p-5 sm:p-6 shadow-sm space-y-5">
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-[#171204] border border-amber-200 dark:border-amber-500/30 text-xs flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-700 dark:text-amber-300">Lead Intelligence Summary:</span>
              <p className="text-slate-700 dark:text-neutral-200 mt-0.5 leading-relaxed">
                {selectedLead.scoreReason || selectedLead.conversationSummary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-[#1F1F22] pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('transcript')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'transcript'
                  ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black shadow-sm'
                  : 'text-slate-500 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-[#141414]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Chat History ({selectedLead.chatHistory?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('voice')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'voice'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-[#141414]'
              }`}
            >
              <Mic className="w-3.5 h-3.5" /> Voice Call Transcripts
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'notes'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-[#141414]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Internal Notes ({selectedLead.notes?.length || 0})
            </button>
          </div>

          {activeTab === 'transcript' && (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {!selectedLead.chatHistory || selectedLead.chatHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-neutral-400 italic p-4 text-center bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl">
                  "{selectedLead.conversationSummary || 'No AI chat transcript recorded yet.'}"
                </p>
              ) : (
                selectedLead.chatHistory.map((msg, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-xl text-xs ${
                      msg.sender === 'user'
                        ? 'bg-sky-50 dark:bg-[#082F49] text-sky-900 dark:text-sky-100 border border-sky-200 dark:border-[#00E5FF]/30'
                        : 'bg-slate-50 dark:bg-black text-slate-800 dark:text-neutral-200 border border-slate-200 dark:border-[#1F1F22]'
                    }`}
                  >
                    <span className="font-bold text-[10px] text-slate-400 uppercase block mb-0.5">
                      {msg.sender === 'user' ? selectedLead.name : 'PropOS AI Assistant'}
                    </span>
                    <p>{msg.message}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'voice' && (
            <div className="p-5 text-center text-xs text-slate-500 dark:text-neutral-400 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl">
              No voice call transcripts recorded for this buyer yet.
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-3">
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {(!selectedLead.notes || selectedLead.notes.length === 0) ? (
                  <p className="text-xs text-slate-500 dark:text-neutral-400 italic p-4 text-center bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl">
                    No internal follow-up notes added yet.
                  </p>
                ) : (
                  selectedLead.notes.map((note) => (
                    <div key={note.id} className="p-3 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold mb-1">
                        <span>{note.author}</span>
                        <span>{note.date}</span>
                      </div>
                      <p className="text-slate-800 dark:text-neutral-200">{note.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add internal sales executive note..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white focus:outline-none"
                />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black font-bold text-xs whitespace-nowrap cursor-pointer">
                  Add Note
                </button>
              </form>
            </div>
          )}
        </div>

        {renderFeedbackAndDeleteModals()}
      </div>
    );
  }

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
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-5 h-5 text-rose-500 shrink-0" />
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Lead Management & Structured Timeline Intelligence
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Qualified Leads & Channel Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Filter all leads across entire timeline (Today, This Week, All Time), view structured tables, or export CSV reports.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={openBulkImportModal}
            className="flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black hover:border-sky-500 dark:hover:border-[#00E5FF] text-slate-700 dark:text-[#00E5FF] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <UploadCloud className="w-4 h-4 text-sky-500 dark:text-[#00E5FF] shrink-0" /> Import Excel / CSV
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-emerald-500 shrink-0" /> Export CSV
          </button>

          <button
            type="button"
            onClick={handleOpenAddLead}
            className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-md transition cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" /> + Add Manual Lead
          </button>
        </div>
      </div>

      {/* Live Human-in-the-Loop Conversation Handoff Inbox */}
      <LiveHitlInboxPanel />

      {/* Lead Capture Source Breakdown Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-500 shrink-0" /> AI Web Widget
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.webWidget} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <MessageSquare className="w-3 h-3 text-emerald-500 shrink-0" /> WhatsApp Bot
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.whatsApp} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Mic className="w-3 h-3 text-purple-500 shrink-0" /> AI Voice Phone
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.voiceAi} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Building className="w-3 h-3 text-indigo-500 shrink-0" /> Walk-in / Manual
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.walkIn} Leads</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs space-y-1 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <Users className="w-3 h-3 text-teal-500 shrink-0" /> Brokers / Partners
          </span>
          <p className="text-lg font-black text-slate-900 dark:text-white">{sourceStats.channelPartner} Leads</p>
        </div>
      </div>

      {/* Comprehensive Filter Toolbar & View Switcher */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">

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
          <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl text-xs flex-1 sm:flex-none">
            <Calendar className="w-3.5 h-3.5 text-brand-500 shrink-0" />
            <select
              value={timelineFilter}
              onChange={(e) => setTimelineFilter(e.target.value as any)}
              className="bg-transparent font-bold text-slate-700 dark:text-slate-300 focus:outline-none w-full"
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
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none flex-1 sm:flex-none"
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
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
            {(['ALL', 'HOT', 'WARM', 'COLD'] as const).map(sc => (
              <button
                key={sc}
                onClick={() => setScoreFilter(sc)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${scoreFilter === sc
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

          {/* View Mode Switcher: Cards | Structured */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('structured')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'structured'
                  ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Structured Menu View"
            >
              <TableIcon className="w-3.5 h-3.5" /> Structured
            </button>
          </div>

        </div>
      </div>

      {/* VIEW MODE 1: PROJECT-CATALOG STYLE CARDS GRID */}
      {viewMode === 'cards' && (
        <div className="space-y-4">
          {filteredLeads.length === 0 ? (
            <div className="p-10 text-center bg-white dark:bg-[#0A0A0A] rounded-[16px] border border-slate-200 dark:border-[#1F1F22] text-xs text-slate-500 dark:text-neutral-400">
              No qualified leads match your current filters. Try clearing filters or add a manual lead.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredLeads.map(lead => {
                const isSelected = selectedLead?.id === lead.id;
                const execName =
                  lead.assignedSalesExecName ||
                  (lead.assignedSalesExecId
                    ? salesExecutives.find(ev => ev.id === lead.assignedSalesExecId)?.name
                    : 'Unassigned') ||
                  'Unassigned';
                return (
                  <div
                    key={lead.id}
                    className={`relative rounded-[16px] bg-white dark:bg-[#0A0A0A] border p-5 flex flex-col justify-between space-y-5 shadow-sm transition hover:border-sky-400 dark:hover:border-[#00E5FF]/60 ${
                      isSelected
                        ? 'border-sky-500 dark:border-[#00E5FF] ring-1 ring-sky-500/20 dark:ring-[#00E5FF]/20'
                        : 'border-slate-200 dark:border-[#1F1F22]'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-0 right-0 px-3 py-1 rounded-bl-xl rounded-tr-[15px] bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-[10px] font-extrabold uppercase tracking-wider">
                        SELECTED LEAD
                      </span>
                    )}

                    <div className="space-y-4">
                      <div className="pr-24">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{lead.name}</h3>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              lead.leadScore === 'HOT'
                                ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20'
                                : lead.leadScore === 'WARM'
                                  ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20'
                                  : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20'
                            }`}
                          >
                            {lead.leadScore}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                          {lead.preferredConfig || 'Unit'} • {lead.projectName || 'General Inquiry'}
                        </p>
                      </div>

                      <div className="space-y-2.5 text-xs border-t border-slate-100 dark:border-[#1F1F22] pt-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Phone:</span>
                          <span className="font-mono font-bold text-slate-800 dark:text-white truncate">{lead.phone}</span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Email:</span>
                          <span className="font-medium text-slate-700 dark:text-neutral-300 truncate">{lead.email || '—'}</span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Budget:</span>
                          <span className="font-bold text-slate-900 dark:text-white watt-mono">{lead.budget || '—'}</span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Status:</span>
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30">
                            {lead.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Source / Exec:</span>
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-sky-50 dark:bg-[#082F49] text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30 truncate max-w-[190px]">
                            {lead.source} • {execName}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1F1F22]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLead(lead);
                          setPageMode('detail');
                        }}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditLeadModal(lead)}
                        title="Edit Lead"
                        className="p-2.5 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] hover:border-sky-500 dark:hover:border-[#00E5FF] text-slate-700 dark:text-neutral-200 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setLeadToDelete(lead)}
                        title="Delete Lead"
                        className="p-2.5 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-[#FF453A] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE 2: STRUCTURED VIEW (TABLE & SPLIT INSPECTOR AS BEFORE) */}
      {viewMode === 'structured' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
              <button
                type="button"
                onClick={() => setStructuredTab('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  structuredTab === 'table'
                    ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm'
                    : 'text-slate-500 dark:text-neutral-400'
                }`}
              >
                Structured Table
              </button>
              <button
                type="button"
                onClick={() => setStructuredTab('inspector')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  structuredTab === 'inspector'
                    ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm'
                    : 'text-slate-500 dark:text-neutral-400'
                }`}
              >
                Split Lead Inspector
              </button>
            </div>
          </div>

          {structuredTab === 'table' && (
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
                <th className="p-3">Assigned Sales Exec</th>
                <th className="p-3">Scheduled Visit</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-slate-500 italic">
                    No lead records match the selected timeline or source filters.
                  </td>
                </tr>
              ) : (
                filteredLeads.map(l => {
                  const execName = l.assignedSalesExecName || (l.assignedSalesExecId ? salesExecutives.find(ev => ev.id === l.assignedSalesExecId)?.name : 'Unassigned');
                  return (
                    <tr
                      key={l.id}
                      onClick={() => {
                        setSelectedLead(l);
                        setStructuredTab('inspector');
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
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${l.leadScore === 'HOT' ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20' :
                            l.leadScore === 'WARM' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                              'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          }`}>
                          {l.leadScore}
                        </span>
                      </td>

                      <td className="p-3 font-extrabold text-emerald-600 dark:text-emerald-400">
                        {l.status}
                      </td>

                      <td className="p-3 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        <span className="flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-brand-500" /> {execName}
                        </span>
                      </td>

                      <td className="p-3 text-[10px] font-mono text-slate-400">
                        {l.visitDate ? (
                          <span className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                            <Calendar className="w-3.5 h-3.5 text-indigo-500" /> {l.visitDate.split('T')[0]}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Not scheduled</span>
                        )}
                      </td>

                      <td className="p-3 text-right space-x-1">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditLeadModal(l);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1"
                            title="Edit Lead Details"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-brand-500" /> Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLead(l);
                              setStructuredTab('inspector');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold hover:bg-brand-100 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Inspect
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setLeadToDelete(l);
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/20 transition"
                            title="Delete Lead"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
          )}

          {/* STRUCTURED SPLIT INSPECTOR VIEW */}
          {structuredTab === 'inspector' && (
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
                    className={`p-4 rounded-2xl border transition cursor-pointer space-y-2.5 ${isSelected
                        ? 'bg-brand-50/80 dark:bg-slate-850 border-brand-500 dark:border-brand-500 shadow-md ring-1 ring-brand-500/20'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white">{lead.name}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${lead.leadScore === 'HOT' ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20' :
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
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-brand-600 dark:text-brand-400">{lead.status}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setLeadToDelete(lead);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                          title="Delete Lead"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{selectedLead.name}</h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 whitespace-nowrap">
                        🔥 {selectedLead.leadScore} LEAD
                      </span>
                      {getSourceBadge(selectedLead.source)}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      <span className="flex items-center gap-1 font-mono whitespace-nowrap"><Phone className="w-3.5 h-3.5" /> {selectedLead.phone}</span>
                      <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {selectedLead.email}</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">Project: {selectedLead.projectName}</span>
                    </div>
                  </div>

                  {/* Pipeline Status & Edit Lead */}
                  <div className="flex items-end gap-2 shrink-0">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Pipeline Status</label>
                      <select
                        value={selectedLead.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as LeadStatus;
                          updateLeadStatus(selectedLead.id, nextStatus);
                          setSelectedLead({ ...selectedLead, status: nextStatus });
                          setActionFeedback({
                            actionType: 'updated',
                            title: 'Lead Pipeline Status Updated!',
                            subtitle: `Status for "${selectedLead.name}" updated to ${nextStatus}.`,
                            details: [
                              { label: 'Buyer', value: selectedLead.name },
                              { label: 'Project', value: selectedLead.projectName },
                              { label: 'New Status', value: nextStatus },
                            ],
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold text-xs focus:outline-none"
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Site Visit Booked">Site Visit Booked</option>
                        <option value="Quote Sent">Quote Sent</option>
                        <option value="Negotiation">Negotiation</option>
                        <option value="Closed Won">Closed Won</option>
                        <option value="Lost">Lost</option>
                      </select>
                    </div>

                    <button
                      onClick={() => openEditLeadModal(selectedLead)}
                      className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Lead
                    </button>
                    <button
                      onClick={() => setLeadToDelete(selectedLead)}
                      className="p-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/20 transition cursor-pointer"
                      title="Delete Lead"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${activeTab === 'transcript' ? 'bg-brand-500 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Chat History ({selectedLead.chatHistory?.length || 0})
                      </button>
                      <button
                        onClick={() => setActiveTab('voice')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${activeTab === 'voice' ? 'bg-purple-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        <Mic className="w-3.5 h-3.5" /> Voice Call Transcripts
                      </button>
                      <button
                        onClick={() => setActiveTab('notes')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${activeTab === 'notes' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                          <div key={i} className={`p-2.5 rounded-xl text-xs ${msg.sender === 'user' ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-900 dark:text-brand-200 border border-brand-200 dark:border-brand-500/20' : 'bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                            }`}>
                            <span className="font-bold text-[10px] text-slate-400 uppercase block mb-0.5">{msg.sender === 'user' ? selectedLead.name : 'PropOS AI Assistant'}</span>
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
        </div>
      )}

      {/* Modal: Lead Deletion Confirmation & Action Feedback */}
      {renderFeedbackAndDeleteModals()}
    </div>
  );
};
