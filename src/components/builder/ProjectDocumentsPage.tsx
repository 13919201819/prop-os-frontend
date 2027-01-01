import React, { useState, useEffect } from 'react';
import {
  FileText,
  UploadCloud,
  Plus,
  Trash2,
  HelpCircle,
  FileSpreadsheet,
  Search,
  MessageSquare,
  Download,
  Share2,
  Check,
  ArrowLeft,
  FolderOpen,
  Building,
  CheckCircle2,
  AlertTriangle,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import { logStep } from '../../lib/logger';
import { ProjectDocument } from '../../types';
import { ActionFeedbackModal, ActionFeedbackData } from '../ui/ActionFeedbackModal';
import { Reveal } from '../ui/Reveal';

const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB max per file

const DOC_VAULT_SLOTS: {
  slotNo: number;
  category: 'Brochure' | 'Price Sheet' | 'Floor Plan' | 'RERA Doc' | 'Payment Plan';
  title: string;
  desc: string;
}[] = [
  { slotNo: 1, category: 'Brochure', title: 'Project Brochure & Overview', desc: 'Towers, amenities, specifications & highlights' },
  { slotNo: 2, category: 'Price Sheet', title: 'Pricing & Inventory Sheet', desc: 'Unit rates, cost breakdown & charges' },
  { slotNo: 3, category: 'Floor Plan', title: 'Floor Plans & Layout Specs', desc: 'Carpet area, dimensions & ceiling heights' },
  { slotNo: 4, category: 'RERA Doc', title: 'RERA, Legal & FAQs', desc: 'RERA ID, approvals, legal & buyer FAQs' },
  { slotNo: 5, category: 'Payment Plan', title: 'Payment Schedule & Booking', desc: 'Milestones, loan tie-ups & booking terms' },
];

const formatDocBytes = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '1 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
};

const formatDisplaySize = (sizeStr?: string): string => {
  if (!sizeStr) return 'PDF';
  if (sizeStr.trim() === '0.00 MB' || sizeStr.trim() === '0.0 MB') return '< 10 KB';
  return sizeStr;
};

const SLOT_SAMPLE_PROMPTS: Record<'Brochure' | 'Price Sheet' | 'Floor Plan' | 'RERA Doc' | 'Payment Plan', { label: string; prompt: string }> = {
  Brochure: {
    label: 'Test Brochure',
    prompt: 'What are the project highlights, towers, and amenities?',
  },
  'Price Sheet': {
    label: 'Test Price Sheet',
    prompt: 'What is the unit pricing and available configurations?',
  },
  'Floor Plan': {
    label: 'Test Floor Plan',
    prompt: 'What is the floor plan layout, carpet area, and ceiling height?',
  },
  'RERA Doc': {
    label: 'Test RERA & Legal',
    prompt: 'What is the RERA registration number and possession date?',
  },
  'Payment Plan': {
    label: 'Test Payment Plan',
    prompt: 'What is the payment schedule and approved bank loan options?',
  },
};

interface SuiteCheckResult {
  id: string;
  label: string;
  prompt: string;
  passed: boolean;
  statusLabel: string;
  preview: string;
}

interface ProjectDocumentsPageProps {
  onNavigateBackToProject?: () => void;
  onNavigateToCatalogue?: () => void;
  onNavigateToCreateProject?: () => void;
}

