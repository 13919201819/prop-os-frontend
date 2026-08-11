import React, { useState } from 'react';
import {
  CalendarCheck,
  Clock,
  User,
  Phone,
  Mail,
  UserCheck,
  CheckCircle2,
  CalendarPlus,
  CalendarDays,
  XCircle,
  AlertCircle,
  SlidersHorizontal,
  Lock,
  Unlock,
  Building
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SiteVisitBooking, FlatConfig } from '../../types';

export const BookingsCalendar: React.FC = () => {
  const {
    bookings,
    assignSalesExecToBooking,
    createSiteVisitBooking,
    rescheduleSiteVisitBooking,
    cancelSiteVisitBooking,
    projects,
    activeProject,
    salesExecutives
  } = useApp();

  const [selectedBooking, setSelectedBooking] = useState<SiteVisitBooking | null>(bookings[0] || null);
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'TOMORROW' | 'UPCOMING'>('ALL');
  const [assignmentToast, setAssignmentToast] = useState<string | null>(null);

  // Today's date string for min date restriction (Past dates NOT allowed)
  const todayStr = new Date().toISOString().split('T')[0]; // e.g. '2026-08-05'
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  // Manual Scheduler Modal State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  // Reschedule Modal State
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleTime, setRescheduleTime] = useState('03:00 PM');

  // Cancel Modal State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Buyer requested date change');

  // Availability Management Modal State (Builder & Sales Exec Slot Management)
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false);
  const [selectedExecForSlot, setSelectedExecForSlot] = useState<string>(
    salesExecutives && salesExecutives.length > 0 ? salesExecutives[0].id : 'exec-1'
  );
  // Map of blocked slots: key `${execId}_${date}_${time}` -> boolean
  const [blockedSlotsMap, setBlockedSlotsMap] = useState<Record<string, boolean>>({});

  // Form state for manual booking
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [projectId, setProjectId] = useState(activeProject?.id || '');
  const [visitDate, setVisitDate] = useState(todayStr);
  const [visitTime, setVisitTime] = useState('03:00 PM');
  const [visitorsCount, setVisitorsCount] = useState(2);
  const [preferredConfig, setPreferredConfig] = useState<FlatConfig>('3 BHK');
  const [assignedSalesExecId, setAssignedSalesExecId] = useState<string>(
    salesExecutives && salesExecutives.length > 0 ? salesExecutives[0].id : 'exec-1'
  );
  const [notes, setNotes] = useState('');

  // Standard Available Time Slots
  const TIME_SLOTS = [
    '10:00 AM',
    '11:30 AM',
    '02:00 PM',
    '03:30 PM',
    '05:00 PM',
    '06:30 PM'
  ];

  // Helper to check if a time slot is already booked
  const getBookedSlotsForDate = (date: string, execId?: string) => {
    return bookings
      .filter(b => b.visitDate === date && b.status !== 'Cancelled' && (!execId || b.assignedSalesExecId === execId))
      .map(b => b.visitTime);
  };

  // Check if slot is blocked by executive availability
  const isSlotBlockedByExec = (execId: string, date: string, time: string) => {
    return !!blockedSlotsMap[`${execId}_${date}_${time}`];
  };

  // Toggle slot availability for sales executive
  const toggleSlotAvailability = (execId: string, date: string, time: string) => {
    const key = `${execId}_${date}_${time}`;
    setBlockedSlotsMap(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
    showToast(`Updated slot availability for ${time}`);
  };

  // Filtered bookings
  const filteredBookings = bookings.filter(b => {
    if (dateFilter === 'TODAY') return b.visitDate === todayStr;
    if (dateFilter === 'TOMORROW') return b.visitDate === tomorrowStr;
    if (dateFilter === 'UPCOMING') return b.visitDate > tomorrowStr;
    return true;
  });

  const showToast = (msg: string) => {
    setAssignmentToast(msg);
    setTimeout(() => setAssignmentToast(null), 3500);
  };

  const handleAssignSalesExec = (bookingId: string, execId: string) => {
    const exec = salesExecutives.find(e => e.id === execId || e.name === execId);
    const execName = exec ? exec.name : execId;
    const realExecId = exec ? exec.id : execId;

    assignSalesExecToBooking(bookingId, execName, realExecId);
    if (selectedBooking && selectedBooking.id === bookingId) {
      setSelectedBooking({ ...selectedBooking, assignedSalesExec: execName, assignedSalesExecId: realExecId });
    }
    showToast(`Assigned ${execName} to site visit #${bookingId}`);
  };

  const handleCreateManualBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerPhone.trim()) return;

    // Past date safety check
    if (visitDate < todayStr) {
      showToast('Error: Past dates cannot be selected for site visits.');
      return;
    }

    const proj = projects.find(p => p.id === projectId) || activeProject;
    const selectedExec = salesExecutives.find(e => e.id === assignedSalesExecId) || salesExecutives[0];

    const created = await createSiteVisitBooking({
      projectId: proj?.id || activeProject.id,
      projectName: proj?.name || activeProject.name,
      buyerName,
      buyerPhone,
      buyerEmail: buyerEmail || `${buyerName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      visitDate,
      visitTime,
      visitorsCount,
      preferredConfig,
      assignedSalesExec: selectedExec ? selectedExec.name : 'Sales Executive',
      assignedSalesExecId: selectedExec ? selectedExec.id : assignedSalesExecId,
      bookingType: 'Manual',
      source: 'Manual Builder Entry',
      notes: notes || 'Manually scheduled by Builder Admin with dedicated sales escort.'
    });

    setIsScheduleModalOpen(false);
    setSelectedBooking(created);

    // Reset Form
    setBuyerName('');
    setBuyerPhone('');
    setBuyerEmail('');
    setNotes('');
    showToast(`Site visit for "${created.buyerName}" scheduled & assigned to ${selectedExec ? selectedExec.name : 'Executive'}!`);
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    if (rescheduleDate < todayStr) {
      showToast('Error: Past dates cannot be selected for rescheduling.');
      return;
    }

    await rescheduleSiteVisitBooking(selectedBooking.id, rescheduleDate, rescheduleTime);
    setSelectedBooking({
      ...selectedBooking,
      visitDate: rescheduleDate,
      visitTime: rescheduleTime,
      status: 'Rescheduled'
    });
    setIsRescheduleModalOpen(false);
    showToast(`Site Visit #${selectedBooking.id} rescheduled to ${rescheduleDate} @ ${rescheduleTime}`);
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;
    await cancelSiteVisitBooking(selectedBooking.id, cancelReason);
    setSelectedBooking({
      ...selectedBooking,
      status: 'Cancelled'
    });
    setIsCancelModalOpen(false);
    showToast(`Site Visit #${selectedBooking.id} cancelled successfully.`);
  };

  const getRelativeDateBadge = (vDate: string) => {
    if (vDate === todayStr) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
          TODAY
        </span>
      );
    }
    if (vDate === tomorrowStr) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
          TOMORROW
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-500/15 text-slate-600 dark:text-slate-400 border border-slate-500/30">
        {vDate}
      </span>
    );
  };

  const bookedSlotsForSelected = getBookedSlotsForDate(visitDate, assignedSalesExecId);
  const rescheduleBookedSlots = selectedBooking ? getBookedSlotsForDate(rescheduleDate, selectedBooking.assignedSalesExecId) : [];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {assignmentToast && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-emerald-500/40 flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{assignmentToast}</span>
        </div>
      )}

      {/* Top Controls Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-emerald-500" /> Site Visit Logistics & Schedule
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage buyer tours, assign executive UUIDs, check slot availability, reschedule, or cancel bookings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAvailabilityModalOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs transition-all flex items-center gap-2 shadow-sm"
          >
            <SlidersHorizontal className="w-4 h-4 text-brand-500" /> Executive Availability
          </button>

          <button
            onClick={() => setIsScheduleModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
          >
            <CalendarPlus className="w-4 h-4" /> Schedule Visit
          </button>
        </div>
      </div>

      {/* Main Grid: Left Bookings List (1 col), Right Detail View (2 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Bookings List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Bookings ({filteredBookings.length})
            </span>
            <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              {(['ALL', 'TODAY', 'TOMORROW', 'UPCOMING'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setDateFilter(filter)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    dateFilter === filter
                      ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
              No site visits found for this filter.
            </div>
          ) : (
            filteredBookings.map((b) => {
              const isSelected = selectedBooking?.id === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedBooking(b)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-500/40 shadow-md ring-1 ring-emerald-500/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {b.buyerName}
                    </span>
                    {getRelativeDateBadge(b.visitDate)}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                      <span>{b.visitTime}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Config: {b.preferredConfig}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                      Assigned: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{b.assignedSalesExec}</strong>
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      b.status === 'Cancelled'
                        ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20'
                        : b.status === 'Rescheduled'
                        ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20'
                        : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                    }`}>
                      {b.status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Booking Details & Sales Exec Assignment (2 cols) */}
        {selectedBooking ? (
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Visit Confirmation #{selectedBooking.id}
                  </h3>
                  {getRelativeDateBadge(selectedBooking.visitDate)}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Project: <strong className="text-slate-800 dark:text-slate-200">{selectedBooking.projectName}</strong> | Type: <strong className="text-emerald-500">{selectedBooking.bookingType || 'Manual'}</strong>
                </p>
              </div>

              {/* Assign Sales Executive Dropdown */}
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <div className="text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">ASSIGNED SALES EXECUTIVE</span>
                  <select
                    value={selectedBooking.assignedSalesExecId || selectedBooking.assignedSalesExec}
                    onChange={(e) => handleAssignSalesExec(selectedBooking.id, e.target.value)}
                    className="bg-transparent text-xs font-extrabold text-emerald-500 focus:outline-none cursor-pointer pr-2"
                  >
                    {salesExecutives && salesExecutives.length > 0 ? (
                      salesExecutives.map(exec => (
                        <option key={exec.id} value={exec.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-normal">
                          {exec.name}
                        </option>
                      ))
                    ) : (
                      <option value="exec-1">Rohan Sharma</option>
                    )}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Buyer Contact</span>
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <User className="w-4 h-4 text-emerald-500" /> {selectedBooking.buyerName}
                </p>
                <p className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-mono">
                  <Phone className="w-4 h-4 text-slate-400" /> {selectedBooking.buyerPhone}
                </p>
                <p className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-slate-400" /> {selectedBooking.buyerEmail}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Visit Logistics</span>
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400" /> Scheduled: <strong className="text-emerald-600 dark:text-emerald-400">{selectedBooking.visitDate} @ {selectedBooking.visitTime}</strong>
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  Group Size: <strong className="text-slate-900 dark:text-white">{selectedBooking.visitorsCount} People</strong>
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  Interested Unit: <strong className="text-slate-900 dark:text-white">{selectedBooking.preferredConfig}</strong>
                </p>
              </div>
            </div>

            {selectedBooking.notes && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs">
                <span className="font-bold text-emerald-600 dark:text-emerald-400 block mb-1">Visit Instruction & Executive Notes</span>
                <p className="text-slate-800 dark:text-slate-200">"{selectedBooking.notes}"</p>
              </div>
            )}

            {/* Action Buttons: Reschedule & Cancel APIs */}
            <div className="flex gap-3 justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => {
                  setRescheduleDate(selectedBooking.visitDate < todayStr ? todayStr : selectedBooking.visitDate);
                  setRescheduleTime(selectedBooking.visitTime);
                  setIsRescheduleModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
              >
                <CalendarDays className="w-4 h-4 text-amber-500" /> Reschedule Visit
              </button>
              <button
                onClick={() => setIsCancelModalOpen(true)}
                className="px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-bold flex items-center gap-1.5"
              >
                <XCircle className="w-4 h-4 text-rose-500" /> Cancel Booking
              </button>
            </div>

          </div>
        ) : (
          <div className="lg:col-span-2 p-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-xs">
            Select a site visit booking to view buyer details and assigned sales executive.
          </div>
        )}

      </div>

      {/* Modal 1: Manual Site Visit Scheduler */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateManualBooking} className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarPlus className="w-5 h-5 text-emerald-500" /> Schedule Site Visit & Assign Executive
              </h3>
              <span className="text-xs text-slate-400 font-medium">Builder manual visit dispatch</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Buyer Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vikramaditya Roy"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="+91 98765 43210"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="vikram@example.com"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Project</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Visit Date (Upcoming Only) *</label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Visit Time Slot *</label>
                <select
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  {TIME_SLOTS.map(slot => {
                    const isBooked = bookedSlotsForSelected.includes(slot);
                    const isBlocked = isSlotBlockedByExec(assignedSalesExecId, visitDate, slot);
                    const isDisabled = isBooked || isBlocked;
                    return (
                      <option key={slot} value={slot} disabled={isDisabled}>
                        {slot} {isBooked ? '(Already Booked)' : isBlocked ? '(Off-Duty / Unavailable)' : '(Available)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Preferred Flat Config</label>
                <select
                  value={preferredConfig}
                  onChange={(e) => setPreferredConfig(e.target.value as FlatConfig)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Assign Sales Executive *</label>
                <select
                  value={assignedSalesExecId}
                  onChange={(e) => setAssignedSalesExecId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-extrabold text-emerald-600 dark:text-emerald-400"
                >
                  {salesExecutives.map(exec => (
                    <option key={exec.id} value={exec.id}>{exec.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Special Escort Instructions / Notes</label>
              <textarea
                rows={2}
                placeholder="Prepare sample flat keys & pre-approval folder prior to visit."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-xs shadow-md hover:bg-emerald-500"
              >
                Schedule & Assign Escort
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Reschedule Site Visit */}
      {isRescheduleModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleRescheduleSubmit} className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-amber-500" /> Reschedule Visit #{selectedBooking.id}
              </h3>
              <button type="button" onClick={() => setIsRescheduleModalOpen(false)} className="text-slate-400 text-xs font-bold">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">New Visit Date (Upcoming Only)</label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">New Time Slot</label>
                <select
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  {TIME_SLOTS.map(slot => {
                    const isBooked = rescheduleBookedSlots.includes(slot);
                    const isBlocked = selectedBooking.assignedSalesExecId ? isSlotBlockedByExec(selectedBooking.assignedSalesExecId, rescheduleDate, slot) : false;
                    const isDisabled = isBooked || isBlocked;
                    return (
                      <option key={slot} value={slot} disabled={isDisabled}>
                        {slot} {isBooked ? '(Already Booked)' : isBlocked ? '(Off-Duty)' : '(Available)'}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsRescheduleModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-amber-600 text-white font-extrabold text-xs shadow-md hover:bg-amber-500"
              >
                Confirm Reschedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Cancel Site Visit */}
      {isCancelModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCancelSubmit} className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-500" /> Cancel Booking #{selectedBooking.id}
              </h3>
              <button type="button" onClick={() => setIsCancelModalOpen(false)} className="text-slate-400 text-xs font-bold">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to cancel the site visit for <strong className="text-slate-900 dark:text-white">{selectedBooking.buyerName}</strong>?
              </p>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Reason for Cancellation</label>
                <textarea
                  rows={2}
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Keep Booking
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-rose-600 text-white font-extrabold text-xs shadow-md hover:bg-rose-500"
              >
                Confirm Cancellation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 4: Executive Availability & Time Slot Management */}
      {isAvailabilityModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-brand-500" /> Executive Time Slot Availability
              </h3>
              <button type="button" onClick={() => setIsAvailabilityModalOpen(false)} className="text-slate-400 text-xs font-bold">✕</button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Select Sales Executive</label>
                  <select
                    value={selectedExecForSlot}
                    onChange={(e) => setSelectedExecForSlot(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-extrabold text-emerald-600 dark:text-emerald-400"
                  >
                    {salesExecutives.map(exec => (
                      <option key={exec.id} value={exec.id}>{exec.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Date</label>
                  <input
                    type="date"
                    min={todayStr}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="font-extrabold text-slate-800 dark:text-slate-200 block">
                  Time Slot Status ({visitDate})
                </span>
                <p className="text-[11px] text-slate-500">
                  Toggle slots to mark executives as Available or Off-Duty/Blocked for site visits.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                  {TIME_SLOTS.map(slot => {
                    const isBlocked = isSlotBlockedByExec(selectedExecForSlot, visitDate, slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleSlotAvailability(selectedExecForSlot, visitDate, slot)}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                          isBlocked
                            ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/30 text-rose-700 dark:text-rose-400'
                            : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        <div>
                          <span className="font-bold block text-xs">{slot}</span>
                          <span className="text-[10px] font-semibold">
                            {isBlocked ? 'Blocked / Off-Duty' : 'Available'}
                          </span>
                        </div>
                        {isBlocked ? (
                          <Lock className="w-4 h-4 text-rose-500 shrink-0" />
                        ) : (
                          <Unlock className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsAvailabilityModalOpen(false)}
                className="px-6 py-2 rounded-xl bg-slate-900 text-white font-extrabold text-xs shadow-md hover:bg-slate-800"
              >
                Done / Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
