import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  Plus,
  Trash2,
  BrainCircuit,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileCode,
  Database,
  BookOpen,
  Mic,
  Table as TableIcon,
  Eye,
  X,
  AlertTriangle,
  RefreshCw,
  FileCheck
} from 'lucide-react';
import { API_BASE_URL, apiService } from '../../lib/api';
import { VoiceAssistantModal } from './VoiceAssistantModal';

export interface DocumentItem {
  id: string;
  tenant_id: string;
  title: string;
  filename: string;
  category?: string;
  file_type: string;
  file_size: number;
  chunk_count: number;
  status: string;
  created_at: string;
  content?: string;
}

export interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
  reasoning?: string;
  sources?: string[];
  docMatches?: { title: string; content: string; score: number }[];
  flats?: { unit: string; config: string; priceLakhs: number; tower: string }[];
}

const CATEGORY_SLOTS = [
  { id: 'brochure', name: 'Project Brochure', icon: '📄', desc: 'Main project overview, layout highlights & general features' },
  { id: 'inventory_price', name: 'Pricing & Inventory Sheet', icon: '💰', desc: 'Base prices, live unit inventory, cost sheet & maintenance breakdown' },
  { id: 'floor_plans', name: 'Floor Plans & Ceiling / Layout', icon: '📐', desc: 'Unit configurations, floor maps, dimensions, ceiling height & layouts' },
  { id: 'rera_legal', name: 'RERA & Legal Certificates', icon: '⚖️', desc: 'Official RERA registration IDs, title deeds, sanction plans & NOCs' },
  { id: 'payment_schedule', name: 'Construction Payment Schedule', icon: '📅', desc: 'Construction milestones, payment slabs & installment schedules' }
];

