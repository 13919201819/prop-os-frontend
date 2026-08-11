import React, { useState, useEffect } from 'react';
import {
  FolderGit2,
  FileText,
  UploadCloud,
  CheckCircle2,
  Sparkles,
  Layers,
  Building,
  Plus,
  Trash2,
  HelpCircle,
  ShieldCheck,
  Landmark,
  FileSpreadsheet,
  Search,
  MessageSquare,
  Download,
  Share2,
  Database,
  Tag,
  Compass,
  Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProjectDocument } from '../../types';

export const ProjectManager: React.FC = () => {
  const { activeProject, setActiveProject, projects, addDocumentToProject } = useApp();
  
  // Upload State
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [docName, setDocName] = useState('');
  const [docCategory, setDocCategory] = useState<'Brochure' | 'Price Sheet' | 'Floor Plan' | 'RERA Doc' | 'Payment Plan'>('Brochure');
  
  // Document Search & Category Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // WhatsApp Auto-share toggles per document ID
  const [autoShareMap, setAutoShareMap] = useState<Record<string, boolean>>({});

  // Live RAG Vector Search Test Simulator State
  const [ragTestQuery, setRagTestQuery] = useState('');
  const [ragResult, setRagResult] = useState<{ matchDoc: string; similarity: number; snippet: string } | null>(null);

  // FAQ state
  const [faqs, setFaqs] = useState(activeProject?.faqs || []);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Selected Document Inspection Modal State
  const [selectedDoc, setSelectedDoc] = useState<ProjectDocument | null>(null);

  // Keep FAQs updated when activeProject changes
  useEffect(() => {
    if (activeProject) {
      setFaqs(activeProject.faqs || []);
    }
  }, [activeProject?.id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleAutoShare = (docId: string) => {
    setAutoShareMap(prev => {
      const updated = { ...prev, [docId]: !(prev[docId] ?? true) };
      const statusStr = updated[docId] ? 'enabled' : 'disabled';
      showToast(`WhatsApp Auto-Share ${statusStr} for document!`);
      return updated;
    });
  };

  const handleSimulatedUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName) return;

    setUploading(true);
    setUploadProgress(20);

    const timer1 = setTimeout(() => setUploadProgress(65), 500);
    const timer2 = setTimeout(() => setUploadProgress(95), 1000);
    const timer3 = setTimeout(() => {
      setUploadProgress(100);
      const newDocName = docName.endsWith('.pdf') || docName.endsWith('.xlsx') ? docName : `${docName}.pdf`;
      addDocumentToProject(activeProject.id, {
        name: newDocName,
        category: docCategory,
        fileSize: '4.8 MB'
      });
      setUploading(false);
      setUploadProgress(0);
      setDocName('');
      showToast(`Uploaded & Indexed "${newDocName}" into RAG Vector Store!`);
    }, 1500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  };

  const handleRemoveDoc = (docId: string) => {
    if (!activeProject) return;
    const updatedDocs = (activeProject.documents || []).filter(d => d.id !== docId);
    setActiveProject({
      ...activeProject,
      documents: updatedDocs
    });
    setSelectedDoc(null);
    showToast('Document deleted from RAG Repository.');
  };

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !newAnswer.trim()) return;
    const updatedFaqs = [...faqs, { question: newQuestion.trim(), answer: newAnswer.trim() }];
    setFaqs(updatedFaqs);
    setActiveProject({
      ...activeProject,
      faqs: updatedFaqs
    });
    setNewQuestion('');
    setNewAnswer('');
    showToast('Custom Q&A Pair added to AI Knowledge Base!');
  };

  const handleDeleteFaq = (index: number) => {
    const updatedFaqs = faqs.filter((_, i) => i !== index);
    setFaqs(updatedFaqs);
    setActiveProject({
      ...activeProject,
      faqs: updatedFaqs
    });
    showToast('Custom Q&A Pair removed.');
  };

  const handleSimulateRagQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ragTestQuery.trim()) return;

    const docs = activeProject.documents || [];
    const topDoc = docs[0]?.name || `${activeProject.name}_Brochure.pdf`;

    setRagResult({
      matchDoc: topDoc,
      similarity: 96.4,
      snippet: `Query matched vector chunk [Ref #420]: "${activeProject.name} features ${activeProject.priceRange} pricing with ${activeProject.availableUnits} units available. Bank partners include ${(activeProject.banks || []).join(', ')}. Possession by ${activeProject.possessionDate}."`
    });
  };

  if (!activeProject) {
    return (
      <div className="p-6 text-center text-slate-500 font-bold">
        No active project selected.
      </div>
    );
  }

  // Filter documents
  const allDocs = activeProject.documents || [];
  const filteredDocs = allDocs.filter(doc => {
    const matchesCategory = categoryFilter === 'ALL' || doc.category === categoryFilter;
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          doc.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="p-3 sm:p-4 md:p-6 w-full space-y-6 animate-in fade-in max-w-full overflow-hidden transition-colors">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-2xl animate-in slide-in-from-top-4">
          <Check className="w-4 h-4 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <FolderGit2 className="w-5 h-5 text-brand-500 shrink-0" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Project Sales Vault & RAG Document Repository
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
            {activeProject.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 break-words">
            RERA ID: <span className="font-mono text-brand-600 dark:text-brand-400 font-bold">{activeProject.reraId}</span> • Location: {activeProject.location}, {activeProject.city} • Status: <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{activeProject.status}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" /> Digital Sales Assistant Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0">
        
        {/* Left Column: Upload Form, RAG Sandbox & Project Meta (1 col) */}
        <div className="space-y-6 min-w-0">
          
          {/* Document Upload Form */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 min-w-0">
            <div className="flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-brand-500 shrink-0" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Upload Project Documents</h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Upload brochures, price sheets, floor plans, or RERA legal approvals. Your AI Assistant instantly learns all project specs to accurately answer buyer questions 24/7.
            </p>

            <form onSubmit={handleSimulatedUpload} className="space-y-3 pt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Select Target Project</label>
                <select
                  value={activeProject.id}
                  onChange={(e) => {
                    const selected = projects.find(p => p.id === e.target.value);
                    if (selected) setActiveProject(selected);
                  }}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-900 dark:text-white"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Document Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Master_Price_Sheet_Q3_2026.xlsx"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  required
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-900 dark:text-white placeholder:text-slate-400 min-w-0"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Document Category</label>
                <select
                  value={docCategory}
                  onChange={(e: any) => setDocCategory(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Brochure">📄 PDF Project Brochure</option>
                  <option value="Price Sheet">📊 Inventory & Price Sheet</option>
                  <option value="Floor Plan">📐 Architectural Floor Plans</option>
                  <option value="RERA Doc">📜 RERA Legal Approval Certificate</option>
                  <option value="Payment Plan">💳 Construction Payment Schedule</option>
                </select>
              </div>

              {uploading ? (
                <div className="p-4 rounded-xl bg-brand-500/10 border border-brand-500/20 space-y-2">
                  <div className="flex justify-between text-xs font-bold text-brand-600 dark:text-brand-400">
                    <span>Embedding Vectors into pgvector...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-brand-500 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 shrink-0" /> Add Document to Sales Vault
                </button>
              )}
            </form>
          </div>

          {/* Interactive RAG Vector Query Test Sandbox */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 min-w-0">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-500 shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">RAG Vector Query Test Sandbox</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Test how the AI retrieves data chunks from your uploaded documents when buyers ask questions.
            </p>

            <form onSubmit={handleSimulateRagQuery} className="space-y-2 pt-1">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ask a test question (e.g. HDFC loan rate?)"
                  value={ragTestQuery}
                  onChange={(e) => setRagTestQuery(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white min-w-0"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shrink-0"
                >
                  Run Query
                </button>
              </div>
            </form>

            {ragResult && (
              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs space-y-1.5 animate-in fade-in">
                <div className="flex items-center justify-between font-bold text-purple-600 dark:text-purple-300">
                  <span className="truncate">Source: {ragResult.matchDoc}</span>
                  <span className="px-2 py-0.5 rounded bg-purple-500/20 text-[10px] font-mono shrink-0 ml-1">
                    Similarity: {ragResult.similarity}%
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-mono text-[11px] bg-white/50 dark:bg-slate-950/50 p-2.5 rounded-lg border border-purple-500/20">
                  {ragResult.snippet}
                </p>
              </div>
            )}
          </div>

          {/* Project Amenities & Highlights Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 min-w-0">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-500 shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Project Amenities & Highlights</h3>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Key Amenities</span>
              <div className="flex flex-wrap gap-1.5">
                {(activeProject.amenities || []).map((amenity, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Tag className="w-3 h-3 text-emerald-500 shrink-0" /> {amenity}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 mb-1">
                <Landmark className="w-4 h-4 text-emerald-500 shrink-0" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Approved Loan Banks</h4>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(activeProject?.banks || ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank']).map((bank, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    🏦 {bank}
                  </span>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Active Documents & Custom FAQs (2 cols) */}
        <div className="lg:col-span-2 space-y-6 min-w-0">
          
          {/* Active Documents Table Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 min-w-0">
            
            {/* Header & Stats */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Project Documents</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your Digital Sales Assistant reads these documents to answer buyer queries. Click any document for details.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-300 bg-purple-500/10 dark:bg-purple-500/20 px-2.5 py-1 rounded-lg border border-purple-500/30 shrink-0">
                {filteredDocs.length} of {allDocs.length} Documents Active
              </span>
            </div>

            {/* Document Filters Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'Brochure', 'Price Sheet', 'Floor Plan', 'RERA Doc', 'Payment Plan'] as const).map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      categoryFilter === cat
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Keyword Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter documents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 min-w-0"
                />
              </div>
            </div>

            {/* Documents List */}
            <div className="space-y-2.5 min-w-0">
              {filteredDocs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 italic bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  No documents match the selected filter category or search keyword.
                </div>
              ) : (
                filteredDocs.map(doc => {
                  const isAutoShare = autoShareMap[doc.id] ?? true;
                  return (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDoc(doc)}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/70 hover:bg-slate-100/80 dark:hover:bg-slate-900/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-brand-500/50 transition cursor-pointer shadow-xs group min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0 group-hover:bg-brand-500 group-hover:text-white transition">
                          {doc.category === 'Price Sheet' ? <FileSpreadsheet className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition" title={doc.name}>
                            {doc.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                            Category: <strong className="text-slate-700 dark:text-slate-200 font-semibold">{doc.category}</strong> • Size: {doc.fileSize} • Uploaded: {doc.uploadDate}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                        {/* Auto Share Toggle Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleAutoShare(doc.id);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 transition ${
                            isAutoShare
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-100'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-300 dark:border-slate-700 hover:bg-slate-200'
                          }`}
                          title="Toggle WhatsApp Auto-Share feature for buyers"
                        >
                          <Share2 className="w-3 h-3" />
                          <span>WhatsApp Auto-Share: {isAutoShare ? 'ON' : 'OFF'}</span>
                        </button>

                        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30">
                          {doc.vectorChunks} Data Points
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Custom FAQs Section */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 min-w-0">
            <div className="flex items-center justify-between min-w-0">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Project Q&A & Buyer Info</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Preset answers for high-frequency home buyer questions.</p>
              </div>
            </div>

            <div className="space-y-3 min-w-0">
              {faqs.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 italic bg-slate-50 dark:bg-slate-950 rounded-xl">
                  No custom Q&A pairs added yet. Use the form below to add preset answers for home buyers.
                </div>
              ) : (
                faqs.map((faq, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 space-y-2 shadow-sm min-w-0 relative group">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-brand-600 dark:text-brand-400 flex items-start gap-1.5 break-words flex-1">
                        <HelpCircle className="w-4 h-4 shrink-0 text-brand-500 mt-0.5" /> <span>Q: {faq.question}</span>
                      </p>
                      <button
                        onClick={() => handleDeleteFaq(idx)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition shrink-0 opacity-80 group-hover:opacity-100"
                        title="Delete Q&A Pair"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 pl-5 leading-relaxed break-words">A: {faq.answer}</p>
                  </div>
                ))
              )}
            </div>

            {/* Form to add FAQ */}
            <form onSubmit={handleAddFaq} className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3 min-w-0">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Add Custom Q&A Pair</span>
              <input
                type="text"
                placeholder="Question (e.g. What is the clubhouse membership fee?)"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 min-w-0"
              />
              <textarea
                placeholder="Answer (e.g. Lifetime clubhouse membership is included in the base selling price for 3 BHK and 4 BHK units.)"
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 min-w-0"
              ></textarea>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold transition hover:opacity-90 flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" /> Add Q&A to Sales Assistant
              </button>
            </form>
          </div>

        </div>

      </div>

      {/* Document Detail & Vector Inspection Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] min-w-0">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50 min-w-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20 shrink-0">
                  {selectedDoc.category === 'Price Sheet' ? <FileSpreadsheet className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate" title={selectedDoc.name}>
                    {selectedDoc.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Category: {selectedDoc.category} • RAG Vector Synced
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoc(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition shrink-0 ml-2"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs text-slate-600 dark:text-slate-300 min-w-0">
              
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Vector Chunks</span>
                  <p className="text-base font-mono font-bold text-purple-600 dark:text-purple-400">{selectedDoc.vectorChunks || 240} Data Points</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">File Size</span>
                  <p className="text-base font-mono font-bold text-slate-900 dark:text-white">{selectedDoc.fileSize || '3.5 MB'}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>AI Retrieval Augmented Generation Active</span>
                </div>
                <p className="text-[11px] opacity-90 leading-relaxed">
                  This document has been parsed and indexed into pgvector storage. The 24x7 Digital Sales Assistant can query all pricing, floor plans, and amenities in real time.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Raw Text Vector Preview</span>
                <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  "{selectedDoc.name}: Indexed for project {activeProject.name}. Includes floor configs, tower availability, possession date ({activeProject.possessionDate}), and bank loan partner specs."
                </p>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                onClick={() => {
                  showToast(`Downloaded simulation for ${selectedDoc.name}`);
                }}
                className="px-3.5 py-2 rounded-xl bg-brand-50 dark:bg-brand-500/10 hover:bg-brand-100 text-brand-600 dark:text-brand-400 text-xs font-bold transition flex items-center gap-1.5 border border-brand-200 dark:border-brand-500/30"
              >
                <Download className="w-3.5 h-3.5" /> Download File
              </button>

              <button
                onClick={() => handleRemoveDoc(selectedDoc.id)}
                className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold transition flex items-center gap-1.5 border border-rose-200 dark:border-rose-500/30"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>

              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold transition hover:opacity-90 ml-auto"
              >
                Close Inspector
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
