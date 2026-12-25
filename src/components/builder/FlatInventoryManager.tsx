import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Maximize2,
  AlertCircle,
  ImageIcon,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService, resolveCdnAssetUrl } from '../../lib/api';
import { Flat, FlatConfig, FlatStatus } from '../../types';
import { ActionFeedbackModal, ActionFeedbackData, dispatchCrudToast } from '../ui/ActionFeedbackModal';

const MAX_BULK_SHEET_BYTES = 5 * 1024 * 1024; // 5 MB max

const SAMPLE_INVENTORY_CSV = [
  'Unit Number,Tower / Complex / Block,Floor,Config / Unit Type,Area Sq Ft,Price Lakhs,Facing,Balconies,Parking Spots,View / Frontage,Status',
  'A-101,Tower A,1,2 BHK Flat,1180,82,East,2,1,Garden View,Available',
  'B-04,Emerald Bungalows,0,4 BHK Bungalow,2850,245,North-East,2,2,Park Facing,Available',
  'T-12,Sunrise Tenements,0,3 BHK Tenement,1720,118,East,1,1,Main Lane,Available',
  'S-05,Skyline Complex,0,Ground Floor Shop,520,74,Main Road Facing,0,1,High Street Frontage,Reserved',
  'O-302,Commerce Wing,3,Office Suite,980,95,North,0,1,Cityscape,Available',
].join('\n');

const UNIT_CONFIG_OPTIONS = [
  '1 BHK',
  '2 BHK',
  '3 BHK',
  '4 BHK',
  'Penthouse',
  'Duplex',
  '3 BHK Bungalow',
  '4 BHK Bungalow',
  '5 BHK Villa',
  'Twin Bungalow',
  'Tenement / Row House',
  'Ground Floor Shop',
  'First Floor Shop',
  'Double-Height Retail',
  'Showroom',
  'Office Suite',
  'Commercial Complex Unit',
  'Residential Plot',
  'Commercial Plot',
];

const DEFAULT_SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&q=80&w=800'
];