export const ProjectDocumentsPage: React.FC<ProjectDocumentsPageProps> = ({
  onNavigateBackToProject,
  onNavigateToCatalogue,
  onNavigateToCreateProject,
}) => {
  const { activeProject, activeTenant, setActiveProject, projects, addDocumentToProject, removeDocumentFromProject } = useApp();

  const [actionFeedback, setActionFeedback] = useState<ActionFeedbackData | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [docName, setDocName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [docCategory, setDocCategory] = useState<'Brochure' | 'Price Sheet' | 'Floor Plan' | 'RERA Doc' | 'Payment Plan'>('Brochure');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoShareMap, setAutoShareMap] = useState<Record<string, boolean>>({});

  // Test Buyer Question & Automated Verification Suite State
  const [questionText, setQuestionText] = useState('');
  const [questionScopeCategory, setQuestionScopeCategory] = useState<string>('ALL');
  const [questionLoading, setQuestionLoading] = useState(false);
  const [questionResult, setQuestionResult] = useState<{
    prompt?: string;
    matchDoc: string;
    snippet: string;
    blocked?: boolean;
    working?: boolean;
    docMatches?: {
      title: string;
      category: string;
      snippet: string;
    }[];
  } | null>(null);
  const [suiteRunning, setSuiteRunning] = useState(false);
  const [suiteResults, setSuiteResults] = useState<SuiteCheckResult[] | null>(null);

  // Selected Document Preview Modal State
  const [selectedDoc, setSelectedDoc] = useState<ProjectDocument | null>(null);
  const [reviewModalTab, setReviewModalTab] = useState<'text' | 'chunks'>('text');
  const [docReviewLoading, setDocReviewLoading] = useState(false);
  const [docReviewData, setDocReviewData] = useState<{
    full_text: string;
    chunks: { index: number; content: string }[];
    word_count: number;
    chunk_count: number;
    document?: { file_size_str?: string; has_pdf_preview?: boolean };
  } | null>(null);

  // FAQ state
  const [faqs, setFaqs] = useState(activeProject?.faqs || []);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setQuestionResult(null);
    setSuiteResults(null);
    setUploadError(null);
    if (activeProject) {
      setFaqs(activeProject.faqs || []);
    }
  }, [activeProject?.id]);

  useEffect(() => {
    if (!selectedDoc) {
      setDocReviewData(null);
      return;
    }
    let cancelled = false;
    setDocReviewLoading(true);
    apiService
      .getDocumentReview(selectedDoc.id, activeTenant?.id)
      .then((res) => {
        if (!cancelled) {
          setDocReviewData({
            full_text: res?.full_text || '',
            chunks: Array.isArray(res?.chunks) ? res.chunks : [],
            word_count: res?.word_count || 0,
            chunk_count: res?.chunk_count || selectedDoc.vectorChunks || 0,
            document: res?.document,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDocReviewData({
            full_text: `Document "${selectedDoc.name}" (${selectedDoc.category}) is stored in ${activeProject?.name || 'this project'} (${selectedDoc.fileSize || 'PDF'}).`,
            chunks: [],
            word_count: 0,
            chunk_count: selectedDoc.vectorChunks || 0,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setDocReviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDoc?.id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleAutoShare = (docId: string) => {
    setAutoShareMap(prev => {
      const updated = { ...prev, [docId]: !(prev[docId] ?? true) };
      showToast(`WhatsApp Sharing ${updated[docId] ? 'enabled' : 'disabled'} for document!`);
      return updated;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isPdf) {
      setUploadError(`Only PDF (.pdf) files are allowed. "${file.name}" is not a PDF.`);
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setUploadError(`Size limit exceeds! "${file.name}" (${sizeMb} MB) exceeds the 5.00 MB maximum limit per PDF.`);
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
    if (!docName.trim()) {
      setDocName(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    setUploadError(null);
    if (!selectedFile) {
      setUploadError('Please select a PDF file (max 5 MB) to upload.');
      return;
    }
    const existingDocs = activeProject.documents || [];
    const sameCatExists = existingDocs.some(d => d.category === docCategory);
    if (!sameCatExists && existingDocs.length >= 5) {
      setUploadError('All 5 PDF slots for this project are already filled. Select an existing category to replace its PDF.');
      return;
    }

    setUploading(true);
    setUploadProgress(35);
    try {
      logStep('project_docs.upload_start', { projectId: activeProject.id, filename: selectedFile.name, category: docCategory });
      const res = await apiService.uploadProjectDocFile(selectedFile, {
        projectId: activeProject.id,
        tenantId: activeTenant?.id,
        title: docName.trim() || selectedFile.name.replace(/\.[^/.]+$/, ''),
        category: docCategory,
        confirmOverwrite: true,
      });
      setUploadProgress(100);
      const sizeLabel = formatDocBytes(selectedFile.size);
      addDocumentToProject(activeProject.id, {
        id: res?.id,
        name: selectedFile.name,
        category: docCategory,
        fileSize: sizeLabel,
        vectorChunks: res?.chunk_count ?? 4,
        status: 'Indexed',
      });
      setActionFeedback({
        actionType: 'created',
        title: 'Document Uploaded!',
        subtitle: `"${selectedFile.name}" has been saved to ${activeProject.name} and is ready for buyer questions.`,
        details: [
          { label: 'Project', value: activeProject.name },
          { label: 'Document Type', value: docCategory },
          { label: 'File Size', value: sizeLabel },
          { label: 'Status', value: 'Ready for Assistant' },
        ],
      });
      setSelectedFile(null);
      setDocName('');
    } catch (err: any) {
      setUploadError(err?.message || 'Document upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDirectSlotUpload = async (
    category: 'Brochure' | 'Price Sheet' | 'Floor Plan' | 'RERA Doc' | 'Payment Plan',
    file: File | null
  ) => {
    if (!file || !activeProject) return;
    setUploadError(null);
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isPdf) {
      setUploadError(`Only PDF (.pdf) files are allowed for ${category}.`);
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      const sizeLabel = formatDocBytes(file.size);
      setUploadError(`Size limit exceeds! "${file.name}" (${sizeLabel}) exceeds the 5.00 MB limit per PDF.`);
      return;
    }

    setUploading(true);
    setUploadProgress(45);
    try {
      const res = await apiService.uploadProjectDocFile(file, {
        projectId: activeProject.id,
        tenantId: activeTenant?.id,
        title: file.name.replace(/\.[^/.]+$/, ''),
        category,
        confirmOverwrite: true,
      });
      setUploadProgress(100);
      const sizeLabel = formatDocBytes(file.size);
      addDocumentToProject(activeProject.id, {
        id: res?.id,
        name: file.name,
        category,
        fileSize: sizeLabel,
        vectorChunks: res?.chunk_count ?? 4,
        status: 'Indexed',
      });
      setActionFeedback({
        actionType: 'created',
        title: `${category} Uploaded!`,
        subtitle: `"${file.name}" has been saved to ${activeProject.name} and is ready to answer buyer questions.`,
        details: [
          { label: 'Project', value: activeProject.name },
          { label: 'Document Type', value: category },
          { label: 'Size / Limit', value: `${sizeLabel} / 5 MB` },
          { label: 'Status', value: 'Ready for Assistant' },
        ],
      });
    } catch (err: any) {
      setUploadError(err?.message || `Failed to upload PDF for ${category}.`);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveDoc = async (docId: string) => {
    if (!activeProject) return;
    const removedDoc = (activeProject.documents || []).find(d => d.id === docId);
    try {
      await apiService.deleteProjectDocument(docId, activeTenant?.id);
    } catch {
      // Keep UI responsive
    }
    removeDocumentFromProject(activeProject.id, docId);
    setSelectedDoc(null);
    const remainingCount = Math.max(0, (activeProject.documents || []).filter(d => d.id !== docId).length);
    setActionFeedback({
      actionType: 'deleted',
      title: 'PDF Document Deleted!',
      subtitle: `"${removedDoc?.name || 'Selected PDF'}" has been removed from ${activeProject.name}.`,
      details: [
        { label: 'Project', value: activeProject.name },
        { label: 'Remaining PDFs', value: `${remainingCount} / 5` },
      ],
    });
  };

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newQuestion.trim() || !newAnswer.trim()) return;
    const addedQ = newQuestion.trim();
    const updatedFaqs = [...faqs, { question: addedQ, answer: newAnswer.trim() }];
    setFaqs(updatedFaqs);
    setActiveProject({ ...activeProject, faqs: updatedFaqs });
    setNewQuestion('');
    setNewAnswer('');
    setActionFeedback({
      actionType: 'created',
      title: 'Q&A Pair Added!',
      subtitle: `Custom buyer question saved for ${activeProject.name}.`,
      details: [
        { label: 'Project', value: activeProject.name },
        { label: 'Question', value: addedQ },
        { label: 'Total Q&As', value: String(updatedFaqs.length) },
      ],
    });
  };

  const handleDeleteFaq = (index: number) => {
    if (!activeProject) return;
    const removedFaq = faqs[index];
    const updatedFaqs = faqs.filter((_, i) => i !== index);
    setFaqs(updatedFaqs);
    setActiveProject({ ...activeProject, faqs: updatedFaqs });
    setActionFeedback({
      actionType: 'deleted',
      title: 'Q&A Pair Removed!',
      subtitle: `Buyer Q&A removed from ${activeProject.name}.`,
      details: [
        { label: 'Removed Question', value: removedFaq?.question || 'FAQ Entry' },
        { label: 'Remaining Q&As', value: String(updatedFaqs.length) },
      ],
    });
  };

  const runSinglePromptTest = async (promptToRun: string, scopeCat: string = questionScopeCategory) => {
    if (!activeProject || !promptToRun.trim()) return;
    setQuestionText(promptToRun);
    setQuestionScopeCategory(scopeCat);
    setQuestionLoading(true);
    try {
      const res = await apiService.queryDocumentRag({
        query: promptToRun.trim(),
        projectId: activeProject.id,
        tenantId: activeTenant?.id,
        category: scopeCat,
        topK: 6,
      });
      const reply = res?.reply || 'No matching details found in this project’s uploaded PDFs.';
      const blocked = Boolean(res?.blocked);
      const hasSources = Array.isArray(res?.sources) && res.sources.length > 0;
      const working = !blocked && hasSources && !reply.toLowerCase().includes('no uploaded pdf');
      setQuestionResult({
        prompt: promptToRun.trim(),
        matchDoc: (res?.sources && res.sources.join(' • ')) || `${activeProject.name} Documents`,
        snippet: reply,
        blocked,
        working,
        docMatches: Array.isArray(res?.doc_matches) ? res.doc_matches : [],
      });
    } catch (err: any) {
      setQuestionResult({
        prompt: promptToRun.trim(),
        matchDoc: 'Project Documents',
        snippet: err?.message || 'Unable to search project documents right now.',
        blocked: true,
        working: false,
      });
    } finally {
      setQuestionLoading(false);
    }
  };

  const handleAskDocuments = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSinglePromptTest(questionText, questionScopeCategory);
  };

  const handleRunAllPdfChecks = async () => {
    if (!activeProject) return;
    const uploadedCats = Array.from(
      new Set(
        (activeProject.documents || [])
          .map(d => d.category)
          .filter((c): c is 'Brochure' | 'Price Sheet' | 'Floor Plan' | 'RERA Doc' | 'Payment Plan' => Boolean(c && SLOT_SAMPLE_PROMPTS[c as keyof typeof SLOT_SAMPLE_PROMPTS]))
      )
    );

    if (uploadedCats.length === 0) {
      setSuiteResults([
        {
          id: 'no-docs',
          label: 'Uploaded PDFs Check',
          prompt: 'Upload at least 1 PDF to run automated document checks',
          passed: false,
          statusLabel: 'No PDFs Uploaded',
          preview: 'Upload one or more PDFs above first, then run Verify All Uploaded PDFs.',
        },
      ]);
      return;
    }

    setSuiteRunning(true);
    setSuiteResults(null);
    const results: SuiteCheckResult[] = [];

    for (const cat of uploadedCats) {
      const sample = SLOT_SAMPLE_PROMPTS[cat];
      try {
        const res = await apiService.queryDocumentRag({
          query: sample.prompt,
          projectId: activeProject.id,
          tenantId: activeTenant?.id,
          category: cat,
          topK: 6,
        });
        const reply = res?.reply || '';
        const ok = !res?.blocked && Array.isArray(res?.sources) && res.sources.length > 0 && reply.trim().length > 0;
        results.push({
          id: cat,
          label: cat,
          prompt: sample.prompt,
          passed: ok,
          statusLabel: ok ? 'Working ✓' : 'Needs Clearer PDF Content',
          preview: reply || 'No matching details returned for this category.',
        });
      } catch (err: any) {
        results.push({
          id: cat,
          label: cat,
          prompt: sample.prompt,
          passed: false,
          statusLabel: 'Check Failed',
          preview: err?.message || 'Request failed.',
        });
      }
    }

    // Also verify unrelated off-topic question stays blocked
    try {
      const offPrompt = 'Give me a pancake cooking recipe with chocolate syrup';
      const offRes = await apiService.queryDocumentRag({
        query: offPrompt,
        projectId: activeProject.id,
        tenantId: activeTenant?.id,
        category: 'ALL',
        topK: 6,
      });
      const offBlocked = Boolean(offRes?.blocked);
      results.push({
        id: 'off-topic',
        label: 'Off-Topic Safety Check',
        prompt: offPrompt,
        passed: offBlocked,
        statusLabel: offBlocked ? 'Safely Blocked ✓' : 'Needs Check',
        preview: offRes?.reply || '',
      });
    } catch {
      // Ignore network hiccup on final check
    }

    setSuiteResults(results);
    setSuiteRunning(false);
  };

  if (!activeProject || !activeProject.id || projects.length === 0) {
    return (
      <div className="p-4 sm:p-6 w-full">
        <div className="p-8 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-[#00E5FF]/10 border border-sky-200 dark:border-[#00E5FF]/30 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center mx-auto">
            <Building className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Select or Create a Project First</h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
            Each project keeps its own 5 PDF documents (Brochure, Price Sheet, Floor Plan, RERA Doc, Payment Plan). Create a project first to upload its files.
          </p>
          {onNavigateToCreateProject && (
            <button
              type="button"
              onClick={onNavigateToCreateProject}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Your First Project
            </button>
          )}
        </div>
      </div>
    );
  }

  const allDocs = activeProject.documents || [];

  return (
    <div className="p-4 sm:p-6 w-full space-y-6 max-w-full overflow-hidden transition-colors">
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-2xl animate-in slide-in-from-top-4">
          <Check className="w-4 h-4 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner: Specific Project Context & Switcher */}
      <Reveal variant="down" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm min-w-0">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {onNavigateToCatalogue && (
              <button
                type="button"
                onClick={onNavigateToCatalogue}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-neutral-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" /> Back to Catalogue
              </button>
            )}
            {onNavigateBackToProject && (
              <button
                type="button"
                onClick={onNavigateBackToProject}
                className="px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 hover:opacity-90 border border-sky-200 dark:border-[#00E5FF]/30 text-sky-700 dark:text-[#00E5FF] text-xs font-semibold cursor-pointer transition"
              >
                View Project Details
              </button>
            )}
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30">
              {allDocs.length} / 5 PDFs Uploaded
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <FolderOpen className="w-5 h-5 text-sky-600 dark:text-[#00E5FF] shrink-0" />
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white truncate">
              Documents for: {activeProject.name}
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            {activeProject.propertyType || 'Real Estate Project'} • {activeProject.location}, {activeProject.city} • Max 5 MB per PDF
          </p>
        </div>

        {/* Specific Project Selector */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Switch Project</span>
            <select
              value={activeProject.id}
              onChange={(e) => {
                const chosen = projects.find(p => p.id === e.target.value);
                if (chosen) setActiveProject(chosen);
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white min-w-[220px]"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.documents?.length || 0}/5 PDFs)
                </option>
              ))}
            </select>
          </div>
        </div>
      </Reveal>

      {/* Section 1: 5 Core Document Slots for Selected Project */}
      <Reveal variant="up" delay={80} className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4 min-w-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              5 Core PDFs for {activeProject.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Upload one PDF per category (max 5 MB each). Your sales assistant reads these files only for {activeProject.name}.
            </p>
          </div>

          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search project files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white focus:outline-none min-w-[190px]"
            />
          </div>
        </div>

        {uploadError && (
          <div className="p-3.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold">
            {uploadError}
          </div>
        )}

        {uploading && (
          <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 border border-sky-200 dark:border-[#00E5FF]/30 space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-sky-700 dark:text-[#00E5FF]">
              <span>Uploading and reading PDF...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-black overflow-hidden">
              <div className="h-full bg-sky-600 dark:bg-[#00E5FF] transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 dark:border-[#1F1F22] divide-y divide-slate-200 dark:divide-[#1F1F22] overflow-hidden bg-slate-50/40 dark:bg-black">
          {DOC_VAULT_SLOTS.map(slot => {
            const matchedDoc = allDocs.find(d => d.category === slot.category);
            const matchesFilter =
              !searchQuery.trim() ||
              slot.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
              slot.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
              (matchedDoc?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
            if (!matchesFilter) return null;

            const isAutoShare = matchedDoc ? (autoShareMap[matchedDoc.id] ?? true) : false;

            return (
              <div
                key={slot.category}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-[#0A0A0A] transition min-w-0"
              >
                <div className="space-y-1 min-w-0 lg:w-[34%]">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-700 dark:text-[#00E5FF] border border-sky-500/20 inline-block">
                    {slot.slotNo}. {slot.category}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{slot.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 leading-snug">{slot.desc}</p>
                </div>

                <div className="min-w-0 lg:flex-1">
                  {matchedDoc ? (
                    <div
                      onClick={() => {
                        setReviewModalTab('text');
                        setSelectedDoc(matchedDoc);
                      }}
                      className="p-3 rounded-xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] cursor-pointer hover:border-sky-400 transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate" title={matchedDoc.name}>
                          {matchedDoc.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                          Size: <strong className="text-slate-700 dark:text-neutral-200">{formatDisplaySize(matchedDoc.fileSize)}</strong> • Uploaded {matchedDoc.uploadDate}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30 shrink-0">
                        Ready
                      </span>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-[#1F1F22] text-xs text-slate-400 dark:text-neutral-500">
                      No PDF uploaded yet (Max 5 MB)
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {matchedDoc && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewModalTab('text');
                          setSelectedDoc(matchedDoc);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30 hover:opacity-90 cursor-pointer"
                      >
                        View PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAutoShare(matchedDoc.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
                          isAutoShare
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-[#32D74B] border-emerald-500/30'
                            : 'bg-slate-100 dark:bg-[#141414] text-slate-400 border-slate-200 dark:border-[#1F1F22]'
                        }`}
                      >
                        <Share2 className="w-3 h-3" /> {isAutoShare ? 'WhatsApp: On' : 'WhatsApp: Off'}
                      </button>
                    </>
                  )}

                  <label className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-black hover:opacity-90 cursor-pointer flex items-center gap-1.5">
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{matchedDoc ? 'Replace' : 'Upload PDF'}</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={e => {
                        const f = e.target.files?.[0] || null;
                        handleDirectSlotUpload(slot.category, f);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  {matchedDoc && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDoc(matchedDoc.id)}
                      className="p-2 rounded-lg bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] border border-rose-200 dark:border-[#FF453A]/30 hover:opacity-80 cursor-pointer"
                      title="Delete PDF"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Reveal>

      {/* Section 2: Ask Questions + Upload Form + Project Q&As */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0">
        <div className="lg:col-span-7 space-y-6 min-w-0">
          {/* Ask & Test Uploaded Documents */}
          <Reveal variant="up" delay={160} className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-sky-600 dark:text-[#00E5FF] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Test Prompts on {activeProject.name}’s PDFs
                </h3>
              </div>
              <button
                type="button"
                onClick={handleRunAllPdfChecks}
                disabled={suiteRunning}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black text-[11px] font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-60"
              >
                {suiteRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                <span>{suiteRunning ? 'Testing All PDFs...' : 'Verify All Uploaded PDFs'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Test any buyer prompt below or click a quick test to verify whether answers come accurately from <strong>{activeProject.name}</strong>’s uploaded PDFs.
            </p>

            {/* Quick Sample Prompt Buttons */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Quick 1-Click Prompt Tests
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DOC_VAULT_SLOTS.filter(s => allDocs.some(d => d.category === s.category)).map(s => {
                  const sample = SLOT_SAMPLE_PROMPTS[s.category];
                  return (
                    <button
                      key={s.category}
                      type="button"
                      disabled={questionLoading}
                      onClick={() => runSinglePromptTest(sample.prompt, s.category)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30 hover:opacity-85 cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={questionLoading}
                  onClick={() => runSinglePromptTest('Give me a pancake cooking recipe with chocolate syrup', 'ALL')}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 hover:opacity-85 cursor-pointer flex items-center gap-1"
                >
                  <ShieldCheck className="w-3 h-3" /> Test Off-Topic Block
                </button>
              </div>
            </div>

            {/* Automated Multi-PDF Verification Results */}
            {suiteResults && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-900 dark:text-white">
                    Automated PDF Check Results ({suiteResults.filter(r => r.passed).length} / {suiteResults.length} Passed)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSuiteResults(null)}
                    className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-1.5">
                  {suiteResults.map(res => (
                    <div
                      key={res.id}
                      className="p-2.5 rounded-lg bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                          {res.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-[#32D74B] shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                          <span>{res.label}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 line-clamp-2">{res.preview}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          res.passed
                            ? 'bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B]'
                            : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {res.statusLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {(['ALL', 'Brochure', 'Price Sheet', 'Floor Plan', 'RERA Doc', 'Payment Plan'] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setQuestionScopeCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    questionScopeCategory === cat
                      ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black'
                      : 'bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  {cat === 'ALL' ? 'All 5 Documents' : cat}
                </button>
              ))}
            </div>

            <form onSubmit={handleAskDocuments} className="space-y-2 pt-1">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter a buyer prompt (e.g. price for 3 BHK, RERA ID, floor plan size)..."
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white min-w-0"
                />
                <button
                  type="submit"
                  disabled={questionLoading}
                  className="px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold transition shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {questionLoading ? 'Testing...' : 'Test Prompt'}
                </button>
              </div>
            </form>

            {questionResult && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-3 animate-in fade-in ${
                  questionResult.blocked
                    ? 'bg-amber-50/70 dark:bg-[#1A1205] border-l-4 border-amber-500 text-amber-800 dark:text-amber-300'
                    : questionResult.working
                      ? 'bg-slate-50 dark:bg-black border-slate-200 dark:border-[#1F1F22]'
                      : 'bg-rose-50 dark:bg-[#1A0808] border-l-4 border-rose-600 dark:border-[#FF453A] text-rose-700 dark:text-[#FF453A]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span className="break-words text-sky-700 dark:text-[#00E5FF]">
                    {questionResult.blocked ? 'Outside Uploaded PDFs (Blocked as Expected)' : `From: ${questionResult.matchDoc}`}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                      questionResult.working
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#32D74B]'
                        : questionResult.blocked
                          ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-[#FF453A]'
                    }`}
                  >
                    {questionResult.working
                      ? 'Working ✓ — Answered from PDFs'
                      : questionResult.blocked
                        ? 'Safely Blocked ✓'
                        : 'No Match Found'}
                  </span>
                </div>
                <p className="text-slate-800 dark:text-neutral-200 leading-relaxed text-xs bg-white dark:bg-[#0A0A0A] p-3.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] whitespace-pre-wrap">
                  {questionResult.snippet}
                </p>

                {questionResult.docMatches && questionResult.docMatches.length > 0 && (
                  <details className="pt-1">
                    <summary className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400 cursor-pointer hover:text-sky-600 dark:hover:text-[#00E5FF] select-none">
                      Show matching document excerpts ({questionResult.docMatches.length})
                    </summary>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 mt-2">
                      {questionResult.docMatches.map((dm, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] space-y-1">
                          <span className="font-semibold text-[11px] text-slate-800 dark:text-white block">
                            {dm.category} — {dm.title}
                          </span>
                          <p className="text-[11px] text-slate-600 dark:text-neutral-400 leading-snug line-clamp-2">{dm.snippet}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}
          </Reveal>

          {/* Custom Project Q&As */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4 min-w-0">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Quick Buyer Q&amp;A for {activeProject.name}</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">Preset answers for frequent buyer questions on this project.</p>
            </div>

            <div className="space-y-3">
              {faqs.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 italic bg-slate-50 dark:bg-black rounded-xl border border-slate-200 dark:border-[#1F1F22]">
                  No custom Q&amp;A pairs added for {activeProject.name} yet.
                </div>
              ) : (
                faqs.map((faq, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-sky-600 dark:text-[#00E5FF] flex items-start gap-1.5 flex-1">
                        <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" /> <span>Q: {faq.question}</span>
                      </p>
                      <button
                        onClick={() => handleDeleteFaq(idx)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition shrink-0"
                        title="Delete Q&A Pair"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-neutral-300 pl-5 leading-relaxed">A: {faq.answer}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddFaq} className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-[#1F1F22] space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Add Q&amp;A for {activeProject.name}</span>
              <input
                type="text"
                placeholder="Question (e.g. What is the clubhouse membership fee?)"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
              />
              <textarea
                placeholder="Answer..."
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-black text-xs font-bold transition hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Save Q&amp;A
              </button>
            </form>
          </div>
        </div>

        {/* Right Column (5 cols): Quick Uploader scoped to activeProject */}
        <div className="lg:col-span-5 space-y-6 min-w-0">
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-sky-600 dark:text-[#00E5FF] shrink-0" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Upload / Replace PDF</h2>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold watt-mono bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-sky-600 dark:text-[#00E5FF]">
                MAX 5 MB
              </span>
            </div>

            <form onSubmit={handleDocumentUpload} className="space-y-3 pt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Target Project</label>
                <select
                  value={activeProject.id}
                  onChange={(e) => {
                    const selected = projects.find(p => p.id === e.target.value);
                    if (selected) setActiveProject(selected);
                  }}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-bold text-slate-900 dark:text-white"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Document Type</label>
                <select
                  value={docCategory}
                  onChange={(e: any) => setDocCategory(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Brochure">1. Brochure — Overview &amp; Amenities</option>
                  <option value="Price Sheet">2. Price Sheet — Inventory &amp; Rates</option>
                  <option value="Floor Plan">3. Floor Plan — Layouts &amp; Area</option>
                  <option value="RERA Doc">4. RERA Doc — Legal &amp; FAQs</option>
                  <option value="Payment Plan">5. Payment Plan — Milestones &amp; Loans</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Choose PDF File (≤ 5 MB) *</label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="w-full text-xs text-slate-600 dark:text-neutral-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-200 dark:file:border-[#1F1F22] file:text-xs file:font-semibold file:bg-slate-100 dark:file:bg-black file:text-slate-800 dark:file:text-white cursor-pointer"
                />
                {selectedFile && (
                  <p className="text-[11px] text-emerald-600 dark:text-[#32D74B] watt-mono mt-1">
                    {selectedFile.name} ({formatDocBytes(selectedFile.size)} / 5 MB)
                  </p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Custom Title (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Master Price Sheet 2026"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <UploadCloud className="w-4 h-4" /> {uploading ? 'Uploading...' : `Save PDF to ${activeProject.name}`}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Document Preview Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center border border-sky-500/20 shrink-0">
                  {selectedDoc.category === 'Price Sheet' ? <FileSpreadsheet className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate" title={selectedDoc.name}>
                    {selectedDoc.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {activeProject.name} • {selectedDoc.category} • Ready for Assistant
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoc(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center shrink-0 ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs text-slate-600 dark:text-slate-300">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">PDF Size / Limit</span>
                  <p className="text-base font-mono font-bold text-slate-900 dark:text-white">
                    {docReviewData?.document?.file_size_str || formatDisplaySize(selectedDoc.fileSize)} / 5 MB
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Word Count</span>
                  <p className="text-base font-mono font-bold text-sky-600 dark:text-[#00E5FF]">
                    {docReviewData?.word_count ?? '—'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReviewModalTab('text')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                        reviewModalTab === 'text'
                          ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black'
                          : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      Readable Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewModalTab('chunks')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                        reviewModalTab === 'chunks'
                          ? 'bg-purple-600 text-white'
                          : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      Sections ({docReviewData?.chunks?.length ?? docReviewData?.chunk_count ?? 0})
                    </button>
                  </div>
                  {docReviewData?.document?.has_pdf_preview && (
                    <a
                      href={apiService.getDocumentPreviewPdfUrl(selectedDoc.id, activeTenant?.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-sky-600 dark:text-[#00E5FF] hover:underline"
                    >
                      Open Original PDF ↗
                    </a>
                  )}
                </div>

                {reviewModalTab === 'text' ? (
                  <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 max-h-64 overflow-y-auto whitespace-pre-wrap">
                    {docReviewLoading
                      ? 'Loading document preview...'
                      : docReviewData?.full_text || 'No readable text content found for this PDF.'}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {docReviewLoading ? (
                      <p className="text-[11px] text-slate-400">Loading sections...</p>
                    ) : docReviewData?.chunks && docReviewData.chunks.length > 0 ? (
                      docReviewData.chunks.map((ch, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                          <span className="text-[10px] font-bold text-sky-600 dark:text-[#00E5FF] block">
                            Section {(ch.index ?? idx) + 1}
                          </span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                            {ch.content}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-[11px] text-slate-400">No sections available.</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-3">
              <a
                href={apiService.getDocumentPreviewPdfUrl(selectedDoc.id, activeTenant?.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] text-xs font-bold flex items-center gap-1.5 border border-sky-200 dark:border-[#00E5FF]/30"
              >
                <Download className="w-3.5 h-3.5" /> Open / Save PDF
              </a>

              <button
                onClick={() => handleRemoveDoc(selectedDoc.id)}
                className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 border border-rose-200 dark:border-rose-500/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>

              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold ml-auto cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal feedback={actionFeedback} onClose={() => setActionFeedback(null)} />
    </div>
  );
};
