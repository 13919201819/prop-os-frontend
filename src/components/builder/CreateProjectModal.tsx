import React, { useState } from 'react';
import {
  X,
  Upload,
  Building,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import { logStep } from '../../lib/logger';
import { ProjectDocument, PropertyType } from '../../types';

const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB max per file

const sanitizeDecimalInput = (raw: string): string => {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) return cleaned;
  return cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
};

const sanitizeIntegerInput = (raw: string): string => raw.replace(/\D/g, '');

const blockNonNumericKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, allowDecimal = false) => {
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!/[0-9]/.test(e.key) && !(allowDecimal && e.key === '.')) {
      e.preventDefault();
    }
  }
};

const getTodayDateString = (): string => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const MODAL_DOCUMENT_SLOTS: {
  key: 'brochure' | 'price_sheet' | 'floor_plan' | 'rera_doc' | 'payment_plan';
  category: ProjectDocument['category'];
  label: string;
  desc: string;
}[] = [
  {
    key: 'brochure',
    category: 'Brochure',
    label: '1. Project Brochure',
    desc: 'Overview, highlights, amenities & specifications',
  },
  {
    key: 'price_sheet',
    category: 'Price Sheet',
    label: '2. Pricing & Inventory Sheet',
    desc: 'Pricing, unit inventory & cost breakdown',
  },
  {
    key: 'floor_plan',
    category: 'Floor Plan',
    label: '3. Floor Plans & Ceiling / Layout',
    desc: 'Floor maps, dimensions, ceiling height & unit layouts',
  },
  {
    key: 'rera_doc',
    category: 'RERA Doc',
    label: '4. RERA & Legal Certificates',
    desc: 'RERA registration, sanction plans & NOCs',
  },
  {
    key: 'payment_plan',
    category: 'Payment Plan',
    label: '5. Construction Payment Schedule',
    desc: 'Construction milestones & payment slabs',
  },
];

const PROPERTY_TYPES: PropertyType[] = [
  'Flats / Apartments',
  'Bungalows / Villas',
  'Tenements / Row Houses',
  'Shops / Commercial Complex',
  'Mixed-Use Complex',
  'Plots / Land',
];

