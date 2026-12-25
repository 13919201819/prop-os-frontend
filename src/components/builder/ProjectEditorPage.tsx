import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Edit3,
  Plus,
  Check,
  X,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Layers,
  MapPin,
  DollarSign,
  Sparkles,
  RefreshCw,
  UploadCloud,
  Trash2,
  Store,
  Home,
  Trees,
  ArrowRight,
  ArrowLeft,
  ImageIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService, resolveCdnAssetUrl } from '../../lib/api';
import { logStep } from '../../lib/logger';
import { Project, ProjectDocument, PropertyType } from '../../types';
import { ActionFeedbackModal, ActionFeedbackData, dispatchCrudToast } from '../ui/ActionFeedbackModal';

const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB max per document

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

const toDateInputValue = (raw?: string): string => {
  if (!raw) return '';
  const match = raw.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
};

const getTodayDateString = (): string => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const PROPERTY_TYPE_OPTIONS: {
  id: PropertyType;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  defaultConfigs: string[];
}[] = [
  {
    id: 'Flats / Apartments',
    label: 'Flats / Apartments',
    desc: 'High-rise towers, residences & sky homes',
    icon: Building2,
    defaultConfigs: ['1 BHK', '2 BHK', '3 BHK', '4 BHK', 'Penthouse', 'Duplex'],
  },
  {
    id: 'Bungalows / Villas',
    label: 'Bungalows / Villas',
    desc: 'Independent villas & gated bungalow estates',
    icon: Home,
    defaultConfigs: ['3 BHK Villa', '4 BHK Bungalow', '5 BHK Estate', 'Twin Bungalow', 'Corner Villa'],
  },
  {
    id: 'Tenements / Row Houses',
    label: 'Tenements / Row Houses',
    desc: 'Independent tenements, duplexes & row houses',
    icon: Home,
    defaultConfigs: ['2 BHK Tenement', '3 BHK Tenement', '4 BHK Row House', 'Duplex Tenement'],
  },
  {
    id: 'Shops / Commercial Complex',
    label: 'Shops / Commercial Complex',
    desc: 'Retail shops, showrooms, food courts & offices',
    icon: Store,
    defaultConfigs: ['Ground Floor Shop', 'Double-Height Retail', 'Showroom', 'Office Suite', 'Kiosk / Food Court'],
  },
  {
    id: 'Mixed-Use Complex',
    label: 'Mixed-Use Complex',
    desc: 'Residential apartments above retail & offices',
    icon: Layers,
    defaultConfigs: ['2 BHK', '3 BHK', 'Retail Shop', 'Showroom', 'Office Space'],
  },
  {
    id: 'Plots / Land',
    label: 'Plots / Land',
    desc: 'NA residential plots, farm plots & commercial parcels',
    icon: Trees,
    defaultConfigs: ['Residential Plot', 'Corner Plot', 'Commercial Plot', 'Villa Plot'],
  },
];

const AMENITY_PRESETS = [
  'Clubhouse',
  'Gymnasium',
  'Swimming Pool',
  '24x7 Security',
  'Visitor Parking',
  'Power Backup',
  'High-Speed Lift',
  'EV Charging',
  'Landscaped Park',
  'Main Road Frontage',
];

const FACING_PRESETS = ['East', 'North-East', 'North', 'West', 'South', 'Main Road Facing', 'Park / Garden Facing'];

interface QueuedDocFile {
  id: string;
  file: File;
  title: string;
  category: ProjectDocument['category'];
  sizeLabel: string;
}

const PROJECT_DOCUMENT_SLOTS: {
  key: 'brochure' | 'price_sheet' | 'floor_plan' | 'rera_doc' | 'payment_plan';
  category: ProjectDocument['category'];
  label: string;
  desc: string;
  acceptHint: string;
}[] = [
  {
    key: 'brochure',
    category: 'Brochure',
    label: '1. Project Brochure',
    desc: 'Project overview, key highlights, amenities & specifications',
    acceptHint: 'PDF Only (Max 5 MB)',
  },
  {
    key: 'price_sheet',
    category: 'Price Sheet',
    label: '2. Pricing & Inventory Sheet',
    desc: 'Unit pricing, live inventory, floor-rise & cost sheet',
    acceptHint: 'PDF Only (Max 5 MB)',
  },
  {
    key: 'floor_plan',
    category: 'Floor Plan',
    label: '3. Floor Plans & Ceiling / Layout',
    desc: 'Architectural floor plans, dimensions, ceiling height & unit layouts',
    acceptHint: 'PDF Only (Max 5 MB)',
  },
  {
    key: 'rera_doc',
    category: 'RERA Doc',
    label: '4. RERA & Legal Certificates',
    desc: 'RERA registration, sanction plans & legal approvals',
    acceptHint: 'PDF Only (Max 5 MB)',
  },
  {
    key: 'payment_plan',
    category: 'Payment Plan',
    label: '5. Construction Payment Schedule',
    desc: 'Construction milestones, payment slabs & installment schedule',
    acceptHint: 'PDF Only (Max 5 MB)',
  },
];