export const FlatInventoryManager: React.FC = () => {
  const { flats, addFlat, bulkUploadFlats, updateFlat, deleteFlat, activeProject, activeTenant } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [configFilter, setConfigFilter] = useState<string>('ALL');
  const [towerFilter, setTowerFilter] = useState<string>('ALL');

  // Active photo index per card
  const [activePhotoIndices, setActivePhotoIndices] = useState<Record<string, number>>({});

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [showBulkSuccessPopup, setShowBulkSuccessPopup] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkResult, setBulkResult] = useState<{
    uploaded_count: number;
    inserted_count: number;
    updated_count: number;
    skipped_count: number;
    errors: { row: number; unit: string; reason: string }[];
  } | null>(null);
  const [editingFlat, setEditingFlat] = useState<Flat | null>(null);
  const [deletingFlatId, setDeletingFlatId] = useState<string | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    flat: Flat;
    fromStatus: FlatStatus;
    toStatus: FlatStatus;
  } | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null);
  const [unitActionFeedback, setUnitActionFeedback] = useState<ActionFeedbackData | null>(null);

  // New photo input for modal
  const [newPhotoUrlInput, setNewPhotoUrlInput] = useState('');

  // Form State for Add / Edit
  const [formData, setFormData] = useState<Partial<Flat>>({
    unitNumber: '',
    tower: 'Tower A - Solitaire',
    config: '3 BHK',
    floor: 5,
    areaSqFt: 1500,
    priceLakhs: 110,
    facing: 'East',
    balconies: 2,
    parkingSpots: 1,
    view: 'Garden View',
    possessionDate: 'Dec 2028',
    status: 'Available',
    images: []
  });

  const projectFlats =
    activeProject?.id && activeProject.id !== 'none'
      ? flats.filter(f => !f.projectId || f.projectId === activeProject.id)
      : flats;

  const towers = Array.from(new Set(projectFlats.map(f => f.tower)));
  const configs = Array.from(new Set(projectFlats.map(f => f.config)));

  const filteredFlats = projectFlats.filter(f => {
    const matchesSearch =
      f.unitNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.tower.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.config.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
    const matchesConfig = configFilter === 'ALL' || f.config === configFilter;
    const matchesTower = towerFilter === 'ALL' || f.tower === towerFilter;

    return matchesSearch && matchesStatus && matchesConfig && matchesTower;
  });

  const handlePrevPhoto = (flatId: string, total: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setActivePhotoIndices(prev => {
      const curr = prev[flatId] || 0;
      return { ...prev, [flatId]: (curr - 1 + total) % total };
    });
  };

  const handleNextPhoto = (flatId: string, total: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setActivePhotoIndices(prev => {
      const curr = prev[flatId] || 0;
      return { ...prev, [flatId]: (curr + 1) % total };
    });
  };

  const openAddModal = () => {
    setFormData({
      unitNumber: `A-${Math.floor(Math.random() * 900) + 100}`,
      tower: towers[0] || 'Tower A - Solitaire',
      config: '3 BHK',
      floor: 8,
      areaSqFt: 1650,
      priceLakhs: 125,
      facing: 'East',
      balconies: 2,
      parkingSpots: 1,
      view: 'Garden View',
      possessionDate: 'Dec 2028',
      status: 'Available',
      images: [
        DEFAULT_SAMPLE_PHOTOS[0],
        DEFAULT_SAMPLE_PHOTOS[1],
        DEFAULT_SAMPLE_PHOTOS[2]
      ]
    });
    setNewPhotoUrlInput('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (flat: Flat) => {
    setEditingFlat(flat);
    setFormData({
      ...flat,
      images: flat.images && flat.images.length > 0 ? [...flat.images] : [flat.floorPlanUrl || DEFAULT_SAMPLE_PHOTOS[0]]
    });
    setNewPhotoUrlInput('');
  };

  const handleAddPhotoToForm = () => {
    if (!newPhotoUrlInput.trim()) return;
    const currentImages = formData.images || [];
    if (currentImages.length >= 5) {
      alert('Maximum 5 photos allowed per unit.');
      return;
    }
    setFormData(prev => ({
      ...prev,
      images: [...(prev.images || []), newPhotoUrlInput.trim()]
    }));
    setNewPhotoUrlInput('');
  };

  const handleRemovePhotoFromForm = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: (prev.images || []).filter((_, idx) => idx !== index)
    }));
  };

  const handleSaveFlat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.unitNumber || !formData.priceLakhs) return;

    if (editingFlat) {
      updateFlat(editingFlat.id, formData);
      setEditingFlat(null);
      setUnitActionFeedback({
        actionType: 'updated',
        title: 'Inventory Unit Updated!',
        subtitle: `Changes for unit "${formData.unitNumber}" have been saved.`,
        details: [
          { label: 'Unit No.', value: String(formData.unitNumber) },
          { label: 'Block / Tower', value: String(formData.tower || 'Main') },
          { label: 'Config', value: String(formData.config || '—') },
          { label: 'Price', value: `₹${formData.priceLakhs} Lakhs` },
        ],
      });
    } else {
      addFlat(formData);
      setIsAddModalOpen(false);
      setUnitActionFeedback({
        actionType: 'created',
        title: 'Inventory Unit Added!',
        subtitle: `New unit "${formData.unitNumber}" is now available in your inventory grid.`,
        details: [
          { label: 'Unit No.', value: String(formData.unitNumber) },
          { label: 'Block / Tower', value: String(formData.tower || 'Main') },
          { label: 'Config', value: String(formData.config || '—') },
          { label: 'Price', value: `₹${formData.priceLakhs} Lakhs` },
        ],
      });
    }
  };

  const handleDeleteConfirm = () => {
    if (deletingFlatId) {
      const targetFlat = flats.find(f => f.id === deletingFlatId);
      deleteFlat(deletingFlatId);
      setDeletingFlatId(null);
      setUnitActionFeedback({
        actionType: 'deleted',
        title: 'Inventory Unit Deleted!',
        subtitle: `Unit "${targetFlat?.unitNumber || deletingFlatId}" has been removed from inventory.`,
        details: targetFlat
          ? [
              { label: 'Unit No.', value: targetFlat.unitNumber },
              { label: 'Tower / Block', value: targetFlat.tower },
              { label: 'Config', value: targetFlat.config },
            ]
          : undefined,
      });
    }
  };

  const requestStatusChange = (flat: Flat, toStatus: FlatStatus) => {
    if (toStatus === flat.status) return;
    setStatusUpdateError(null);
    setPendingStatusChange({ flat, fromStatus: flat.status, toStatus });
  };

  const confirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    setIsUpdatingStatus(true);
    setStatusUpdateError(null);
    try {
      const targetChange = pendingStatusChange;
      await updateFlat(targetChange.flat.id, { status: targetChange.toStatus });
      setPendingStatusChange(null);
      setUnitActionFeedback({
        actionType: 'updated',
        title: 'Unit Status Updated!',
        subtitle: `Status for "${targetChange.flat.unitNumber}" has been persisted in the database.`,
        details: [
          { label: 'Unit No.', value: targetChange.flat.unitNumber },
          { label: 'Previous Status', value: targetChange.fromStatus },
          { label: 'New Status', value: targetChange.toStatus },
        ],
      });
    } catch (err: any) {
      setStatusUpdateError(err?.message || 'Failed to update status in database. Please retry.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const openBulkModal = () => {
    setBulkFile(null);
    setBulkError(null);
    setBulkResult(null);
    setShowBulkSuccessPopup(false);
    setIsBulkModalOpen(true);
  };

  const handleBulkFileChange = (file: File | null) => {
    setBulkError(null);
    setBulkResult(null);
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['csv', 'xlsx', 'xlsm'].includes(ext)) {
      setBulkError('Unsupported format. Please select an Excel (.xlsx) or CSV (.csv) file.');
      return;
    }
    if (file.size > MAX_BULK_SHEET_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setBulkError(`"${file.name}" (${sizeMb} MB) exceeds the 5 MB upload limit.`);
      return;
    }
    setBulkFile(file);
  };

  const handleBulkUploadSubmit = async () => {
    if (!bulkFile) {
      setBulkError('Please attach a .csv or .xlsx inventory sheet first.');
      return;
    }
    setIsBulkUploading(true);
    setBulkError(null);
    setBulkResult(null);
    try {
      const result = await bulkUploadFlats(bulkFile);
      setBulkResult(result);
      setBulkFile(null);
      setIsBulkModalOpen(false);
      setShowBulkSuccessPopup(true);
    } catch (err: any) {
      setBulkError(err?.message || 'Bulk upload failed. Please check the file columns and retry.');
    } finally {
      setIsBulkUploading(false);
    }
  };

  const handleDownloadTemplate = async (format: 'xlsx' | 'csv') => {
    const url = apiService.getBulkFlatsTemplateUrl(format);
    try {
      const resp = await fetch(url);
      if (resp.ok) {
        const blob = await resp.blob();
        const dlUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = dlUrl;
        link.download = `unit_inventory_template.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(dlUrl);
        return;
      }
    } catch {
      // Fallback to inline CSV if offline
    }
    if (format === 'csv') {
      const blob = new Blob([SAMPLE_INVENTORY_CSV], { type: 'text/csv;charset=utf-8;' });
      const dlUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = dlUrl;
      link.download = 'unit_inventory_template.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(dlUrl);
    } else {
      setBulkError('Could not download Excel template from backend server.');
    }
  };

  return (
    <div className="p-4 md:p-6 w-full space-y-6 animate-in fade-in transition-colors">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-brand-500" />
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Real Estate Unit Inventory Management
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            Unit Inventory & Availability Grid
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Manage Flats, Bungalows, Tenements, Shops &amp; Complex units (photos, pricing, availability &amp; bulk Excel/CSV import) for {activeProject.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openBulkModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-800 dark:text-[#00E5FF] font-bold text-xs transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
            Bulk Upload (Excel / CSV)
          </button>

          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-lg shadow-brand-500/25 transition shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add New Unit
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by unit no (e.g. A-804, B-04, S-05), block/complex, or type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Dropdowns & Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={towerFilter}
            onChange={(e) => setTowerFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
          >
            <option value="ALL">All Towers / Blocks</option>
            {towers.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            value={configFilter}
            onChange={(e) => setConfigFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
          >
            <option value="ALL">All Unit Types</option>
            {configs.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {(['ALL', 'Available', 'Reserved', 'Sold'] as const).map(st => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  statusFilter === st
                    ? st === 'Available' ? 'bg-emerald-600 text-white shadow' :
                      st === 'Reserved' ? 'bg-amber-600 text-white shadow' :
                      st === 'Sold' ? 'bg-rose-600 text-white shadow' :
                      'bg-slate-900 dark:bg-slate-800 text-white shadow'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

        </div>

      </div>

      {/* Grid of Flat Photo Cards (Matching Screenshot Design) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredFlats.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] text-slate-500 dark:text-slate-400 space-y-3">
            <Building2 className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-bold text-sm text-slate-800 dark:text-white">No units found matching your search filters.</p>
            <p className="text-xs">Try clearing filters, adding a single unit, or bulk importing an Excel / CSV sheet.</p>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={openBulkModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                Bulk Upload Excel / CSV
              </button>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Single Unit
              </button>
            </div>
          </div>
        ) : (
          filteredFlats.map(flat => {
            const flatPhotos = (flat.images && flat.images.length > 0) ? flat.images : [flat.floorPlanUrl || DEFAULT_SAMPLE_PHOTOS[0]];
            const photoIdx = activePhotoIndices[flat.id] || 0;
            const currentPhoto = flatPhotos[photoIdx % flatPhotos.length];

            return (
              <div
                key={flat.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden hover:border-brand-500/50 transition flex flex-col justify-between group"
              >
                {/* Photo Top Header with Overlay Badges */}
                <div className="relative h-48 w-full bg-slate-950 overflow-hidden">
                  <img
                    src={currentPhoto}
                    alt={`${flat.unitNumber} preview`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Overlay Gradient for readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/40 pointer-events-none" />

                  {/* Config Pill (Top Right) */}
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md text-white font-extrabold text-xs shadow-md border border-white/10">
                    {flat.config}
                  </div>

                  {/* Status Pill (Top Left) */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold shadow-md border ${
                      flat.status === 'Available' ? 'bg-emerald-500/90 text-white border-emerald-400/30' :
                      flat.status === 'Reserved' ? 'bg-amber-500/90 text-white border-amber-400/30' :
                      'bg-rose-500/90 text-white border-rose-400/30'
                    }`}>
                      {flat.status}
                    </span>
                  </div>

                  {/* Photo Navigation Arrows & Indicators (if > 1 photo) */}
                  {flatPhotos.length > 1 && (
                    <>
                      <button
                        onClick={(e) => handlePrevPhoto(flat.id, flatPhotos.length, e)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-slate-900/70 text-white hover:bg-slate-900 transition opacity-0 group-hover:opacity-100"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => handleNextPhoto(flat.id, flatPhotos.length, e)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-slate-900/70 text-white hover:bg-slate-900 transition opacity-0 group-hover:opacity-100"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      {/* Photo Dots */}
                      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                        {flatPhotos.map((_, pIndex) => (
                          <span
                            key={pIndex}
                            className={`h-1.5 rounded-full transition-all ${
                              pIndex === photoIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Main Card Content (Exact Match to User Screenshot) */}
                <div className="p-5 space-y-4">
                  {/* Unit Number & Price Row */}
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                      {flat.unitNumber}
                    </h2>
                    <span className="text-xl font-extrabold text-brand-600 dark:text-brand-400">
                      ₹{flat.priceLakhs} Lakhs
                    </span>
                  </div>

                  {/* Subtitle Details Line */}
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {flat.tower} • {flat.floor === 0 ? 'Ground / Plot' : `Floor ${flat.floor}`} • {flat.areaSqFt} sq.ft
                  </p>

                  {/* View & Facing Metadata Row */}
                  <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <span className="text-slate-600 dark:text-slate-300">
                      View: <strong className="font-extrabold text-slate-900 dark:text-white">{flat.view}</strong>
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      Facing: <strong className="font-extrabold text-slate-900 dark:text-white">{flat.facing}</strong>
                    </span>
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <select
                    value={flat.status}
                    onChange={(e) => requestStatusChange(flat, e.target.value as FlatStatus)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <option value="Available">Available</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Sold">Sold</option>
                  </select>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(flat)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-brand-400 hover:bg-slate-800 transition"
                      title="Edit Unit Details & Photos"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingFlatId(flat.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                      title="Delete Unit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Flat Modal with Max 5 Photo Manager */}
      {(isAddModalOpen || editingFlat) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="w-full max-w-xl p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-500" />
                {editingFlat ? `Edit Unit (${editingFlat.unitNumber})` : 'Add New Inventory Unit'}
              </h3>
              <button
                onClick={() => { setIsAddModalOpen(false); setEditingFlat(null); }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFlat} className="space-y-4">
              
              {/* Photo Manager (Max 5 Photos) */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-brand-500" /> Unit Photos (Max 5 Photos)
                  </span>
                  <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400">
                    {(formData.images || []).length} / 5 Photos Attached
                  </span>
                </div>

                {/* Photo Previews */}
                <div className="grid grid-cols-5 gap-2">
                  {(formData.images || []).map((imgUrl, i) => (
                    <div key={i} className="relative h-16 rounded-xl overflow-hidden group border border-slate-700 bg-slate-950">
                      <img src={resolveCdnAssetUrl(imgUrl)} alt={`Thumb ${i}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemovePhotoFromForm(i)}
                        className="absolute top-1 right-1 p-0.5 rounded-md bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition shadow"
                        title="Remove Photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {(formData.images || []).length < 5 && (
                    <div className="h-16 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 flex flex-col items-center justify-center text-slate-500 text-[10px] p-1 text-center">
                      <Plus className="w-4 h-4 mb-0.5" />
                      <span>Slot {(formData.images || []).length + 1}</span>
                    </div>
                  )}
                </div>

                {/* Add Photo File Upload (DB + CDN) or URL Input */}
                {(formData.images || []).length < 5 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <label className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition cursor-pointer flex items-center gap-1.5 shrink-0">
                        <UploadCloud className="w-3.5 h-3.5" />
                        Upload Unit Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > 5 * 1024 * 1024) {
                              alert('Unit photo must be under 5 MB.');
                              return;
                            }
                            try {
                              const res = editingFlat?.id
                                ? await apiService.uploadFlatPhoto(editingFlat.id, file, activeTenant?.id)
                                : await apiService.uploadImage(file, 'flat_photo', activeProject?.id, activeTenant?.id);
                              const rawUrl = res?.cdn_url || res?.image_url || res?.photo_url || res?.url || '';
                              if (rawUrl) {
                                const finalUrl = resolveCdnAssetUrl(rawUrl);
                                setFormData(prev => ({
                                  ...prev,
                                  images: [...(prev.images || []).slice(0, 4), finalUrl],
                                }));
                              } else {
                                alert('Image upload failed to return a CDN URL.');
                              }
                            } catch (err) {
                              console.error('Unit image upload failed:', err);
                              alert('Failed to upload image to database.');
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <label className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-500 transition cursor-pointer flex items-center gap-1.5 shrink-0">
                        <UploadCloud className="w-3.5 h-3.5" />
                        Upload Floor Plan
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > 5 * 1024 * 1024) {
                              alert('Floor plan image must be under 5 MB.');
                              return;
                            }
                            try {
                              const res = editingFlat?.id
                                ? await apiService.uploadFlatFloorPlan(editingFlat.id, file, activeTenant?.id)
                                : await apiService.uploadImage(file, 'flat_floorplan', activeProject?.id, activeTenant?.id);
                              const fpUrl = res?.floor_plan_url || res?.cdn_url || res?.image_url || '';
                              if (fpUrl) {
                                setFormData(prev => ({
                                  ...prev,
                                  floorPlanUrl: resolveCdnAssetUrl(fpUrl),
                                }));
                              }
                            } catch (err) {
                              console.error('Floor plan upload failed:', err);
                              alert('Failed to upload floor plan image to database.');
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <input
                        type="url"
                        placeholder="Or paste image URL..."
                        value={newPhotoUrlInput}
                        onChange={(e) => setNewPhotoUrlInput(e.target.value)}
                        className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddPhotoToForm}
                        className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-500 transition shrink-0"
                      >
                        + Add URL
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Input Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Unit / Plot / Shop No</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A-804, B-04, S-05"
                    value={formData.unitNumber || ''}
                    onChange={(e) => setFormData({ ...formData, unitNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Tower / Complex / Block</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tower A, Bungalow Sector, Complex Wing"
                    value={formData.tower || ''}
                    onChange={(e) => setFormData({ ...formData, tower: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Unit Type / Config</label>
                  <input
                    type="text"
                    list="unit-config-presets"
                    required
                    placeholder="e.g. 3 BHK, 4 BHK Bungalow, Tenement, Shop..."
                    value={formData.config || ''}
                    onChange={(e) => setFormData({ ...formData, config: e.target.value as FlatConfig })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <datalist id="unit-config-presets">
                    {Array.from(
                      new Set([
                        ...(activeProject?.characteristics?.unitTypes || []),
                        ...UNIT_CONFIG_OPTIONS,
                      ])
                    ).map(opt => (
                      <option key={opt} value={opt} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Price (₹ Lakhs)</label>
                  <input
                    type="number"
                    required
                    step="0.1"
                    placeholder="e.g. 128.5"
                    value={formData.priceLakhs || ''}
                    onChange={(e) => setFormData({ ...formData, priceLakhs: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Floor (0 = Ground / Plot)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 0 or 8"
                    value={formData.floor ?? 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setFormData({ ...formData, floor: Number.isNaN(val) ? 0 : Math.max(0, val) });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Super Area (sq.ft)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 1850"
                    value={formData.areaSqFt || 1000}
                    onChange={(e) => setFormData({ ...formData, areaSqFt: parseInt(e.target.value) || 1000 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Facing</label>
                  <select
                    value={formData.facing || 'East'}
                    onChange={(e) => setFormData({ ...formData, facing: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="East">East</option>
                    <option value="North-East">North-East</option>
                    <option value="West">West</option>
                    <option value="North">North</option>
                    <option value="South">South</option>
                    <option value="Main Road Facing">Main Road Facing</option>
                    <option value="Corner Unit">Corner Unit</option>
                    <option value="Park / Garden Facing">Park / Garden Facing</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">View / Frontage</label>
                  <select
                    value={formData.view || 'Garden View'}
                    onChange={(e) => setFormData({ ...formData, view: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="Garden View">Garden View</option>
                    <option value="Clubhouse View">Clubhouse View</option>
                    <option value="Pool View">Pool View</option>
                    <option value="Cityscape">Cityscape</option>
                    <option value="High Street Frontage">High Street Frontage</option>
                    <option value="Park Facing">Park Facing</option>
                    <option value="Main Lane">Main Lane</option>
                  </select>
                </div>

              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setEditingFlat(null); }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-500 transition shadow-lg shadow-brand-500/25"
                >
                  {editingFlat ? 'Save Changes' : 'Create Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal (Excel / CSV) */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-2xl overflow-hidden text-slate-900 dark:text-white">
            <div className="p-5 border-b border-slate-200 dark:border-[#1F1F22] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Bulk Upload Units (Excel / CSV)</h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Import Flats, Bungalows, Tenements, Shops or Complex units for{' '}
                    <strong>{activeProject?.name || 'Active Project'}</strong>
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
                    Columns: <span className="font-semibold text-sky-600 dark:text-[#00E5FF]">Unit Number*</span>,{' '}
                    <span className="font-semibold text-sky-600 dark:text-[#00E5FF]">Price Lakhs*</span>, Tower / Complex / Block, Floor (0 for Ground), Config / Unit Type (Flat, Bungalow, Tenement, Shop, Office), Area Sq Ft, Facing, Balconies, Parking Spots, View / Frontage, Status
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadTemplate('xlsx')}
                    className="px-3.5 py-2 rounded-lg bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Excel (.xlsx) Template
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadTemplate('csv')}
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
                  {bulkFile ? bulkFile.name : 'Click to Choose Excel (.xlsx) or CSV (.csv) Sheet'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                  {bulkFile
                    ? `${(bulkFile.size / 1024).toFixed(1)} KB • Ready to import`
                    : 'Supports .xlsx, .xlsm, .csv (Max 5 MB) • Updates matching existing units cleanly'}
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

              {bulkResult && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-[#05180B] border border-emerald-200 dark:border-[#32D74B]/40 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-[#32D74B] font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Bulk Import Complete — {bulkResult.uploaded_count} unit(s) processed</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="p-2 rounded-lg bg-white dark:bg-black border border-emerald-100 dark:border-[#1F1F22]">
                      <div className="text-base font-bold watt-mono text-emerald-600 dark:text-[#32D74B]">
                        {bulkResult.inserted_count}
                      </div>
                      <div className="text-[10px] text-slate-500 uppercase">Inserted</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-black border border-emerald-100 dark:border-[#1F1F22]">
                      <div className="text-base font-bold watt-mono text-sky-600 dark:text-[#00E5FF]">
                        {bulkResult.updated_count}
                      </div>
                      <div className="text-[10px] text-slate-500 uppercase">Updated</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-black border border-emerald-100 dark:border-[#1F1F22]">
                      <div className="text-base font-bold watt-mono text-amber-600 dark:text-amber-400">
                        {bulkResult.skipped_count}
                      </div>
                      <div className="text-[10px] text-slate-500 uppercase">Skipped</div>
                    </div>
                  </div>
                  {bulkResult.errors.length > 0 && (
                    <div className="max-h-28 overflow-y-auto pt-1 space-y-1 text-[11px] text-amber-700 dark:text-amber-300">
                      {bulkResult.errors.map((errItem, idx) => (
                        <div key={idx}>
                          Row {errItem.row} ({errItem.unit || 'N/A'}): {errItem.reason}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-600 dark:text-neutral-300 cursor-pointer"
                >
                  {bulkResult ? 'Done' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={!bulkFile || isBulkUploading}
                  onClick={handleBulkUploadSubmit}
                  className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isBulkUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                  <span>{isBulkUploading ? 'Importing Units...' : 'Upload & Import Units'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Upload Completion Pop-Up */}
      {showBulkSuccessPopup &&
        bulkResult &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0A0A0A] border border-emerald-200 dark:border-[#32D74B]/40 shadow-2xl p-6 space-y-5 text-slate-900 dark:text-white">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      All Unit Entries Imported!
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      <strong>{bulkResult.uploaded_count}</strong> unit entries saved to{' '}
                      <strong>{activeProject?.name || 'your project'}</strong> inventory.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBulkSuccessPopup(false)}
                  aria-label="Close popup"
                  title="Close"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                  <div className="text-lg font-bold watt-mono text-emerald-600 dark:text-[#32D74B]">
                    {bulkResult.inserted_count}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-neutral-400 uppercase font-semibold">
                    Added
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                  <div className="text-lg font-bold watt-mono text-sky-600 dark:text-[#00E5FF]">
                    {bulkResult.updated_count}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-neutral-400 uppercase font-semibold">
                    Updated
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
                  <div className="text-lg font-bold watt-mono text-amber-600 dark:text-amber-400">
                    {bulkResult.skipped_count}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-neutral-400 uppercase font-semibold">
                    Skipped
                  </div>
                </div>
              </div>

              {bulkResult.errors.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-[#1A1405] border border-amber-200 dark:border-amber-500/30 max-h-28 overflow-y-auto space-y-1 text-[11px] text-amber-800 dark:text-amber-300">
                  {bulkResult.errors.map((errItem, idx) => (
                    <div key={idx}>
                      Row {errItem.row} ({errItem.unit || 'N/A'}): {errItem.reason}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
                <button
                  type="button"
                  onClick={openBulkModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black hover:border-sky-500 dark:hover:border-[#00E5FF] text-slate-700 dark:text-[#00E5FF] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Add More (Sheet)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowBulkSuccessPopup(false);
                    openAddModal();
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-[#141414] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Single Unit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dispatchCrudToast({
                      actionType: 'created',
                      title: 'Bulk Unit Inventory Imported!',
                      subtitle: `${bulkResult.uploaded_count} unit entries saved to ${activeProject?.name || 'your project'}.`,
                    });
                    setShowBulkSuccessPopup(false);
                  }}
                  className="px-5 py-2 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black text-xs font-bold cursor-pointer"
                >
                  Okay
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Status Change Confirmation Pop-up */}
      {pendingStatusChange &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-2xl p-6 space-y-5 text-slate-900 dark:text-white">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Confirm Unit Status Change</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                    Update status for{' '}
                    <strong>{pendingStatusChange.flat.unitNumber}</strong> ({pendingStatusChange.flat.tower}) in the database?
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => setPendingStatusChange(null)}
                  aria-label="Cancel status change"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer disabled:opacity-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] flex items-center justify-center gap-3 text-xs font-bold">
                <span
                  className={`px-3 py-1.5 rounded-lg ${
                    pendingStatusChange.fromStatus === 'Available'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-[#32D74B]'
                      : pendingStatusChange.fromStatus === 'Reserved'
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-rose-500/15 text-rose-600 dark:text-[#FF453A]'
                  }`}
                >
                  {pendingStatusChange.fromStatus}
                </span>
                <span className="text-slate-400">→</span>
                <span
                  className={`px-3 py-1.5 rounded-lg ${
                    pendingStatusChange.toStatus === 'Available'
                      ? 'bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black'
                      : pendingStatusChange.toStatus === 'Reserved'
                        ? 'bg-amber-500 text-white dark:text-black'
                        : 'bg-rose-600 dark:bg-[#FF453A] text-white'
                  }`}
                >
                  {pendingStatusChange.toStatus}
                </span>
              </div>

              {statusUpdateError && (
                <div className="p-3 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{statusUpdateError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1 border-t border-slate-200 dark:border-[#1F1F22]">
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => setPendingStatusChange(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-600 dark:text-neutral-300 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={confirmStatusChange}
                  className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isUpdatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{isUpdatingStatus ? 'Saving to DB...' : 'Confirm & Update'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Confirmation Modal */}
      {deletingFlatId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-center">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Delete Inventory Unit?</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Are you sure you want to remove this unit from the inventory grid? This action cannot be undone.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeletingFlatId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 transition shadow-md"
              >
                Delete Unit
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal
        feedback={unitActionFeedback}
        onClose={() => setUnitActionFeedback(null)}
      />

    </div>
  );
};
