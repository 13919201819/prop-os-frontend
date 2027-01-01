import React, { useState, useEffect } from 'react';
import {
  Building,
  Plus,
  Trash2,
  Landmark,
  Tag,
  Compass,
  Edit3,
  LayoutGrid,
  List,
  X,
  ArrowLeft,
  FolderOpen,
  MapPin,
  Calendar,
  Layers,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { resolveCdnAssetUrl } from '../../lib/api';
import { Project } from '../../types';
import { ActionFeedbackModal, ActionFeedbackData } from '../ui/ActionFeedbackModal';
import { Reveal } from '../ui/Reveal';

interface ProjectManagerProps {
  onNavigateToEditor?: (proj: Project | null) => void;
  onNavigateToDocuments?: (proj: Project) => void;
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({
  onNavigateToEditor,
  onNavigateToDocuments,
}) => {
  const { activeProject, setActiveProject, projects, deleteProject } = useApp();

  const [viewMode, setViewModeState] = useState<'cards' | 'structured'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_view_mode_projects');
      if (saved === 'cards' || saved === 'structured') return saved;
    }
    return 'cards';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_view_mode_projects');
      if (saved === 'cards' || saved === 'structured') {
        setViewModeState(saved);
      }
    }
  }, []);

  const setViewMode = (mode: 'cards' | 'structured') => {
    setViewModeState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_view_mode_projects', mode);
    }
  };

  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [actionFeedback, setActionFeedback] = useState<ActionFeedbackData | null>(null);

  const handleConfirmDeleteProject = () => {
    if (!deletingProject) return;
    const target = deletingProject;
    deleteProject(target.id);
    setDeletingProject(null);
    setActionFeedback({
      actionType: 'deleted',
      title: 'Project Deleted!',
      subtitle: `"${target.name}" and its linked units have been removed from your workspace.`,
      details: [
        { label: 'Project Name', value: target.name },
        { label: 'Location', value: `${target.location}${target.city ? `, ${target.city}` : ''}` },
        { label: 'RERA ID', value: target.reraId || 'N/A' },
      ],
    });
  };

  const renderModals = () => (
    <>
      {deletingProject && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Project?</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">This removes the project and linked unit inventory.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeletingProject(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">{deletingProject.name}</div>
              <div className="text-slate-500 dark:text-neutral-400">
                {deletingProject.location}{deletingProject.city ? `, ${deletingProject.city}` : ''} • RERA: {deletingProject.reraId || 'N/A'}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
              <button
                type="button"
                onClick={() => setDeletingProject(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-600 dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProject}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal feedback={actionFeedback} onClose={() => setActionFeedback(null)} />
    </>
  );

  if (!activeProject || !activeProject.id || projects.length === 0) {
    return (
      <div className="p-4 sm:p-6 w-full">
        <div className="p-8 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] text-center space-y-4 w-full">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-[#00E5FF]/10 border border-sky-200 dark:border-[#00E5FF]/30 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center mx-auto">
            <Building className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">No Projects Created Yet</h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
            Create your first project (Flats, Bungalows, Shops in a Complex, or Plots), review its details, and manage project documents separately.
          </p>
          {onNavigateToEditor && (
            <button
              onClick={() => onNavigateToEditor(null)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Your First Project
            </button>
          )}
        </div>
        {renderModals()}
      </div>
    );
  }

  const renderViewToggle = () => (
    <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
      <button
        type="button"
        onClick={() => setViewMode('cards')}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
          viewMode === 'cards'
            ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
            : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <LayoutGrid className="w-3.5 h-3.5" /> Catalogue
      </button>
      <button
        type="button"
        onClick={() => setViewMode('structured')}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
          viewMode === 'structured'
            ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
            : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <List className="w-3.5 h-3.5" /> Project Preview
      </button>
    </div>
  );

  // ---------------------------------------------------------------------------
  // 1. PROJECT CATALOGUE CARDS VIEW
  // ---------------------------------------------------------------------------
  if (viewMode === 'cards') {
    return (
      <div className="p-4 sm:p-6 w-full space-y-6 max-w-full overflow-hidden transition-colors">
        <Reveal variant="down" className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Building className="w-4 h-4 text-sky-600 dark:text-[#00E5FF] shrink-0" />
              <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
                PROJECT CATALOGUE
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Real Estate Projects ({projects.length})
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Preview entered project specifications or jump directly to a project’s uploaded documents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {renderViewToggle()}
            {onNavigateToEditor && (
              <button
                type="button"
                onClick={() => onNavigateToEditor(null)}
                className="px-4 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Launch New Project
              </button>
            )}
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj, idx) => {
            const isCurrent = activeProject?.id === proj.id;
            const docsCount = proj.documents?.length || 0;
            return (
              <Reveal
                key={proj.id}
                variant="scale"
                delay={(idx % 6) * 80}
                className={`relative rounded-[16px] bg-white dark:bg-[#0A0A0A] border p-4 sm:p-6 flex flex-col justify-between space-y-4 shadow-sm transition hover:border-sky-400 dark:hover:border-[#00E5FF]/60 ${
                  isCurrent
                    ? 'border-sky-500 dark:border-[#00E5FF] ring-1 ring-sky-500/20 dark:ring-[#00E5FF]/20'
                    : 'border-slate-200 dark:border-[#1F1F22]'
                }`}
              >
                {isCurrent && (
                  <span className="absolute top-0 right-0 px-3 py-1 rounded-bl-xl rounded-tr-[15px] bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-[10px] font-extrabold uppercase tracking-wider">
                    CURRENTLY ACTIVE
                  </span>
                )}

                <div className="space-y-4">
                  {proj.galleryImages && proj.galleryImages.length > 0 && (
                    <div className="h-32 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-[#1F1F22] bg-slate-100 dark:bg-black">
                      <img
                        src={resolveCdnAssetUrl(proj.galleryImages[0])}
                        alt={proj.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="pr-24">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{proj.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                      {proj.propertyType || 'Real Estate Development'}
                      {proj.tagline ? ` • ${proj.tagline}` : ''}
                    </p>
                  </div>

                  <div className="space-y-2.5 text-xs border-t border-slate-100 dark:border-[#1F1F22] pt-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-slate-400 dark:text-neutral-500 shrink-0">RERA ID:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-white text-right break-all">
                        {proj.reraId || 'Pending'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400 dark:text-neutral-500 shrink-0">Location:</span>
                      <span className="font-semibold text-slate-800 dark:text-neutral-200 text-right truncate">
                        {proj.location || '—'}{proj.city ? `, ${proj.city}` : ''}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400 dark:text-neutral-500 shrink-0">Status:</span>
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30">
                        {proj.status || 'Under Construction'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400 dark:text-neutral-500 shrink-0">Price Range:</span>
                      <span className="font-bold text-slate-900 dark:text-white watt-mono">
                        {proj.priceRange || `₹${proj.minPriceLakhs || 0}L – ₹${proj.maxPriceLakhs || 0}L`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400 dark:text-neutral-500 shrink-0">Documents:</span>
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-sky-50 dark:bg-[#082F49] text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30">
                        {docsCount} / 5 PDFs
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1F1F22]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProject(proj);
                      setViewMode('structured');
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> View Details
                  </button>
                  {onNavigateToDocuments && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProject(proj);
                        onNavigateToDocuments(proj);
                      }}
                      title="Open Documents for this Project"
                      className="py-2 px-3 rounded-xl bg-emerald-50 dark:bg-[#052E16] border border-emerald-200 dark:border-[#32D74B]/30 text-emerald-700 dark:text-[#32D74B] text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                    >
                      <FolderOpen className="w-3.5 h-3.5" /> Docs ({docsCount})
                    </button>
                  )}
                  {onNavigateToEditor && (
                    <button
                      type="button"
                      onClick={() => onNavigateToEditor(proj)}
                      title="Edit Project Details"
                      className="p-2 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] hover:border-sky-500 dark:hover:border-[#00E5FF] text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeletingProject(proj)}
                    title="Delete Project"
                    className="p-2 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-[#FF453A] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>

        {renderModals()}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. COMPLETE PROJECT DETAILS PREVIEW (Separated cleanly from Documents!)
  // ---------------------------------------------------------------------------
  const chars = activeProject.characteristics || {};
  const docsCount = activeProject.documents?.length || 0;
  const priceSummary =
    activeProject.priceRange ||
    (activeProject.minPriceLakhs || activeProject.maxPriceLakhs
      ? `₹${activeProject.minPriceLakhs || 0}L – ₹${activeProject.maxPriceLakhs || 0}L`
      : 'Not specified');

  return (
    <div className="p-4 sm:p-6 w-full space-y-6 max-w-full overflow-hidden transition-colors">
      {/* Project Header Banner */}
      <Reveal variant="down" className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-neutral-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" /> Back to Catalogue
            </button>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30">
              {activeProject.propertyType || 'Real Estate Project'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30">
              {activeProject.status || 'Under Construction'}
            </span>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white truncate">
              {activeProject.name}
            </h1>
            {activeProject.tagline && (
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">{activeProject.tagline}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {renderViewToggle()}
          {onNavigateToDocuments && (
            <button
              type="button"
              onClick={() => onNavigateToDocuments(activeProject)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <FolderOpen className="w-3.5 h-3.5" /> Project Documents ({docsCount}/5)
            </button>
          )}
          {onNavigateToEditor && (
            <>
              <button
                type="button"
                onClick={() => onNavigateToEditor(activeProject)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-800 dark:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" /> Edit Project
              </button>
              <button
                type="button"
                onClick={() => onNavigateToEditor(null)}
                className="px-3.5 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Project
              </button>
            </>
          )}
        </div>
      </Reveal>

      {/* Preview of All Entered Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (7 cols): Identity, Location, Specifications & Characteristics */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Core Project Identity & Location */}
          <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Project Overview &amp; Regulatory</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Project Name</span>
                <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">{activeProject.name}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Property Category</span>
                <span className="font-semibold text-sky-600 dark:text-[#00E5FF] mt-0.5 block">
                  {activeProject.propertyType || 'Flats / Apartments'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Locality &amp; City</span>
                <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                  {activeProject.location || '—'}{activeProject.city ? `, ${activeProject.city}` : ''}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">RERA Registration ID</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white mt-0.5 block break-all">
                  {activeProject.reraId || 'Not entered'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Construction Status</span>
                <span className="font-semibold text-emerald-600 dark:text-[#32D74B] mt-0.5 block">
                  {activeProject.status || 'Under Construction'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Possession Date
                </span>
                <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                  {activeProject.possessionDate || 'Not set'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Property Characteristics & Specifications */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Property Characteristics &amp; Specs</h2>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1.5">Unit Configurations</span>
                {chars.unitTypes && chars.unitTypes.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {chars.unitTypes.map((cfg, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30 font-semibold"
                      >
                        {cfg}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-slate-400 italic">No unit configurations selected</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Blocks / Towers / Floors</span>
                  <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                    {chars.totalFloorsOrBlocks || 'Not specified'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Carpet / Plot Area Range</span>
                  <span className="font-semibold text-slate-900 dark:text-white watt-mono mt-0.5 block">
                    {chars.areaRangeSqFt || 'Not specified'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Handover / Furnishing Spec</span>
                  <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                    {chars.furnishingStatus || 'Not specified'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Parking &amp; Frontage</span>
                  <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                    {chars.parkingDetails || 'Not specified'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1.5">Facing Options</span>
                {chars.facingOptions && chars.facingOptions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {chars.facingOptions.map((face, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30 font-semibold"
                      >
                        {face}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-slate-400 italic">No facing options specified</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right (5 cols): Pricing, Inventory, Amenities, Banks & Documents Link */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card 3: Pricing & Inventory Summary */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Pricing &amp; Unit Summary</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2 p-3.5 rounded-xl bg-sky-50/60 dark:bg-[#00E5FF]/5 border border-sky-200 dark:border-[#00E5FF]/20">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Price Range</span>
                <span className="text-lg font-bold text-sky-700 dark:text-[#00E5FF] watt-mono mt-0.5 block">
                  {priceSummary}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Units</span>
                <span className="text-base font-bold text-slate-900 dark:text-white watt-mono mt-0.5 block">
                  {activeProject.totalUnits ?? 0}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Available Units</span>
                <span className="text-base font-bold text-emerald-600 dark:text-[#32D74B] watt-mono mt-0.5 block">
                  {activeProject.availableUnits ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Amenities & Loan Banks */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-500 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Amenities &amp; Loan Banks</h3>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Complex Amenities</span>
              {activeProject.amenities && activeProject.amenities.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activeProject.amenities.map((amenity, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-[11px] font-semibold text-slate-700 dark:text-neutral-300 flex items-center gap-1"
                    >
                      <Tag className="w-3 h-3 text-emerald-500 shrink-0" /> {amenity}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-400 italic">No amenities added yet</span>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[#1F1F22]">
              <div className="flex items-center gap-2 mb-1.5">
                <Landmark className="w-4 h-4 text-emerald-500 shrink-0" />
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Approved Loan Banks</h4>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(activeProject.banks?.length
                  ? activeProject.banks
                  : ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank']
                ).map((bank, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-[11px] font-semibold text-slate-700 dark:text-neutral-300"
                  >
                    🏦 {bank}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Card 5: Dedicated Link to This Project's Documents */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-sky-50 to-emerald-50/40 dark:from-[#041418] dark:to-[#04180C] border border-sky-200 dark:border-[#00E5FF]/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-sky-600 dark:text-[#00E5FF]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Documents for {activeProject.name}
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white dark:bg-black text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30">
                {docsCount} / 5 PDFs
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
              Manage brochures, pricing sheets, floor plans, RERA approvals, and payment schedules in the separate Project Documents section.
            </p>
            {onNavigateToDocuments && (
              <button
                type="button"
                onClick={() => onNavigateToDocuments(activeProject)}
                className="w-full py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
              >
                <CheckCircle2 className="w-4 h-4" /> Open Project Documents
              </button>
            )}
          </div>
        </div>
      </div>

      {renderModals()}
    </div>
  );
};
