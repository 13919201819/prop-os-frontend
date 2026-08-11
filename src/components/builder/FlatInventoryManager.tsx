import React, { useState } from 'react';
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
  ChevronRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Flat, FlatConfig, FlatStatus } from '../../types';

const DEFAULT_SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&q=80&w=800',
  'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&q=80&w=800'
];

export const FlatInventoryManager: React.FC = () => {
  const { flats, addFlat, updateFlat, deleteFlat, activeProject } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [configFilter, setConfigFilter] = useState<string>('ALL');
  const [towerFilter, setTowerFilter] = useState<string>('ALL');

  // Active photo index per card
  const [activePhotoIndices, setActivePhotoIndices] = useState<Record<string, number>>({});

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingFlat, setEditingFlat] = useState<Flat | null>(null);
  const [deletingFlatId, setDeletingFlatId] = useState<string | null>(null);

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

  const towers = Array.from(new Set(flats.map(f => f.tower)));
  const configs = Array.from(new Set(flats.map(f => f.config)));

  const filteredFlats = flats.filter(f => {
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
    } else {
      addFlat(formData);
      setIsAddModalOpen(false);
    }
  };

  const handleDeleteConfirm = () => {
    if (deletingFlatId) {
      deleteFlat(deletingFlatId);
      setDeletingFlatId(null);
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
            Flat Inventory & Availability Grid
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Real-time control over unit photos (up to 5), pricing, availability, and specs for {activeProject.name}.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-lg shadow-brand-500/25 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add New Unit / Flat
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by unit no (e.g. A-804), tower, or config..."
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
            <option value="ALL">All Towers</option>
            {towers.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            value={configFilter}
            onChange={(e) => setConfigFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
          >
            <option value="ALL">All Layouts</option>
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
          <div className="col-span-full p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 space-y-2">
            <Building2 className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-bold text-sm">No units found matching your search filters.</p>
            <p className="text-xs">Try clearing filters or add a new unit to inventory.</p>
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
                    {flat.tower} • {flat.floor}th Floor • {flat.areaSqFt} sq.ft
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
                    onChange={(e) => updateFlat(flat.id, { status: e.target.value as FlatStatus })}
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
                    <ImageIcon className="w-4 h-4 text-brand-500" /> Flat Photos (Max 5 Photos)
                  </span>
                  <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400">
                    {(formData.images || []).length} / 5 Photos Attached
                  </span>
                </div>

                {/* Photo Previews */}
                <div className="grid grid-cols-5 gap-2">
                  {(formData.images || []).map((imgUrl, i) => (
                    <div key={i} className="relative h-16 rounded-xl overflow-hidden group border border-slate-700 bg-slate-950">
                      <img src={imgUrl} alt={`Thumb ${i}`} className="w-full h-full object-cover" />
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

                {/* Add Photo URL Input */}
                {(formData.images || []).length < 5 && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="url"
                      placeholder="Paste image URL (e.g. https://images.unsplash.com/...)"
                      value={newPhotoUrlInput}
                      onChange={(e) => setNewPhotoUrlInput(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddPhotoToForm}
                      className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-500 transition shrink-0"
                    >
                      + Add Photo
                    </button>
                  </div>
                )}
              </div>

              {/* Form Input Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Unit Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A-804"
                    value={formData.unitNumber || ''}
                    onChange={(e) => setFormData({ ...formData, unitNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Tower / Block</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tower A - Solitaire"
                    value={formData.tower || ''}
                    onChange={(e) => setFormData({ ...formData, tower: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Layout Config</label>
                  <select
                    value={formData.config || '3 BHK'}
                    onChange={(e) => setFormData({ ...formData, config: e.target.value as FlatConfig })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="1 BHK">1 BHK</option>
                    <option value="2 BHK">2 BHK</option>
                    <option value="3 BHK">3 BHK</option>
                    <option value="4 BHK">4 BHK</option>
                    <option value="Penthouse">Penthouse</option>
                  </select>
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
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Floor Number</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 8"
                    value={formData.floor || 1}
                    onChange={(e) => setFormData({ ...formData, floor: parseInt(e.target.value) || 1 })}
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
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">View Aspect</label>
                  <select
                    value={formData.view || 'Garden View'}
                    onChange={(e) => setFormData({ ...formData, view: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="Garden View">Garden View</option>
                    <option value="Clubhouse View">Clubhouse View</option>
                    <option value="Pool View">Pool View</option>
                    <option value="Cityscape">Cityscape</option>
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

    </div>
  );
};