export const AIDocumentManager: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'upload' | 'test'>('upload');

  // New Document State
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<string>('brochure');
  const [docFilename, setDocFilename] = useState('');
  const [docContent, setDocContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Document Content Viewer Modal State
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [viewerTab, setViewerTab] = useState<'text' | 'chunks' | 'metadata'>('text');
  const [viewerChunks, setViewerChunks] = useState<{ index: number; content: string }[]>([]);

  // Inline Document Editing Modal State
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('brochure');
  const [editContent, setEditContent] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');

  // Drag and Drop State
  const [isDragging, setIsDragging] = useState(false);

  // Confirmation Modals State
  const [uploadConfirmDoc, setUploadConfirmDoc] = useState<{ category: string; title: string; file: File | null; textContent: string } | null>(null);
  const [deleteConfirmDoc, setDeleteConfirmDoc] = useState<DocumentItem | null>(null);
  const [isClearAllConfirmOpen, setIsClearAllConfirmOpen] = useState(false);

  // Voice Assistant Modal State
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  // RAG Test Chat State (with persistent Short-Term Memory session)
  const testSessionId = React.useMemo(() => `admin_sim_${crypto.randomUUID()}`, []);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      sender: 'ai',
      text: 'Hello! I am your PropOS AI Knowledge Assistant. Ask me any question about project brochures, floor plans, pricing, RERA IDs, or construction payment schedules.'
    }
  ]);
  const [isAsking, setIsAsking] = useState(false);
  const [allowedDownloadCategories, setAllowedDownloadCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('builder_allowed_doc_downloads');
      return saved ? JSON.parse(saved) : ['brochure', 'inventory_price', 'floor_plans', 'rera_legal', 'payment_schedule'];
    } catch {
      return ['brochure', 'inventory_price', 'floor_plans', 'rera_legal', 'payment_schedule'];
    }
  });

  const toggleCategoryPermission = (catId: string) => {
    setAllowedDownloadCategories(prev => {
      const updated = prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId];
      localStorage.setItem('builder_allowed_doc_downloads', JSON.stringify(updated));
      return updated;
    });
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/ai/documents`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data);
      }
    } catch (err) {
      console.error('Failed to fetch tenant documents:', err);
    } finally {
      setLoading(false);
    }
  };

  // Helper to match category string with standard 5 slots
  const getDocForCategory = (catId: string): DocumentItem | undefined => {
    return documents.find(d => {
      const c = (d.category || '').toLowerCase();
      const target = catId.toLowerCase();
      if (c === target) return true;
      if (target === 'brochure' && (c.includes('brochure') || c.includes('master'))) return true;
      if (target === 'inventory_price' && (c.includes('price') || c.includes('inventory') || c.includes('cost'))) return true;
      if (target === 'floor_plans' && (c.includes('floor') || c.includes('plan') || c.includes('layout'))) return true;
      if (target === 'rera_legal' && (c.includes('rera') || c.includes('legal') || c.includes('approval') || c.includes('certificate'))) return true;
      if (target === 'payment_schedule' && (c.includes('payment') || c.includes('schedule') || c.includes('construction') || c.includes('milestone'))) return true;
      return c.includes(target) || target.includes(c);
    });
  };

  const normalizeCategoryKey = (cat?: string): string => {
    if (!cat) return 'brochure';
    const c = cat.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (c.includes('brochure') || c.includes('overview')) return 'brochure';
    if (c.includes('price') || c.includes('inventory') || c.includes('cost')) return 'price_sheet';
    if (c.includes('payment') || c.includes('schedule') || c.includes('milestone')) return 'payment_plan';
    if (c.includes('floor') || c.includes('plan') || c.includes('layout') || c.includes('ceiling')) return 'floor_plan';
    if (c.includes('rera') || c.includes('legal') || c.includes('cert')) return 'rera_doc';
    return 'brochure';
  };

  const handlePreSubmitUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !docContent.trim()) {
      setStatusMsg({ type: 'error', text: 'Please select a file or enter document text content.' });
      return;
    }
    if (selectedFile && selectedFile.size > 5 * 1024 * 1024) {
      const sizeMb = (selectedFile.size / (1024 * 1024)).toFixed(2);
      setStatusMsg({
        type: 'error',
        text: `File "${selectedFile.name}" (${sizeMb} MB) exceeds the 5 MB maximum upload limit per document.`
      });
      return;
    }

    const titleStr = docTitle.trim() || (selectedFile ? selectedFile.name.replace(/\.[^/.]+$/, "") : `${docCategory} Document`);
    const existing = documents.find(d => normalizeCategoryKey(d.category) === normalizeCategoryKey(docCategory));

    setUploadConfirmDoc({
      category: docCategory,
      title: titleStr,
      file: selectedFile,
      textContent: docContent
    });
  };

  const executeFileUpload = async (forceOverwrite = false) => {
    if (!uploadConfirmDoc) return;
    const { category, title, file, textContent } = uploadConfirmDoc;
    setUploadConfirmDoc(null);
    setIsSubmitting(true);
    setStatusMsg(null);

    try {
      let res;
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', title);
        formData.append('category', category);
        if (forceOverwrite) {
          formData.append('confirm_overwrite', 'true');
        }
        res = await fetch(`${API_BASE_URL}/ai/documents/upload`, {
          method: 'POST',
          body: formData
        });
      } else {
        res = await fetch(`${API_BASE_URL}/ai/documents`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            category,
            filename: `${category.toLowerCase().replace(/\s+/g, '_')}.txt`,
            content: textContent,
            confirm_overwrite: forceOverwrite
          })
        });
      }

      if (res.ok) {
        const newDoc = await res.json();
        setDocuments(prev => [newDoc, ...prev.filter(d => d.id !== newDoc.id)]);
        setDocTitle('');
        setDocFilename('');
        setDocContent('');
        setSelectedFile(null);
        setStatusMsg({
          type: 'success',
          text: `Document '${newDoc.title}' uploaded & indexed into vector database (${newDoc.chunk_count} chunks created).`
        });
        await fetchDocuments();
      } else if (res.status === 409) {
        // Overwrite confirmation required!
        setUploadConfirmDoc({
          category,
          title,
          file,
          textContent
        });
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to ingest document into tenant vector index.' });
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Network error connecting to backend service.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewDocumentContent = async (doc: DocumentItem) => {
    setViewingDoc(doc);
    setViewerTab('text');
    setViewerChunks([]);
    try {
      const cat = doc.category || 'brochure';
      const res = await fetch(`${API_BASE_URL}/ai/documents/category/${cat}/content`);
      if (res.ok) {
        const data = await res.json();
        setViewingDoc({
          ...doc,
          content: data.full_text
        });
        if (data.chunks) {
          setViewerChunks(data.chunks);
        }
      }
    } catch (err) {
      console.error('Failed to fetch doc content:', err);
    }
  };

  const handleStartEditDocument = async (doc: DocumentItem) => {
    setEditingDoc(doc);
    setEditTitle(doc.title);
    setEditCategory(doc.category || 'brochure');
    setEditContent('');
    try {
      const cat = doc.category || 'brochure';
      const res = await fetch(`${API_BASE_URL}/ai/documents/category/${cat}/content`);
      if (res.ok) {
        const data = await res.json();
        setEditContent(data.full_text || doc.content || '');
      }
    } catch (err) {
      setEditContent(doc.content || '');
    }
  };

  const executeSaveEditDocument = async () => {
    if (!editingDoc) return;
    setIsUpdating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/ai/documents/${editingDoc.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          category: editCategory,
          content: editContent
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setDocuments(prev => prev.map(d => (d.id === editingDoc.id ? updated : d)));
        setEditingDoc(null);
        setStatusMsg({
          type: 'success',
          text: `Document '${updated.title}' updated successfully and vector index refreshed.`
        });
        await fetchDocuments();
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to update document.' });
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Network error updating document.' });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      if (!docTitle) setDocTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const executeDeleteDocument = async () => {
    if (!deleteConfirmDoc) return;
    const docId = deleteConfirmDoc.id;
    setDeleteConfirmDoc(null);

    try {
      const res = await fetch(`${API_BASE_URL}/ai/documents/${docId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setStatusMsg({ type: 'success', text: `Document removed from your sales assistant.` });
        await fetchDocuments();
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleClearAllDocuments = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/documents/clear`, { method: 'POST' });
      if (res.ok) {
        setDocuments([]);
        setStatusMsg({ type: 'success', text: 'All custom documents cleared successfully. Workspace is completely dynamic and clean.' });
      }
    } catch (err) {
      console.error('Clear error:', err);
    }
  };

  const handleSendTestQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isAsking) return;

    const userQ = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { sender: 'user', text: userQ }]);
    setIsAsking(true);

    try {
      const data = await apiService.sendChatMessage(userQ, [], undefined, testSessionId);
      setChatMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: data.reply,
          reasoning: data.reasoning,
          sources: data.sources,
          docMatches: data.doc_matches,
          flats: data.recommended_flats
        }
      ]);
    } catch (err) {
      setChatMessages(prev => [
        ...prev,
        { sender: 'ai', text: 'Network connection error.' }
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-6 w-full animate-in fade-in transition-colors">
      {/* Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
      />

      {/* Document Content Viewer Modal (3 Tabs: Text, Chunks, Metadata) */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full p-6 space-y-5 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">{viewingDoc.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <span>Category: <strong>{viewingDoc.category || 'Brochure'}</strong></span>
                    <span>•</span>
                    <span className="text-emerald-500 font-bold">{viewingDoc.chunk_count} Chunks Indexed</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingDoc(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Viewer Sub-Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <button
                onClick={() => setViewerTab('text')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  viewerTab === 'text'
                    ? 'bg-brand-600 text-white shadow-md'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Extracted Text Content
              </button>
              <button
                onClick={() => setViewerTab('chunks')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  viewerTab === 'chunks'
                    ? 'bg-brand-600 text-white shadow-md'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Document Sections ({viewerChunks.length || viewingDoc.chunk_count})</span>
              </button>
              <button
                onClick={() => setViewerTab('metadata')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  viewerTab === 'metadata'
                    ? 'bg-brand-600 text-white shadow-md'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Document Info & Download
              </button>
            </div>

            {/* Tab Contents */}
            {viewerTab === 'text' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Full Parsed Content Preview</span>
                  <span>Length: {viewingDoc.content ? viewingDoc.content.length : 0} characters</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900 text-slate-200 text-xs font-mono max-h-80 overflow-y-auto whitespace-pre-wrap leading-relaxed border border-slate-800">
                  {viewingDoc.content || `Project Knowledge Base Document: ${viewingDoc.title}\nCategory: ${viewingDoc.category}\nStatus: Ready for Buyer Questions (${viewingDoc.chunk_count} sections).`}
                </div>
              </div>
            )}

            {viewerTab === 'chunks' && (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {viewerChunks.length > 0 ? (
                  viewerChunks.map(chk => (
                    <div key={chk.index} className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-brand-400">Section #{chk.index + 1}</span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-extrabold text-[10px]">
                          Ready for Assistant
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-mono whitespace-pre-wrap leading-relaxed">
                        {chk.content}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                    <BrainCircuit className="w-8 h-8 mx-auto text-brand-500 animate-pulse" />
                    <p className="font-bold">Loaded {viewingDoc.chunk_count} Document Sections</p>
                    <p className="text-[11px] text-slate-500">All sections are ready to answer buyer queries.</p>
                  </div>
                )}
              </div>
            )}

            {viewerTab === 'metadata' && (
              <div className="space-y-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <div className="grid grid-cols-2 gap-3">
                  <div><strong>File Name:</strong> {viewingDoc.filename}</div>
                  <div><strong>File Format:</strong> {viewingDoc.file_type}</div>
                  <div><strong>Category Slot:</strong> {viewingDoc.category || 'brochure'}</div>
                  <div><strong>Indexing Status:</strong> {viewingDoc.status}</div>
                  <div><strong>Chunk Count:</strong> {viewingDoc.chunk_count} Chunks</div>
                  <div><strong>Ingested On:</strong> {new Date(viewingDoc.created_at).toLocaleString()}</div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <a
                href={`${API_BASE_URL}/ai/documents/${viewingDoc.id}/download`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition shadow-lg shadow-brand-500/25 flex items-center gap-2"
              >
                <Upload className="w-4 h-4 rotate-180" />
                <span>Download File (PDF/Text)</span>
              </a>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const docToEdit = viewingDoc;
                    setViewingDoc(null);
                    handleStartEditDocument(docToEdit);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Edit Document</span>
                </button>
                <button
                  onClick={() => setViewingDoc(null)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Close Viewer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline Document Editing Modal */}
      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Edit Project Document</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Update title, category slot, or text content and re-chunk vector store</p>
                </div>
              </div>
              <button
                onClick={() => setEditingDoc(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-bold focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Category Slot *
                </label>
                <select
                  value={editCategory}
                  onChange={e => setEditCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-bold focus:ring-2 focus:ring-purple-500 outline-none"
                >
                  {CATEGORY_SLOTS.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Document Content (Markdown / Text Specs)
                </label>
                <textarea
                  rows={8}
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                  placeholder="Edit text content or specs..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-200 text-xs font-mono focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setEditingDoc(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={executeSaveEditDocument}
                disabled={isUpdating || !editTitle.trim()}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-lg shadow-purple-500/25 flex items-center gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isUpdating ? 'Saving & Re-indexing...' : 'Save & Re-index RAG'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload/Update Confirmation Modal */}
      {uploadConfirmDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            {getDocForCategory(uploadConfirmDoc.category) ? (
              <>
                <div className="flex items-center gap-3 text-amber-500">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Replace Existing Category Document?</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Category Slot: {CATEGORY_SLOTS.find(s => s.id === uploadConfirmDoc.category)?.name || uploadConfirmDoc.category}</p>
                  </div>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span className="font-medium text-slate-400">Existing Document:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400 truncate max-w-[200px]">
                      {getDocForCategory(uploadConfirmDoc.category)?.title}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span className="font-medium text-slate-400">New Document:</span>
                    <span className="font-bold text-brand-600 dark:text-brand-400 truncate max-w-[200px]">
                      {uploadConfirmDoc.title}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  A document already exists for this category slot. Uploading <strong>"{uploadConfirmDoc.title}"</strong> will replace the existing document for <strong>{CATEGORY_SLOTS.find(s => s.id === uploadConfirmDoc.category)?.name || uploadConfirmDoc.category}</strong>. Do you want to proceed and update?
                </p>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    onClick={() => setUploadConfirmDoc(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => executeFileUpload(true)}
                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition shadow-lg shadow-amber-500/25 flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Yes, Replace & Update</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 text-brand-500">
                  <div className="p-3 rounded-2xl bg-brand-500/10 border border-brand-500/20">
                    <Sparkles className="w-6 h-6 text-brand-500" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Confirm Document Upload</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Category Slot: {CATEGORY_SLOTS.find(s => s.id === uploadConfirmDoc.category)?.name || uploadConfirmDoc.category}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Are you sure you want to upload and index <strong>"{uploadConfirmDoc.title}"</strong> into the AI Knowledge Base for <strong>{CATEGORY_SLOTS.find(s => s.id === uploadConfirmDoc.category)?.name || uploadConfirmDoc.category}</strong>?
                </p>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    onClick={() => setUploadConfirmDoc(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => executeFileUpload(false)}
                    className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition shadow-lg shadow-brand-500/25 flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Confirm & Upload</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Delete Document</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Irreversible Action</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to delete <strong>"{deleteConfirmDoc.title}"</strong>? This will permanently remove the document from your sales assistant.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmDoc(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={executeDeleteDocument}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-500/25 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Confirmation Modal */}
      {isClearAllConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Clear All Custom Files?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Irreversible Action</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to clear all custom documents from this workspace? All uploaded files across all 5 slots will be deleted and removed from your sales assistant.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsClearAllConfirmOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setIsClearAllConfirmOpen(false);
                  await handleClearAllDocuments();
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-500/25 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Yes, Clear All Files</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 text-white p-4 sm:p-6 rounded-3xl shadow-xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-brand-500/20 text-brand-400 border border-brand-500/30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-400" />
              Simplified Builder Knowledge Base
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Sub-500ms Q&A Engine
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black mt-2 tracking-tight">AI Knowledge Base & RAG Engine</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Upload and view files across 5 core project categories. Test sub-500ms precise Q&A directly inside your workspace.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 flex-wrap w-full md:w-auto">
          <button
            onClick={() => setIsVoiceModalOpen(true)}
            className="flex-1 md:flex-none justify-center flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition shadow-lg shadow-rose-500/25"
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>Launch Speech-to-Speech</span>
          </button>

          {/* Tab switcher */}
          <div className="flex items-center bg-slate-950 p-1.5 rounded-2xl border border-slate-800 flex-1 md:flex-none justify-center">
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none ${
                activeTab === 'upload'
                  ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Database className="w-4 h-4 shrink-0" />
              <span>5 Categories ({documents.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('test')}
              className={`flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none ${
                activeTab === 'test'
                  ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BrainCircuit className="w-4 h-4 shrink-0" />
              <span>Test Q&A</span>
            </button>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
              : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/20'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          <button onClick={() => setStatusMsg(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeTab === 'upload' ? (
        <div className="space-y-6">
          {/* Builder Control: Public Document Download Permissions */}
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 text-white space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-extrabold flex items-center gap-2 text-white">
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <span>Public Document Download Permissions (Builder Control)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select which project document categories buyers can download directly from the AI chat widget.
                </p>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0 w-fit">
                {allowedDownloadCategories.length} of 5 Enabled for Public
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              {CATEGORY_SLOTS.map(cat => {
                const isEnabled = allowedDownloadCategories.includes(cat.id);
                return (
                  <label
                    key={cat.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition select-none ${
                      isEnabled
                        ? 'bg-slate-800/80 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-950/60 border-slate-800 text-slate-500 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <span className="text-sm">{cat.icon}</span>
                      <span className="text-xs font-extrabold truncate">{cat.name}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={() => toggleCategoryPermission(cat.id)}
                      className="w-4 h-4 rounded border-slate-700 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900 cursor-pointer accent-emerald-500"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Category Slot Completion Progress Bar */}
          <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 text-white space-y-3 shadow-lg">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-brand-400 animate-pulse" />
                <span className="font-extrabold text-white">AI Knowledge Base Completeness</span>
              </div>
              <span className="font-extrabold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                {CATEGORY_SLOTS.filter(cat => !!getDocForCategory(cat.id)).length} of 5 Categories Active (
                {Math.round((CATEGORY_SLOTS.filter(cat => !!getDocForCategory(cat.id)).length / 5) * 100)}%)
              </span>
            </div>
            <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
              <div
                className="bg-gradient-to-r from-brand-600 via-purple-500 to-emerald-400 h-full rounded-full transition-all duration-500 shadow-md"
                style={{
                  width: `${(CATEGORY_SLOTS.filter(cat => !!getDocForCategory(cat.id)).length / 5) * 100}%`
                }}
              />
            </div>
          </div>

          {/* 5 Core Document Categories Cards */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-brand-500 shrink-0" />
                <span>5 Core Project Knowledge Categories</span>
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Click any category slot to view or edit</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {CATEGORY_SLOTS.map(cat => {
                const existingDoc = getDocForCategory(cat.id);
                return (
                  <div
                    key={cat.id}
                    className={`p-5 rounded-3xl border transition flex flex-col justify-between space-y-4 ${
                      existingDoc
                        ? 'bg-white dark:bg-slate-950 border-brand-500/30 dark:border-brand-500/20 shadow-sm hover:border-brand-500'
                        : 'bg-slate-50 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-2xl">{cat.icon}</span>
                        {existingDoc ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                            <FileCheck className="w-3 h-3" /> Indexed
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            Pending
                          </span>
                        )}
                      </div>

                      <h3 className="font-extrabold text-xs text-slate-900 dark:text-white">{cat.name}</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{cat.desc}</p>
                    </div>

                    {existingDoc ? (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">{existingDoc.title}</p>
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>{existingDoc.chunk_count} Chunks</span>
                          <span className="font-semibold text-emerald-500">Active</span>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            onClick={() => handleViewDocumentContent(existingDoc)}
                            className="flex-1 py-1.5 rounded-xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 hover:bg-brand-100 text-[11px] font-bold transition flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            onClick={() => handleStartEditDocument(existingDoc)}
                            className="p-1.5 rounded-xl text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 hover:bg-purple-100 transition"
                            title="Edit Document"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmDoc(existingDoc)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                            title="Delete file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-slate-200/50 dark:border-slate-800/80">
                        <button
                          onClick={() => {
                            setDocCategory(cat.id);
                            setDocTitle(`${cat.name} Document`);
                          }}
                          className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-bold transition flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add File</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Document Upload Section */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white dark:bg-slate-950 rounded-3xl p-6 border border-slate-200 dark:border-slate-800/80 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Upload or Paste Document Content</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Drag & drop files or enter text/Markdown specs into category slots</p>
                </div>
              </div>

              <form onSubmit={handlePreSubmitUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Select Target Category Slot *
                  </label>
                  <select
                    value={docCategory}
                    onChange={e => {
                      setDocCategory(e.target.value);
                      if (!docTitle) setDocTitle(`${e.target.value} Document`);
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold focus:ring-2 focus:ring-brand-500 outline-none"
                  >
                    {CATEGORY_SLOTS.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name} ({c.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Document Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Master Project Brochure 2026"
                    value={docTitle}
                    onChange={e => setDocTitle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>

                {/* Drag and Drop Dropzone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Drag & Drop File (PDF / TXT / DOCX)
                  </label>
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-2xl p-5 text-center transition cursor-pointer ${
                      isDragging
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10 scale-[1.01]'
                        : selectedFile
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="file"
                      id="fileDropInput"
                      accept=".pdf,.txt,.docx"
                      onChange={e => {
                        if (e.target.files && e.target.files[0]) {
                          setSelectedFile(e.target.files[0]);
                          if (!docTitle) setDocTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ""));
                        }
                      }}
                      className="hidden"
                    />
                    <label htmlFor="fileDropInput" className="cursor-pointer space-y-2 block">
                      <Upload className={`w-7 h-7 mx-auto transition ${selectedFile ? 'text-emerald-500' : 'text-slate-400'}`} />
                      {selectedFile ? (
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{selectedFile.name}</p>
                          <p className="text-[10px] text-slate-400">{(selectedFile.size / 1024).toFixed(1)} KB • Ready to Ingest</p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFile(null);
                            }}
                            className="text-[10px] font-bold text-rose-500 hover:underline pt-1"
                          >
                            Remove file
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Drag & drop your document here, or <span className="text-brand-500 underline">browse</span>
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">Supports PDF, Text, and Markdown specs (max 20MB)</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {!selectedFile && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Or Paste Text / Table Content
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Paste text specs or Markdown table content...\n| Unit | BHK | Price (Lakhs) |\n| --- | --- | --- |\n| A-402 | 3 BHK | 125 |"
                      value={docContent}
                      onChange={e => setDocContent(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-brand-500 outline-none resize-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || (!selectedFile && !docContent)}
                  className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload & Ingest with Confirmation</span>
                </button>
              </form>
            </div>

            {/* Active Documents List Table */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-950 rounded-3xl p-6 border border-slate-200 dark:border-slate-800/80 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">Active Knowledge Files</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Indexed for Sub-500ms Retrieval</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {documents.length > 0 && (
                    <button
                      onClick={() => setIsClearAllConfirmOpen(true)}
                      className="px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition"
                      title="Clear all custom files"
                    >
                      Clear All Files
                    </button>
                  )}
                  <button
                    onClick={fetchDocuments}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                    title="Refresh documents list"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search & Category Filter Toolbar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Search files by title..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-brand-500 outline-none"
                />
                <select
                  value={selectedCategoryFilter}
                  onChange={e => setSelectedCategoryFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold focus:ring-2 focus:ring-brand-500 outline-none"
                >
                  <option value="all">All Categories ({documents.length})</option>
                  {CATEGORY_SLOTS.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div className="p-12 text-center text-xs text-slate-400 font-medium">Loading documents...</div>
              ) : documents.length === 0 ? (
                <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                  <FileCode className="w-8 h-8 mx-auto text-slate-400" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">No Custom Files Uploaded</p>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    Default project specs & pricing are automatically active. Upload PDF brochures or text files to customize.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {documents
                    .filter(doc => {
                      const matchesSearch = !searchQuery ||
                        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        doc.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (doc.category || '').toLowerCase().includes(searchQuery.toLowerCase());
                      const matchesCat = selectedCategoryFilter === 'all' ||
                        normalizeCategoryKey(doc.category) === normalizeCategoryKey(selectedCategoryFilter);
                      return matchesSearch && matchesCat;
                    })
                    .map(doc => (
                    <div
                      key={doc.id}
                      className="p-4 rounded-2xl border bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800/80 hover:border-brand-500/40 transition flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-500 shrink-0">
                          {doc.filename.toLowerCase().endsWith('.pdf') ? (
                            <TableIcon className="w-5 h-5" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">{doc.title}</h4>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                              {doc.category || "Brochure"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                            <span>{doc.filename}</span>
                            <span>•</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">{doc.chunk_count} Chunks</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleViewDocumentContent(doc)}
                          className="p-2 rounded-xl text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition"
                          title="View file content"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleStartEditDocument(doc)}
                          className="p-2 rounded-xl text-purple-400 hover:text-purple-500 hover:bg-purple-50 dark:hover:bg-purple-500/10 transition"
                          title="Edit document"
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmDoc(doc)}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                          title="Delete file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* RAG Interactive Q&A Testing Tab */
        <div className="bg-white dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Sub-500ms RAG Q&A Tester</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Test precise answers on project specs, pricing, floor plans, RERA IDs, or bank loans</p>
              </div>
            </div>
          </div>

          <div className="h-[440px] bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 overflow-y-auto space-y-4">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl p-4 text-xs font-medium space-y-3 shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-brand-600 text-white rounded-br-none'
                      : 'bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-none'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                  {/* Cited Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
                        Cited Sources:
                      </span>
                      {msg.sources.map((src, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2 py-0.5 rounded-md bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-500/20 text-[10px] font-bold"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendTestQuery} className="flex gap-3">
            <input
              type="text"
              placeholder="Ask a question about pricing, floor plans, RERA registration, or bank loans..."
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              disabled={isAsking}
              className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-brand-500 outline-none"
            />
            <button
              type="submit"
              disabled={isAsking || !chatInput.trim()}
              className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition shadow-lg shadow-brand-500/25 flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Test Q&A</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
