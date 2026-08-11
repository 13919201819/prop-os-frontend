import React, { useState } from 'react';
import {
  X,
  Upload,
  FileText,
  Building,
  CheckCircle2,
  Sparkles,
  Plus,
  Layers,
  MapPin,
  ShieldCheck,
  Calendar,
  IndianRupee
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CreateProjectModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { addNewProject } = useApp();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [reraId, setReraId] = useState('');
  const [possessionDate, setPossessionDate] = useState('Dec 2028');
  
  const [minPrice, setMinPrice] = useState(85);
  const [maxPrice, setMaxPrice] = useState(185);
  const [availableUnits, setAvailableUnits] = useState(120);

  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; size: string; status: string }[]>([]);

  if (!isOpen) return null;

  const handleFileUploadSimulate = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploadedFiles(prev => [
        ...prev,
        { name: file.name, size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`, status: 'Indexed (Vectorized)' }
      ]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addNewProject({
      name: name || 'Prestige Horizon Sky',
      tagline: tagline || 'Exclusive Sky Residences overlooking the City Lakes.',
      location: location || 'Whitefield Corridor',
      city: city || 'Bengaluru',
      reraId: reraId || 'PRM/KA/RERA/1251/310/PR/240801',
      priceRange: `₹${minPrice}L - ₹${maxPrice}L`,
      minPriceLakhs: minPrice,
      maxPriceLakhs: maxPrice,
      availableUnits,
      possessionDate
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 my-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
              <Building className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Create New Property Project</h3>
              <p className="text-xs text-slate-400">Step {step} of 4 • Configure property details & sales assistant setup</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wizard Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Step 1: General Property Details</h4>
              
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Project Name</label>
                <input
                  type="text"
                  placeholder="e.g. DLF Park Heights"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Tagline / Positioning</label>
                <input
                  type="text"
                  placeholder="e.g. Ultra Luxury 3 & 4 BHK Sky Residences"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase">Location / Locality</label>
                  <input
                    type="text"
                    placeholder="e.g. Sector 63, Golf Course Ext"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Gurugram"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase">RERA Registration ID</label>
                  <input
                    type="text"
                    placeholder="HRERA-GGM-1420-2026"
                    value={reraId}
                    onChange={(e) => setReraId(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase">Possession Date</label>
                  <input
                    type="text"
                    placeholder="Dec 2028"
                    value={possessionDate}
                    onChange={(e) => setPossessionDate(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Step 2: Inventory & Pricing Slabs</h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase">Starting Price (Lakhs)</label>
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(Number(e.target.value))}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase">Max Price (Lakhs)</label>
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Available Units in Inventory</label>
                <input
                  type="number"
                  value={availableUnits}
                  onChange={(e) => setAvailableUnits(Number(e.target.value))}
                  className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Step 3: Upload Project Documents & Brochures</h4>
              
              <div className="p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 relative bg-slate-50 dark:bg-slate-850">
                <Upload className="w-8 h-8 text-brand-500 mx-auto" />
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Drag & Drop PDF Brochure or Price Sheet</p>
                <p className="text-[10px] text-slate-400">Supports PDF, DOCX, XLSX (Max 25MB)</p>
                <input
                  type="file"
                  onChange={handleFileUploadSimulate}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </div>

              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Uploaded Project Documents</span>
                  {uploadedFiles.map((file, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-brand-500" />
                        <span className="font-bold text-slate-800 dark:text-slate-200">{file.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
                        {file.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Step 4: Amenities & Final Confirmation</h4>
              
              <div className="p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 space-y-2 text-xs">
                <span className="font-bold text-brand-600 dark:text-brand-400 block">Digital Sales Assistant Ready</span>
                <p className="text-slate-600 dark:text-slate-300">
                  Once created, your digital sales assistant will immediately learn from the uploaded brochure to answer buyer questions 24/7.
                </p>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(s => (s - 1) as any)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                Back
              </button>
            ) : <div />}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(s => (s + 1) as any)}
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs"
              >
                Next Step
              </button>
            ) : (
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/30 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Create Project & Launch Sales Assistant
              </button>
            )}
          </div>

        </form>

      </div>
    </div>
  );
};