const normalizeSlotCategory = (cat?: string): ProjectDocument['category'] => {
  const c = (cat || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (c.includes('price') || c.includes('inventory') || c.includes('cost')) return 'Price Sheet';
  if (c.includes('payment') || c.includes('schedule') || c.includes('milestone')) return 'Payment Plan';
  if (c.includes('floor') || c.includes('plan') || c.includes('layout') || c.includes('ceiling')) return 'Floor Plan';
  if (c.includes('rera') || c.includes('legal') || c.includes('cert')) return 'RERA Doc';
  return 'Brochure';
};

interface ProjectEditorPageProps {
  initialProjectToEdit?: Project | null;
  onNavigateTab?: (tab: string) => void;
}

export const ProjectEditorPage: React.FC<ProjectEditorPageProps> = ({
  initialProjectToEdit,
  onNavigateTab,
}) => {
  const { projects, activeTenant, addNewProject, updateProject, setActiveProject, addDocumentToProject, addNotification } =
    useApp();

  const [mode, setMode] = useState<'create' | 'edit'>(initialProjectToEdit ? 'edit' : 'create');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(initialProjectToEdit?.id || null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Step 1: Identity & Property Type
  const [name, setName] = useState(initialProjectToEdit?.name || '');
  const [propertyType, setPropertyType] = useState<PropertyType | string>(
    initialProjectToEdit?.propertyType || 'Flats / Apartments'
  );
  const [tagline, setTagline] = useState(initialProjectToEdit?.tagline || '');
  const [location, setLocation] = useState(initialProjectToEdit?.location || '');
  const [city, setCity] = useState(initialProjectToEdit?.city || '');
  const [reraId, setReraId] = useState(initialProjectToEdit?.reraId || '');
  const [status, setStatus] = useState<string>(initialProjectToEdit?.status || 'Under Construction');
  const [possessionDate, setPossessionDate] = useState(initialProjectToEdit?.possessionDate || '');

  // Step 2: Characteristics & Pricing
  const [unitTypes, setUnitTypes] = useState<string[]>(initialProjectToEdit?.characteristics?.unitTypes || []);
  const [customUnitInput, setCustomUnitInput] = useState('');
  const [totalFloorsOrBlocks, setTotalFloorsOrBlocks] = useState(
    initialProjectToEdit?.characteristics?.totalFloorsOrBlocks || ''
  );
  const [areaRangeSqFt, setAreaRangeSqFt] = useState(
    initialProjectToEdit?.characteristics?.areaRangeSqFt || ''
  );
  const [parkingDetails, setParkingDetails] = useState(
    initialProjectToEdit?.characteristics?.parkingDetails || ''
  );
  const [facingOptions, setFacingOptions] = useState<string[]>(
    initialProjectToEdit?.characteristics?.facingOptions || []
  );
  const [furnishingStatus, setFurnishingStatus] = useState(
    initialProjectToEdit?.characteristics?.furnishingStatus || 'Unfurnished / Bare Shell'
  );
  const [minPrice, setMinPrice] = useState<number | string>(initialProjectToEdit?.minPriceLakhs || '');
  const [maxPrice, setMaxPrice] = useState<number | string>(initialProjectToEdit?.maxPriceLakhs || '');
  const [totalUnits, setTotalUnits] = useState<number | string>(initialProjectToEdit?.totalUnits || '');
  const [availableUnits, setAvailableUnits] = useState<number | string>(initialProjectToEdit?.availableUnits || '');
  const [amenitiesInput, setAmenitiesInput] = useState(initialProjectToEdit?.amenities?.join(', ') || '');
  const [galleryImages, setGalleryImages] = useState<string[]>(initialProjectToEdit?.galleryImages || []);
  const [isUploadingGalleryImg, setIsUploadingGalleryImg] = useState(false);

  // Step 3: 5 Core Document Slots (Max 5 MB Each)
  const [slotFiles, setSlotFiles] = useState<Partial<Record<ProjectDocument['category'], QueuedDocFile>>>({});
  const [slotErrors, setSlotErrors] = useState<Partial<Record<ProjectDocument['category'], string>>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSummary, setUploadSummary] = useState<string | null>(null);
  const [reviewingDoc, setReviewingDoc] = useState<{
    title: string;
    category: string;
    fileName: string;
    sizeLabel: string;
    contentText: string;
    chunksCount: number;
    loading: boolean;
  } | null>(null);

  // UI Flow States
  const [duplicateProject, setDuplicateProject] = useState<Project | null>(null);
  const [showConfirmModifyModal, setShowConfirmModifyModal] = useState(false);
  const [createdProjectSuccess, setCreatedProjectSuccess] = useState<Project | null>(null);
  const [createFeedback, setCreateFeedback] = useState<ActionFeedbackData | null>(null);
  const [modifyFeedback, setModifyFeedback] = useState<ActionFeedbackData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleBackToCatalogue = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_view_mode_projects', 'cards');
    }
    onNavigateTab?.('b_projects');
  };

  useEffect(() => {
    if (initialProjectToEdit) {
      loadProjectToEdit(initialProjectToEdit);
    }
  }, [initialProjectToEdit]);

  useEffect(() => {
    if (mode === 'create' && !createdProjectSuccess && !isSaving && name.trim().length > 2) {
      const match = projects.find(p => p.name.trim().toLowerCase() === name.trim().toLowerCase());
      setDuplicateProject(match || null);
    } else {
      setDuplicateProject(null);
    }
  }, [name, mode, projects, createdProjectSuccess, isSaving]);

  const loadProjectToEdit = (proj: Project) => {
    setMode('edit');
    setSelectedProjectId(proj.id);
    setName(proj.name || '');
    setPropertyType(proj.propertyType || 'Flats / Apartments');
    setTagline(proj.tagline || '');
    setLocation(proj.location || '');
    setCity(proj.city || '');
    setReraId(proj.reraId || '');
    setStatus(proj.status || 'Under Construction');
    setMinPrice(proj.minPriceLakhs || '');
    setMaxPrice(proj.maxPriceLakhs || '');
    setTotalUnits(proj.totalUnits || '');
    setAvailableUnits(proj.availableUnits || '');
    setPossessionDate(toDateInputValue(proj.possessionDate));
    setAmenitiesInput(proj.amenities?.join(', ') || '');
    setUnitTypes(proj.characteristics?.unitTypes || []);
    setTotalFloorsOrBlocks(proj.characteristics?.totalFloorsOrBlocks || '');
    setAreaRangeSqFt(proj.characteristics?.areaRangeSqFt || '');
    setParkingDetails(proj.characteristics?.parkingDetails || '');
    setFacingOptions(proj.characteristics?.facingOptions || []);
    setFurnishingStatus(proj.characteristics?.furnishingStatus || 'Unfurnished / Bare Shell');
    setGalleryImages(Array.isArray(proj.galleryImages) ? proj.galleryImages : []);
    setSlotFiles({});
    setSlotErrors({});
    setDuplicateProject(null);
    setCreatedProjectSuccess(null);
    setCreateFeedback(null);
    setUploadError(null);
    setUploadSummary(null);
  };

  const handleResetToCreate = () => {
    setMode('create');
    setWizardStep(1);
    setSelectedProjectId(null);
    setName('');
    setPropertyType('Flats / Apartments');
    setTagline('');
    setLocation('');
    setCity('');
    setReraId('');
    setStatus('Under Construction');
    setMinPrice('');
    setMaxPrice('');
    setTotalUnits('');
    setAvailableUnits('');
    setPossessionDate('');
    setAmenitiesInput('');
    setUnitTypes([]);
    setTotalFloorsOrBlocks('');
    setAreaRangeSqFt('');
    setParkingDetails('');
    setFacingOptions([]);
    setFurnishingStatus('Unfurnished / Bare Shell');
    setGalleryImages([]);
    setSlotFiles({});
    setSlotErrors({});
    setUploadError(null);
    setUploadSummary(null);
    setDuplicateProject(null);
    setCreatedProjectSuccess(null);
    setCreateFeedback(null);
  };

  const toggleChip = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setList(prev => (prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]));
  };

  const toggleAmenityChip = (amenity: string) => {
    const current = amenitiesInput
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const updated = current.includes(amenity) ? current.filter(a => a !== amenity) : [...current, amenity];
    setAmenitiesInput(updated.join(', '));
  };

  const handleAddCustomUnitType = () => {
    const val = customUnitInput.trim();
    if (!val) return;
    if (!unitTypes.includes(val)) {
      setUnitTypes(prev => [...prev, val]);
    }
    setCustomUnitInput('');
  };

  const handleOpenSlotReview = async (opts: {
    title: string;
    category: string;
    fileName: string;
    sizeLabel: string;
    docId?: string;
    chunksCount?: number;
  }) => {
    setReviewingDoc({
      title: opts.title,
      category: opts.category,
      fileName: opts.fileName,
      sizeLabel: opts.sizeLabel,
      contentText: '',
      chunksCount: opts.chunksCount || 0,
      loading: Boolean(opts.docId),
    });
    if (opts.docId) {
      try {
        const rev = await apiService.getDocumentReview(opts.docId, activeTenant?.id);
        setReviewingDoc(prev =>
          prev
            ? {
                ...prev,
                loading: false,
                contentText: rev?.full_text || 'Indexed and ready for tenant-isolated RAG queries.',
                chunksCount: rev?.chunk_count ?? prev.chunksCount,
                sizeLabel: rev?.document?.file_size_str || prev.sizeLabel,
              }
            : null
        );
      } catch {
        setReviewingDoc(prev =>
          prev
            ? {
                ...prev,
                loading: false,
                contentText: `Indexed PDF "${opts.fileName}" (${opts.category}) is stored in your project vault (${opts.sizeLabel} / 5.00 MB limit).`,
              }
            : null
        );
      }
    } else {
      setReviewingDoc(prev =>
        prev
          ? {
              ...prev,
              loading: false,
              contentText: `Queued PDF "${opts.fileName}" matches slot "${opts.category}" (${opts.sizeLabel} / 5.00 MB limit). Save your project to add this document for buyer questions.`,
            }
          : null
      );
    }
  };

  const handleSelectSlotFile = (category: ProjectDocument['category'], file: File | null) => {
    if (!file) return;
    setUploadError(null);

    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isPdf) {
      const errMsg = `Invalid file type for ${category}: Only PDF (.pdf) files are allowed.`;
      setSlotErrors(prev => ({ ...prev, [category]: errMsg }));
      setUploadError(errMsg);
      logStep('project.doc_rejected_type', { category, filename: file.name, type: file.type }, 'WARN');
      return;
    }

    if (file.size > MAX_DOC_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      const errMsg = `Size limit exceeds! "${file.name}" (${sizeMb} MB) exceeds the 5.00 MB limit per PDF.`;
      setSlotErrors(prev => ({ ...prev, [category]: errMsg }));
      setUploadError(errMsg);
      logStep('project.doc_rejected_size', { category, filename: file.name, sizeBytes: file.size }, 'WARN');
      return;
    }

    const otherQueuedBytes = PROJECT_DOCUMENT_SLOTS.filter(s => s.category !== category).reduce(
      (sum, s) => sum + (slotFiles[s.category]?.file.size || 0),
      0
    );
    const MAX_VAULT_BYTES = 5 * MAX_DOC_BYTES;
    if (otherQueuedBytes + file.size > MAX_VAULT_BYTES) {
      const totalMb = ((otherQueuedBytes + file.size) / (1024 * 1024)).toFixed(2);
      const errMsg = `Size limit exceeds! Total queued space (${totalMb} MB) exceeds the 25.00 MB (5 × 5 MB) project PDF limit.`;
      setSlotErrors(prev => ({ ...prev, [category]: errMsg }));
      setUploadError(errMsg);
      return;
    }

    setSlotErrors(prev => {
      const next = { ...prev };
      delete next[category];
      return next;
    });

    const slotMeta = PROJECT_DOCUMENT_SLOTS.find(s => s.category === category);
    setSlotFiles(prev => ({
      ...prev,
      [category]: {
        id: `${category}-${file.name}-${Date.now()}`,
        file,
        title: slotMeta ? slotMeta.label.replace(/^\d+\.\s*/, '') : file.name.replace(/\.[^/.]+$/, ''),
        category,
        sizeLabel: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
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

  const queuedSlotList = PROJECT_DOCUMENT_SLOTS.map(s => slotFiles[s.category]).filter(
    (item): item is QueuedDocFile => Boolean(item)
  );

  const uploadQueuedDocsForProject = async (projectId: string) => {
    if (queuedSlotList.length === 0) return { uploaded: 0, errors: [] as string[] };
    let uploaded = 0;
    const errors: string[] = [];

    for (const item of queuedSlotList) {
      try {
        logStep('project.doc_upload_start', { projectId, filename: item.file.name, category: item.category });
        const docRes = await apiService.uploadProjectDocFile(item.file, {
          projectId,
          tenantId: activeTenant?.id,
          title: item.title,
          category: item.category,
          confirmOverwrite: true,
        });
        addDocumentToProject(projectId, {
          id: docRes?.id,
          name: item.file.name,
          category: item.category,
          fileSize: item.sizeLabel,
          vectorChunks: docRes?.chunk_count ?? 12,
          status: 'Indexed',
        });
        uploaded += 1;
        logStep('project.doc_upload_complete', { projectId, docId: docRes?.id, filename: item.file.name });
      } catch (err: any) {
        const msg = err?.message || `Failed to upload ${item.file.name}`;
        errors.push(`${item.category}: ${msg}`);
        logStep('project.doc_upload_error', { projectId, filename: item.file.name, error: msg }, 'ERROR');
      }
    }

    return { uploaded, errors };
  };

  const buildCharacteristics = () => ({
    unitTypes,
    totalFloorsOrBlocks: totalFloorsOrBlocks.trim(),
    areaRangeSqFt: areaRangeSqFt.trim(),
    parkingDetails: parkingDetails.trim(),
    facingOptions,
    furnishingStatus,
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (wizardStep < 3) {
      setWizardStep(s => (s + 1) as 1 | 2 | 3);
      return;
    }
    if (mode === 'edit') {
      setShowConfirmModifyModal(true);
    } else {
      executeCreateProject();
    }
  };

  const executeCreateProject = async () => {
    const targetName = name.trim();
    if (!targetName) return;
    setIsSaving(true);
    setUploadError(null);
    setUploadSummary(null);

    const parseAmenities = amenitiesInput ? amenitiesInput.split(',').map(s => s.trim()).filter(Boolean) : [];
    const numMin = Number(minPrice) || 0;
    const numMax = Number(maxPrice) || 0;
    const numTotal = Number(totalUnits) || 0;
    const numAvail = Number(availableUnits) || 0;

    const newProj = await addNewProject({
      name: targetName,
      propertyType,
      characteristics: buildCharacteristics(),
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
      status: status as any,
      amenities: parseAmenities,
      galleryImages,
    });

    const { uploaded, errors } = await uploadQueuedDocsForProject(newProj.id);
    if (errors.length > 0) {
      setUploadError(errors.join(' | '));
    }
    if (uploaded > 0) {
      setUploadSummary(`${uploaded} document(s) uploaded and indexed for ${newProj.name}.`);
      setSlotFiles({});
    }

    setIsSaving(false);
    setDuplicateProject(null);
    setMode('edit');
    setSelectedProjectId(newProj.id);
    setCreatedProjectSuccess(newProj);
    setActiveProject(newProj);
    setCreateFeedback({
      actionType: 'created',
      title: 'Project Created Successfully!',
      subtitle: `"${newProj.name}" (${propertyType}) has been saved to your project catalogue${uploaded > 0 ? ` with ${uploaded} document(s)` : ''}.`,
      details: [
        { label: 'Project Name', value: newProj.name },
        { label: 'Property Type', value: String(propertyType) },
        { label: 'Location', value: `${newProj.location}${newProj.city ? `, ${newProj.city}` : ''}` },
        { label: 'Documents Added', value: `${uploaded} / 5 PDFs` },
      ],
      primaryLabel: 'Okay',
    });
    addNotification({
      title: 'Project Created',
      message: `"${newProj.name}" (${propertyType}) launched${uploaded > 0 ? ` with ${uploaded} document(s)` : ''}.`,
      type: 'project_added',
    });
  };

  const executeConfirmModify = async () => {
    if (!selectedProjectId) return;
    setIsSaving(true);
    setUploadError(null);
    setUploadSummary(null);

    const parseAmenities = amenitiesInput.split(',').map(s => s.trim()).filter(Boolean);
    const numMin = Number(minPrice) || 0;
    const numMax = Number(maxPrice) || 0;
    const numTotal = Number(totalUnits) || 0;
    const numAvail = Number(availableUnits) || 0;

    const updatePayload: Partial<Project> = {
      name: name.trim(),
      propertyType,
      characteristics: buildCharacteristics(),
      tagline: tagline.trim(),
      location: location.trim(),
      city: city.trim(),
      reraId: reraId.trim(),
      status: status as any,
      minPriceLakhs: numMin,
      maxPriceLakhs: numMax,
      priceRange: numMin > 0 || numMax > 0 ? `₹${numMin}L - ₹${numMax}L` : '',
      totalUnits: numTotal,
      availableUnits: numAvail,
      possessionDate: possessionDate.trim(),
      amenities: parseAmenities,
      galleryImages,
    };

    updateProject(selectedProjectId, updatePayload);
    const { uploaded, errors } = await uploadQueuedDocsForProject(selectedProjectId);
    if (errors.length > 0) {
      setUploadError(errors.join(' | '));
    }
    if (uploaded > 0) {
      setUploadSummary(`${uploaded} document(s) uploaded and indexed.`);
      setSlotFiles({});
    }

    setIsSaving(false);
    setShowConfirmModifyModal(false);

    addNotification({
      title: 'Project Updated',
      message: `Project "${name}" (${propertyType}) specifications saved.`,
      type: 'project_added',
    });
    setModifyFeedback({
      actionType: 'updated',
      title: 'Project Updated Successfully!',
      subtitle: `Changes for "${name.trim()}" (${propertyType}) have been saved${uploaded > 0 ? ` with ${uploaded} new document(s)` : ''}.`,
      details: [
        { label: 'Project Name', value: name.trim() },
        { label: 'Property Type', value: propertyType },
        { label: 'Location', value: `${location.trim() || '—'}${city.trim() ? `, ${city.trim()}` : ''}` },
        { label: 'Price Range', value: numMin > 0 || numMax > 0 ? `₹${numMin}L - ₹${numMax}L` : '—' },
      ],
      primaryLabel: 'Okay',
    });
  };

  const activeTypeConfig =
    PROPERTY_TYPE_OPTIONS.find(opt => opt.id === propertyType) || PROPERTY_TYPE_OPTIONS[0];
  const parsedAmenitiesList = amenitiesInput
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  return (
    <div className="p-4 sm:p-6 w-full space-y-6 bg-slate-50 dark:bg-black text-slate-900 dark:text-white animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-[16px] p-5 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center border bg-sky-50 dark:bg-[#00E5FF]/10 border-sky-200 dark:border-[#00E5FF]/30 text-sky-600 dark:text-[#00E5FF] shrink-0">
            {mode === 'edit' ? <Edit3 className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={handleBackToCatalogue}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-neutral-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" /> Back to Catalogue
                </button>
              )}
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] border border-sky-200 dark:border-[#00E5FF]/30">
                {propertyType}
              </span>
            </div>
            <h1 className="text-[22px] font-semibold text-slate-900 dark:text-white">
              {mode === 'edit' ? `Project Settings: ${name || 'Edit'}` : 'Create New Project'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Set property details, configurations & pricing, and attach your 5 core project PDFs (max 5 MB each).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'edit' ? (
            <button
              type="button"
              onClick={handleResetToCreate}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-black hover:bg-slate-200 dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" /> New Project
            </button>
          ) : projects.length > 0 ? (
            <select
              onChange={e => {
                const found = projects.find(p => p.id === e.target.value);
                if (found) loadProjectToEdit(found);
              }}
              defaultValue=""
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-700 dark:text-white"
            >
              <option value="" disabled>
                Or Modify Existing...
              </option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.propertyType || 'Project'})
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      {/* Duplicate Project Notice */}
      {duplicateProject && mode === 'create' && !createdProjectSuccess && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-[#1A1405] border border-amber-200 dark:border-amber-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              A project named <strong>"{duplicateProject.name}"</strong> already exists.
            </span>
          </div>
          <button
            type="button"
            onClick={() => loadProjectToEdit(duplicateProject)}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-500 cursor-pointer shrink-0"
          >
            Load in Edit Mode
          </button>
        </div>
      )}

      {/* Creation Success Card Banner */}
      {createdProjectSuccess && (
        <div className="bg-emerald-50 dark:bg-[#05180B] border border-emerald-200 dark:border-[#32D74B]/40 rounded-[16px] p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-emerald-700 dark:text-[#32D74B]">
                  Project Saved & Activated
                </h3>
                <p className="text-xs text-slate-600 dark:text-neutral-300">
                  <strong>{createdProjectSuccess.name}</strong> ({createdProjectSuccess.propertyType}) is stored in your workspace.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCreatedProjectSuccess(null)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {uploadSummary && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-[#32D74B]">{uploadSummary}</p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {onNavigateTab && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateTab('b_projects')}
                  className="px-4 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4" /> Open Project Vault
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('b_inventory')}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-black border border-slate-800 dark:border-[#1F1F22] text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  <Layers className="w-4 h-4" /> Manage Unit Inventory
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleResetToCreate}
              className="px-4 py-2 rounded-xl border border-emerald-500/30 text-emerald-700 dark:text-[#32D74B] text-xs font-semibold cursor-pointer"
            >
              Create Another Project
            </button>
          </div>
        </div>
      )}

      {/* 3-Step Journey Progress Bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { stepNum: 1 as const, label: '1. Name & Property Type', sub: 'Flats, Bungalows, Shops...' },
          { stepNum: 2 as const, label: '2. Characteristics & Pricing', sub: 'Configs, Area, Amenities' },
          { stepNum: 3 as const, label: '3. 5 Project Documents', sub: 'Brochure, Pricing, Floor & Ceiling, RERA, Payment' },
        ].map(s => (
          <button
            key={s.stepNum}
            type="button"
            onClick={() => setWizardStep(s.stepNum)}
            className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
              wizardStep === s.stepNum
                ? 'bg-sky-50 dark:bg-[#0A0A0A] border-sky-400 dark:border-[#00E5FF] text-slate-900 dark:text-white'
                : 'bg-white dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22] text-slate-500 dark:text-neutral-400 hover:border-slate-300 dark:hover:border-neutral-700'
            }`}
          >
            <span
              className={`text-xs font-bold block ${
                wizardStep === s.stepNum ? 'text-sky-600 dark:text-[#00E5FF]' : ''
              }`}
            >
              {s.label}
            </span>
            <span className="text-[11px] opacity-80 block mt-0.5">{s.sub}</span>
          </button>
        ))}
      </div>

      {/* Main Step Form */}
      <form
        onSubmit={handleFormSubmit}
        className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-[16px] p-5 sm:p-6 shadow-sm space-y-6"
      >
        {wizardStep === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                Select Property Category
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mb-3">
                Choose what kind of real estate project this is so characteristics adapt automatically.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {PROPERTY_TYPE_OPTIONS.map(opt => {
                  const IconComp = opt.icon;
                  const active = propertyType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPropertyType(opt.id)}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer space-y-1.5 ${
                        active
                          ? 'bg-sky-50 dark:bg-[#00E5FF]/10 border-sky-500 dark:border-[#00E5FF] text-slate-900 dark:text-white'
                          : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 hover:border-slate-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <IconComp
                        className={`w-4 h-4 ${active ? 'text-sky-600 dark:text-[#00E5FF]' : 'text-slate-400'}`}
                      />
                      <span className="text-xs font-bold block">{opt.label}</span>
                      <span className="text-[10px] opacity-80 block leading-snug">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Project Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Skyline Arcade Shops & Residences"
                  required
                  className="w-full mt-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-sm font-semibold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Tagline / Positioning
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={e => setTagline(e.target.value)}
                  placeholder="e.g. High-street commercial shops & 3 BHK complex"
                  className="w-full mt-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-sm text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500" /> Locality *
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="e.g. Sector 65, Golf Ext"
                  required
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  City *
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  placeholder="e.g. Gurugram"
                  required
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  RERA ID
                </label>
                <input
                  type="text"
                  value={reraId}
                  onChange={e => setReraId(e.target.value)}
                  placeholder="Optional RERA code"
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Status / Possession
                </label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Under Construction">Under Construction</option>
                  <option value="Ready to Move">Ready to Move</option>
                  <option value="Newly Launched">Newly Launched</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Possession Date
                </label>
                <input
                  type="date"
                  min={getTodayDateString()}
                  value={toDateInputValue(possessionDate)}
                  onChange={e => {
                    const val = e.target.value;
                    const todayStr = getTodayDateString();
                    if (val && val < todayStr) {
                      setPossessionDate(todayStr);
                      return;
                    }
                    setPossessionDate(val);
                  }}
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none dark:[color-scheme:dark]"
                />
              </div>
            </div>

            {/* Project Showcase & Gallery Images (Stored in DB & CDN) */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-[#050505] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                    Project Cover &amp; Gallery Photos (Stored in DB &amp; CDN)
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Upload architectural renders, elevation views, or site photos (up to 6 images, 5 MB each).
                  </p>
                </div>
                <label className="px-3.5 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-90 shrink-0">
                  <UploadCloud className="w-3.5 h-3.5" />
                  {isUploadingGalleryImg ? 'Uploading to DB...' : 'Upload Project Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingGalleryImg || galleryImages.length >= 6}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > MAX_DOC_BYTES) {
                        setUploadError('Project photo must be under 5 MB.');
                        return;
                      }
                      setIsUploadingGalleryImg(true);
                      setUploadError(null);
                      try {
                        const res = selectedProjectId
                          ? await apiService.uploadProjectImage(selectedProjectId, file, activeTenant?.id)
                          : await apiService.uploadImage(file, 'project', undefined, activeTenant?.id);
                        const cdnUrl = resolveCdnAssetUrl(res?.cdn_url || res?.image_url || res?.url || '');
                        if (cdnUrl) {
                          setGalleryImages(prev => [...prev.slice(0, 5), cdnUrl]);
                        }
                      } catch (err: any) {
                        setUploadError(err?.message || 'Failed to upload project image to database.');
                      } finally {
                        setIsUploadingGalleryImg(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>

              {galleryImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-1">
                  {galleryImages.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-[#1F1F22] bg-black group"
                    >
                      <img
                        src={resolveCdnAssetUrl(imgUrl)}
                        alt={`Project gallery ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setGalleryImages(prev => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 p-1 rounded-md bg-rose-600 text-white opacity-80 group-hover:opacity-100 cursor-pointer"
                        title="Remove Photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {wizardStep === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                {propertyType} Characteristics & Configurations
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mb-3">
                Select unit/space types and structural details buyers will ask your AI sales assistant about.
              </p>

              <div className="flex flex-wrap gap-2 mb-3">
                {activeTypeConfig.defaultConfigs.map(cfg => {
                  const active = unitTypes.includes(cfg);
                  return (
                    <button
                      key={cfg}
                      type="button"
                      onClick={() => toggleChip(unitTypes, setUnitTypes, cfg)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black border-transparent'
                          : 'bg-slate-50 dark:bg-[#050505] text-slate-600 dark:text-neutral-300 border-slate-200 dark:border-[#1F1F22]'
                      }`}
                    >
                      {cfg}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={customUnitInput}
                  onChange={e => setCustomUnitInput(e.target.value)}
                  placeholder="Add custom config (e.g. Corner Shop 450 sqft)"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddCustomUnitType}
                  className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-[#141414] border border-slate-300 dark:border-[#1F1F22] text-xs font-semibold cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Blocks / Towers / Floors
                </label>
                <input
                  type="text"
                  value={totalFloorsOrBlocks}
                  onChange={e => setTotalFloorsOrBlocks(e.target.value)}
                  placeholder="e.g. 3 Towers · 18 Floors or 40 Shops"
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Carpet / Plot Area Range (sq.ft.)
                </label>
                <input
                  type="text"
                  value={areaRangeSqFt}
                  onChange={e => setAreaRangeSqFt(e.target.value)}
                  placeholder="e.g. 420 - 2,400 sq.ft."
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Handover / Furnishing Spec
                </label>
                <select
                  value={furnishingStatus}
                  onChange={e => setFurnishingStatus(e.target.value)}
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Unfurnished / Bare Shell">Unfurnished / Bare Shell</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Fully Furnished">Fully Furnished</option>
                  <option value="Plug & Play Commercial">Plug & Play Commercial</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Parking & Frontage Characteristics
                </label>
                <input
                  type="text"
                  value={parkingDetails}
                  onChange={e => setParkingDetails(e.target.value)}
                  placeholder="e.g. 2 Covered Stilt + Visitor Surface Parking, 60ft Road"
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase block mb-1.5">
                  Facing Options
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FACING_PRESETS.map(face => {
                    const active = facingOptions.includes(face);
                    return (
                      <button
                        key={face}
                        type="button"
                        onClick={() => toggleChip(facingOptions, setFacingOptions, face)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          active
                            ? 'bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black border-transparent'
                            : 'bg-slate-50 dark:bg-[#050505] text-slate-600 dark:text-neutral-400 border-slate-200 dark:border-[#1F1F22]'
                        }`}
                      >
                        {face}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pricing & Inventory */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-200 dark:border-[#1F1F22]">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-sky-500" /> Min Price (₹L)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={minPrice}
                  onKeyDown={e => blockNonNumericKeyDown(e, true)}
                  onChange={e => setMinPrice(sanitizeDecimalInput(e.target.value))}
                  placeholder="0"
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Max Price (₹L)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={maxPrice}
                  onKeyDown={e => blockNonNumericKeyDown(e, true)}
                  onChange={e => setMaxPrice(sanitizeDecimalInput(e.target.value))}
                  placeholder="0"
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Total Units
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={totalUnits}
                  onKeyDown={e => blockNonNumericKeyDown(e, false)}
                  onChange={e => setTotalUnits(sanitizeIntegerInput(e.target.value))}
                  placeholder="0"
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase">
                  Available Units
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={availableUnits}
                  onKeyDown={e => blockNonNumericKeyDown(e, false)}
                  onChange={e => setAvailableUnits(sanitizeIntegerInput(e.target.value))}
                  placeholder="0"
                  className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-mono font-bold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            {/* Amenities */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 uppercase block">
                Amenities & Complex Facilities
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {AMENITY_PRESETS.map(am => {
                  const active = parsedAmenitiesList.includes(am);
                  return (
                    <button
                      key={am}
                      type="button"
                      onClick={() => toggleAmenityChip(am)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        active
                          ? 'bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black border-transparent'
                          : 'bg-slate-50 dark:bg-[#050505] text-slate-600 dark:text-neutral-400 border-slate-200 dark:border-[#1F1F22]'
                      }`}
                    >
                      {am}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={amenitiesInput}
                onChange={e => setAmenitiesInput(e.target.value)}
                placeholder="Or enter comma-separated amenities..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>
        )}

        {wizardStep === 3 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-sky-600 dark:text-[#00E5FF]" />
                  5 Core Project PDFs (Max 5 MB Each)
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Attach up to 5 PDFs for <strong>{name || 'this project'}</strong> matching each slot: Brochure, Price Sheet, Floor Plan, RERA Doc, and Payment Plan.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold watt-mono bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-[#00E5FF] shrink-0">
                {queuedSlotList.length} / 5 Queued
              </span>
            </div>

            {uploadError && (
              <div className="p-3.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Preview of All Entered Details Before Creating / Saving */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-[#00E5FF]">
                  Preview of Entered Project Details
                </h4>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                  Review before saving
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Project &amp; Category</span>
                  <span className="font-semibold text-slate-900 dark:text-white block truncate">
                    {name || '—'} ({propertyType})
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Location &amp; City</span>
                  <span className="font-semibold text-slate-900 dark:text-white block truncate">
                    {location || '—'}{city ? `, ${city}` : ''}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Status &amp; Possession</span>
                  <span className="font-semibold text-slate-900 dark:text-white block truncate">
                    {status}{possessionDate ? ` • ${possessionDate}` : ''}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Price Range &amp; Units</span>
                  <span className="font-semibold text-slate-900 dark:text-white watt-mono block truncate">
                    {minPrice || maxPrice ? `₹${minPrice || 0}L – ₹${maxPrice || 0}L` : 'Not set'} • {availableUnits || 0}/{totalUnits || 0} units
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Configurations &amp; Area</span>
                  <span className="font-semibold text-slate-900 dark:text-white block truncate">
                    {unitTypes.length ? unitTypes.join(', ') : '—'}{areaRangeSqFt ? ` • ${areaRangeSqFt}` : ''}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">RERA &amp; Amenities</span>
                  <span className="font-semibold text-slate-900 dark:text-white block truncate">
                    {reraId || 'No RERA ID'} • {parsedAmenitiesList.length} amenities
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {PROJECT_DOCUMENT_SLOTS.map(slot => {
                const queued = slotFiles[slot.category];
                const slotErr = slotErrors[slot.category];
                const activeProjectObj =
                  mode === 'edit' && selectedProjectId
                    ? projects.find(p => p.id === selectedProjectId)
                    : undefined;
                const existingDoc = activeProjectObj?.documents?.find(
                  d => normalizeSlotCategory(d.category) === slot.category
                );

                return (
                  <div
                    key={slot.key}
                    className={`p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      queued
                        ? 'bg-emerald-50/40 dark:bg-[#05140A] border-emerald-300 dark:border-[#32D74B]/50'
                        : slotErr
                          ? 'bg-rose-50/40 dark:bg-[#1A0808] border-rose-300 dark:border-[#FF453A]/60'
                          : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-[#1F1F22]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{slot.label}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-300">
                          {slot.category}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 dark:text-neutral-500 watt-mono">
                          {slot.acceptHint}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400">{slot.desc}</p>

                      {queued && (
                        <div className="flex items-center gap-2 pt-1 text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-[#32D74B] shrink-0" />
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {queued.file.name}
                          </span>
                          <span className="text-[10px] text-emerald-600 dark:text-[#32D74B] watt-mono shrink-0">
                            {queued.sizeLabel} / 5.00 MB
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenSlotReview({
                                title: queued.title,
                                category: slot.category,
                                fileName: queued.file.name,
                                sizeLabel: queued.sizeLabel,
                              })
                            }
                            className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] text-[10px] font-bold hover:opacity-80 cursor-pointer"
                          >
                            Review
                          </button>
                        </div>
                      )}

                      {!queued && existingDoc && (
                        <div className="flex items-center gap-2 pt-1 text-[11px] text-sky-700 dark:text-[#00E5FF]">
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Indexed: <strong>{existingDoc.name}</strong> ({existingDoc.fileSize})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenSlotReview({
                                title: existingDoc.name,
                                category: slot.category,
                                fileName: existingDoc.name,
                                sizeLabel: existingDoc.fileSize,
                                docId: existingDoc.id,
                                chunksCount: existingDoc.vectorChunks,
                              })
                            }
                            className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-[#00E5FF]/10 text-sky-700 dark:text-[#00E5FF] text-[10px] font-bold hover:opacity-80 cursor-pointer shrink-0"
                          >
                            Review PDF
                          </button>
                        </div>
                      )}

                      {slotErr && (
                        <p className="text-[11px] font-semibold text-rose-600 dark:text-[#FF453A] pt-1">{slotErr}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label className="relative px-3.5 py-2 rounded-xl border border-slate-300 dark:border-[#1F1F22] bg-white dark:bg-black hover:border-sky-500 dark:hover:border-[#00E5FF] text-xs font-semibold text-slate-800 dark:text-white cursor-pointer flex items-center gap-1.5 transition">
                        <UploadCloud className="w-3.5 h-3.5 text-sky-600 dark:text-[#00E5FF]" />
                        <span>{queued || existingDoc ? 'Replace PDF' : 'Upload PDF'}</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={e => {
                            const f = e.target.files?.[0] || null;
                            handleSelectSlotFile(slot.category, f);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>

                      {queued && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSlotFile(slot.category)}
                          className="p-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Remove queued file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#1F1F22] flex items-center justify-between gap-3">
          <div>
            {wizardStep > 1 ? (
              <button
                type="button"
                onClick={() => setWizardStep(s => (s - 1) as 1 | 2 | 3)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#1F1F22] text-slate-700 dark:text-white text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#141414] transition flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Previous
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetToCreate}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#1F1F22] text-slate-600 dark:text-neutral-400 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {wizardStep < 3 && (
              <button
                type="button"
                disabled={isSaving || !name.trim() || !location.trim() || !city.trim()}
                onClick={() => (mode === 'edit' ? setShowConfirmModifyModal(true) : executeCreateProject())}
                className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{mode === 'edit' ? 'Save Now' : 'Create Project Now'}</span>
              </button>
            )}
            {wizardStep < 3 ? (
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 dark:bg-[#32D74B] text-white dark:text-black text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{mode === 'edit' ? 'Save Project & Upload Docs' : 'Create Project & Upload Docs'}</span>
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Modification Confirmation Modal */}
      {showConfirmModifyModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Save Project Changes?</h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Update specifications for <strong>"{name}"</strong> ({propertyType})
                {queuedSlotList.length > 0 ? ` and upload ${queuedSlotList.length} queued document(s)` : ''}?
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmModifyModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-700 dark:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeConfirmModify}
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold cursor-pointer"
                >
                  Confirm & Save
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {reviewingDoc &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-[#00E5FF]">
                    {reviewingDoc.category} • {reviewingDoc.sizeLabel} / 5.00 MB
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{reviewingDoc.fileName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewingDoc(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#141414] text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] max-h-64 overflow-y-auto text-xs font-mono text-slate-700 dark:text-neutral-300 whitespace-pre-wrap leading-relaxed">
                {reviewingDoc.loading ? 'Loading extracted PDF review...' : reviewingDoc.contentText}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setReviewingDoc(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold cursor-pointer"
                >
                  Close Review
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ActionFeedbackModal
        feedback={createFeedback}
        onClose={() => setCreateFeedback(null)}
        secondaryAction={
          onNavigateTab
            ? {
                label: 'Open Documents →',
                onClick: () => {
                  setCreateFeedback(null);
                  onNavigateTab('b_documents');
                },
              }
            : undefined
        }
      />

      <ActionFeedbackModal
        feedback={modifyFeedback}
        onClose={() => setModifyFeedback(null)}
        secondaryAction={
          onNavigateTab
            ? {
                label: 'Back to Catalogue',
                onClick: () => {
                  setModifyFeedback(null);
                  handleBackToCatalogue();
                },
              }
            : undefined
        }
      />
    </div>
  );
};