export const CreateProjectModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { activeTenant, addNewProject, addDocumentToProject } = useApp();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdSuccessInfo, setCreatedSuccessInfo] = useState<{ name: string; docsCount: number } | null>(null);

  // Step 1: Project Identity & Type
  const [name, setName] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('Flats / Apartments');
  const [tagline, setTagline] = useState('');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [reraId, setReraId] = useState('');
  const [possessionDate, setPossessionDate] = useState('');

  // Step 2: Characteristics & Pricing
  const [unitTypesText, setUnitTypesText] = useState('');
  const [areaRangeSqFt, setAreaRangeSqFt] = useState('');
  const [totalFloorsOrBlocks, setTotalFloorsOrBlocks] = useState('');
  const [amenitiesText, setAmenitiesText] = useState('');
  const [minPrice, setMinPrice] = useState<number | string>('');
  const [maxPrice, setMaxPrice] = useState<number | string>('');
  const [totalUnits, setTotalUnits] = useState<number | string>('');
  const [availableUnits, setAvailableUnits] = useState<number | string>('');

  // Step 3: 5 Core Document Slots (Max 5 MB each)
  const [slotFiles, setSlotFiles] = useState<
    Partial<Record<ProjectDocument['category'], { file: File; size: string; category: ProjectDocument['category']; title: string }>>
  >({});
  const [slotErrors, setSlotErrors] = useState<Partial<Record<ProjectDocument['category'], string>>>({});
  const [fileError, setFileError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSlotFileSelect = (category: ProjectDocument['category'], file: File | null) => {
    if (!file) return;
    setFileError(null);

    if (file.size > MAX_DOC_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(2);
      const errMsg = `"${file.name}" (${mb} MB) exceeds the 5 MB limit.`;
      setSlotErrors(prev => ({ ...prev, [category]: errMsg }));
      setFileError(`${errMsg} Maximum allowed file size is 5 MB each.`);
      logStep('project_modal.doc_rejected_size', { category, filename: file.name, sizeBytes: file.size }, 'WARN');
      return;
    }

    setSlotErrors(prev => {
      const next = { ...prev };
      delete next[category];
      return next;
    });

    const slotMeta = MODAL_DOCUMENT_SLOTS.find(s => s.category === category);
    setSlotFiles(prev => ({
      ...prev,
      [category]: {
        file,
        size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        category,
        title: slotMeta ? slotMeta.label.replace(/^\d+\.\s*/, '') : file.name.replace(/\.[^/.]+$/, ''),
      },
    }));
  };

  const handleRemoveSlotFile = (category: ProjectDocument['category']) => {
    setSlotFiles(prev => {
      const next = { ...prev };
      delete next[category];
      return next;
    });
    setSlotErrors(prev => {
      const next = { ...prev };
      delete next[category];
      return next;
    });
  };

  const queuedSlotItems = MODAL_DOCUMENT_SLOTS.map(s => slotFiles[s.category]).filter(Boolean) as {
    file: File;
    size: string;
    category: ProjectDocument['category'];
    title: string;
  }[];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    setFileError(null);

    const numMin = Number(minPrice) || 0;
    const numMax = Number(maxPrice) || 0;
    const numTotal = Number(totalUnits) || 0;
    const numAvail = Number(availableUnits) || 0;

    const unitTypes = unitTypesText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const amenities = amenitiesText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    try {
      const created = await addNewProject({
        name: name.trim(),
        propertyType,
        characteristics: {
          unitTypes,
          areaRangeSqFt: areaRangeSqFt.trim(),
          totalFloorsOrBlocks: totalFloorsOrBlocks.trim(),
        },
        tagline: tagline.trim(),
        location: location.trim() || 'Prime Location',
        city: city.trim() || 'Metropolitan City',
        reraId: reraId.trim(),
        priceRange: numMin > 0 || numMax > 0 ? `₹${numMin}L - ₹${numMax}L` : '',
        minPriceLakhs: numMin,
        maxPriceLakhs: numMax,
        totalUnits: numTotal,
        availableUnits: numAvail,
        possessionDate: possessionDate.trim(),
        amenities,
      });

      let uploadedCount = 0;
      for (const item of queuedSlotItems) {
        try {
          const docRes = await apiService.uploadProjectDocFile(item.file, {
            projectId: created.id,
            tenantId: activeTenant?.id,
            title: item.title,
            category: item.category,
            confirmOverwrite: true,
          });
          addDocumentToProject(created.id, {
            id: docRes?.id,
            name: item.file.name,
            category: item.category,
            fileSize: item.size,
            vectorChunks: docRes?.chunk_count ?? 10,
            status: 'Indexed',
          });
          uploadedCount += 1;
        } catch (err: any) {
          setFileError(err?.message || `Failed to upload ${item.file.name}`);
          setIsSubmitting(false);
          return;
        }
      }

      setSlotFiles({});
      setSlotErrors({});
      setStep(1);
      setCreatedSuccessInfo({ name: created.name, docsCount: uploadedCount });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseAfterSuccess = () => {
    setCreatedSuccessInfo(null);
    setName('');
    setTagline('');
    setLocation('');
    setCity('');
    setReraId('');
    setPossessionDate('');
    setUnitTypesText('');
    setAreaRangeSqFt('');
    setTotalFloorsOrBlocks('');
    setAmenitiesText('');
    setMinPrice('');
    setMaxPrice('');
    setTotalUnits('');
    setAvailableUnits('');
    onClose();
  };

  if (createdSuccessInfo) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white dark:bg-[#0A0A0A] text-slate-900 dark:text-white rounded-2xl p-6 border border-emerald-200 dark:border-[#32D74B]/40 shadow-2xl space-y-5 animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Project Created Successfully!</h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                <strong>{createdSuccessInfo.name}</strong> ({propertyType}) is now saved in your workspace.
              </p>
            </div>
          </div>
          {createdSuccessInfo.docsCount > 0 && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-[#32D74B]">
              {createdSuccessInfo.docsCount} document(s) uploaded and indexed.
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCloseAfterSuccess}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0A0A0A] text-slate-900 dark:text-white rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#1F1F22] shadow-2xl space-y-6 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-[#1F1F22]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center">
              <Building className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-base">Create New Project</h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Step {step} of 4 • Name, type, characteristics & documents (max 5 MB each)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#141414] text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wizard Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
                Step 1: Project Name & Property Type
              </h4>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                  Property Type *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1.5">
                  {PROPERTY_TYPES.map(pt => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => setPropertyType(pt)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition cursor-pointer ${
                        propertyType === pt
                          ? 'bg-sky-50 dark:bg-[#00E5FF]/10 border-sky-500 dark:border-[#00E5FF] text-sky-700 dark:text-[#00E5FF]'
                          : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-neutral-300'
                      }`}
                    >
                      {pt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                  Project Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Skyline Complex & Retail Plaza"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                  Tagline / Summary
                </label>
                <input
                  type="text"
                  placeholder="e.g. Premium 3 BHK Flats & Ground Floor Complex Shops"
                  value={tagline}
                  onChange={e => setTagline(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Sector 63, Golf Ext"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Gurugram"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">RERA ID</label>
                  <input
                    type="text"
                    placeholder="Optional RERA Registration ID"
                    value={reraId}
                    onChange={e => setReraId(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                    Possession Date
                  </label>
                  <input
                    type="date"
                    min={getTodayDateString()}
                    value={possessionDate}
                    onChange={e => {
                      const val = e.target.value;
                      const todayStr = getTodayDateString();
                      if (val && val < todayStr) {
                        setPossessionDate(todayStr);
                        return;
                      }
                      setPossessionDate(val);
                    }}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold dark:[color-scheme:dark]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
                Step 2: Characteristics & Pricing
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                    Unit / Space Configurations
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2 BHK, 3 BHK, Ground Floor Shops"
                    value={unitTypesText}
                    onChange={e => setUnitTypesText(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                    Area Range (sq.ft.)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 450 - 2,200 sq.ft."
                    value={areaRangeSqFt}
                    onChange={e => setAreaRangeSqFt(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                    Towers / Blocks / Floors
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2 Towers · 14 Floors"
                    value={totalFloorsOrBlocks}
                    onChange={e => setTotalFloorsOrBlocks(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">
                    Amenities (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Lift, Security, Parking, Clubhouse"
                    value={amenitiesText}
                    onChange={e => setAmenitiesText(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">Min Price (₹L)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={minPrice}
                    onKeyDown={e => blockNonNumericKeyDown(e, true)}
                    onChange={e => setMinPrice(sanitizeDecimalInput(e.target.value))}
                    placeholder="0"
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">Max Price (₹L)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={maxPrice}
                    onKeyDown={e => blockNonNumericKeyDown(e, true)}
                    onChange={e => setMaxPrice(sanitizeDecimalInput(e.target.value))}
                    placeholder="0"
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">Total Units</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={totalUnits}
                    onKeyDown={e => blockNonNumericKeyDown(e, false)}
                    onChange={e => setTotalUnits(sanitizeIntegerInput(e.target.value))}
                    placeholder="0"
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-neutral-300 uppercase">Available</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={availableUnits}
                    onKeyDown={e => blockNonNumericKeyDown(e, false)}
                    onChange={e => setAvailableUnits(sanitizeIntegerInput(e.target.value))}
                    placeholder="0"
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
                  Step 3: Upload 5 Project Documents (Max 5 MB Each)
                </h4>
                <span className="text-[11px] font-bold watt-mono text-sky-600 dark:text-[#00E5FF]">
                  {queuedSlotItems.length} / 5 Attached
                </span>
              </div>

              {fileError && (
                <div className="p-3 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}

              <div className="space-y-2.5">
                {MODAL_DOCUMENT_SLOTS.map(slot => {
                  const attached = slotFiles[slot.category];
                  const slotErr = slotErrors[slot.category];
                  return (
                    <div
                      key={slot.key}
                      className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
                        attached
                          ? 'bg-emerald-50/40 dark:bg-[#05140A] border-emerald-300 dark:border-[#32D74B]/50'
                          : slotErr
                            ? 'bg-rose-50/40 dark:bg-[#1A0808] border-rose-300 dark:border-[#FF453A]/60'
                            : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 dark:text-white">{slot.label}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-slate-500 dark:text-neutral-400">
                            Max 5 MB
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">{slot.desc}</p>
                        {attached && (
                          <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-emerald-700 dark:text-[#32D74B] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{attached.file.name}</span>
                            <span className="watt-mono shrink-0">({attached.size})</span>
                          </div>
                        )}
                        {slotErr && (
                          <p className="text-[11px] font-semibold text-rose-600 dark:text-[#FF453A]">{slotErr}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#1F1F22] bg-white dark:bg-black hover:border-sky-500 dark:hover:border-[#00E5FF] text-[11px] font-semibold cursor-pointer flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" />
                          <span>{attached ? 'Replace' : 'Attach'}</span>
                          <input
                            type="file"
                            accept=".pdf,.txt,.csv,.doc,.docx,.xlsx"
                            onChange={e => {
                              handleSlotFileSelect(slot.category, e.target.files?.[0] || null);
                              e.target.value = '';
                            }}
                            className="sr-only"
                          />
                        </label>
                        {attached && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSlotFile(slot.category)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#1F1F22] text-slate-400 hover:text-rose-500 cursor-pointer"
                            title="Remove file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
                Step 4: Review & Launch Project
              </h4>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-[#1F1F22] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-neutral-400">Project Name</span>
                  <span className="font-bold">{name || 'Untitled'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-neutral-400">Property Type</span>
                  <span className="font-semibold text-sky-600 dark:text-[#00E5FF]">{propertyType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-neutral-400">Location</span>
                  <span>{location || '—'}, {city || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-neutral-400">Core Documents Queued (≤ 5 MB each)</span>
                  <span className="watt-mono font-bold text-emerald-600 dark:text-[#32D74B]">
                    {queuedSlotItems.length} / 5 slot(s)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-[#1F1F22]">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(s => (s - 1) as any)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-[#1F1F22] text-xs font-semibold cursor-pointer"
              >
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(s => (s + 1) as any)}
                className="px-6 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black font-bold text-xs cursor-pointer"
              >
                Next Step
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Create Project & Upload Documents</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
