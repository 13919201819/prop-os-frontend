import React, { useState, useEffect } from 'react';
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
  Building,
  Edit3,
  LayoutGrid,
  List,
  Eye,
  ArrowLeft,
  Check,
  Download,
  Trash2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../lib/api';
import { SiteVisitBooking, FlatConfig } from '../../types';
import { validateEmail, validatePhone, sanitizePhoneInput, blockNonPhoneKeyDown } from '../../lib/validators';
import { ActionFeedbackModal, ActionFeedbackData, dispatchCrudToast } from '../ui/ActionFeedbackModal';

export const BookingsCalendar: React.FC = () => {
  const {
    bookings,
    assignSalesExecToBooking,
    createSiteVisitBooking,
    updateSiteVisitBooking,
    rescheduleSiteVisitBooking,
    cancelSiteVisitBooking,
    deleteSiteVisitBooking,
    projects,
    activeProject,
    activeTenant,
    salesExecutives
  } = useApp();

  const projectBookings = bookings.filter(b => {
    if (activeProject?.id && activeProject.id !== 'none') {
      return !b.projectId || b.projectId === activeProject.id;
    }
    return true;
  });

  const [selectedBooking, setSelectedBooking] = useState<SiteVisitBooking | null>(projectBookings[0] || null);

  React.useEffect(() => {
    if (projectBookings && projectBookings.length > 0) {
      if (!selectedBooking || !projectBookings.some(b => b.id === selectedBooking.id)) {
        setSelectedBooking(projectBookings[0]);
      }
    } else {
      setSelectedBooking(null);
    }
  }, [bookings, activeProject?.id]);
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'TOMORROW' | 'UPCOMING'>('ALL');
  const [viewMode, setViewModeState] = useState<'cards' | 'structured'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_view_mode_bookings');
      if (saved === 'cards' || saved === 'structured') return saved;
    }
    return 'cards';
  });
  const setViewMode = (mode: 'cards' | 'structured') => {
    setViewModeState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_view_mode_bookings', mode);
    }
  };
  const [isDetailPageOpen, setIsDetailPageOpen] = useState(false);
  const [assignmentToast, setAssignmentToast] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<ActionFeedbackData | null>(null);

  // Today's date string for min date restriction (Past dates NOT allowed)
  const todayStr = new Date().toISOString().split('T')[0]; // e.g. '2026-08-05'
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const defaultExportEndStr = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

  // Date-range Download State (Strictly Today & Future — no past bookings considered)
  const [exportFromDate, setExportFromDate] = useState(todayStr);
  const [exportToDate, setExportToDate] = useState(defaultExportEndStr);
  const [exportError, setExportError] = useState<string | null>(null);

  // Navigation Page Mode ('list' | 'add' | 'edit') matching LeadManager flow (no entry pop-ups)
  const [pageMode, setPageMode] = useState<'list' | 'add' | 'edit'>('list');
  const [bookingFormError, setBookingFormError] = useState<string | null>(null);

  // Reschedule Modal State
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleTime, setRescheduleTime] = useState('03:00 PM');

  // Cancel Modal State & Delete Confirmation State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Buyer requested date change');
  const [deletingBooking, setDeletingBooking] = useState<SiteVisitBooking | null>(null);

  // Edit Logistics Form State
  const [editVisitorsCount, setEditVisitorsCount] = useState<number>(2);
  const [editPreferredConfig, setEditPreferredConfig] = useState<FlatConfig>('3 BHK');
  const [editAssignedExecId, setEditAssignedExecId] = useState<string>('');
  const [editVisitDate, setEditVisitDate] = useState<string>(todayStr);
  const [editVisitTime, setEditVisitTime] = useState<string>('03:00 PM');
  const [editNotes, setEditNotes] = useState<string>('');

  const openSchedulePage = () => {
    setBookingFormError(null);
    setBuyerName('');
    setBuyerPhone('');
    setBuyerEmail('');
    setNotes('');
    if ((!projectId || projectId === 'none') && projects.length > 0) {
      setProjectId(activeProject?.id && activeProject.id !== 'none' ? activeProject.id : projects[0].id);
    }
    if (salesExecutives.length > 0 && (!assignedSalesExecId || assignedSalesExecId === 'exec-1')) {
      setAssignedSalesExecId(salesExecutives[0].id);
    }
    if (!TIME_SLOTS.includes(visitTime)) {
      setVisitTime(TIME_SLOTS[0]);
    }
    setPageMode('add');
  };

  const openEditModal = (booking: SiteVisitBooking) => {
    setSelectedBooking(booking);
    setEditVisitorsCount(booking.visitorsCount || 2);
    setEditPreferredConfig((booking.preferredConfig as FlatConfig) || '3 BHK');
    setEditAssignedExecId(booking.assignedSalesExecId || (salesExecutives[0]?.id || ''));
    setEditVisitDate(booking.visitDate || todayStr);
    setEditVisitTime(booking.visitTime || '03:00 PM');
    setEditNotes(booking.notes || '');
    setPageMode('edit');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    if (editVisitDate < todayStr) {
      showToast('Error: Past dates cannot be selected for site visits.');
      return;
    }

    const exec = salesExecutives.find(ev => ev.id === editAssignedExecId);
    const execName = exec ? exec.name : (selectedBooking.assignedSalesExec || 'Sales Executive');

    const updatePayload: Partial<SiteVisitBooking> = {
      visitorsCount: editVisitorsCount,
      preferredConfig: editPreferredConfig,
      assignedSalesExecId: editAssignedExecId || selectedBooking.assignedSalesExecId,
      assignedSalesExec: execName,
      visitDate: editVisitDate,
      visitTime: editVisitTime,
      notes: editNotes
    };

    await updateSiteVisitBooking(selectedBooking.id, updatePayload);
    setSelectedBooking({
      ...selectedBooking,
      ...updatePayload
    });
    setPageMode('list');
    setActionFeedback({
      actionType: 'updated',
      title: 'Site Visit Updated!',
      subtitle: `Logistics for ${selectedBooking.buyerName}'s visit have been updated.`,
      details: [
        { label: 'Buyer', value: selectedBooking.buyerName },
        { label: 'Project', value: selectedBooking.projectName },
        { label: 'Schedule', value: `${editVisitDate} @ ${editVisitTime}` },
        { label: 'Assigned Exec', value: execName },
      ],
    });
  };

  // Availability Management Modal State (Builder & Sales Exec Slot Management)
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false);
  const [selectedExecForSlot, setSelectedExecForSlot] = useState<string>(
    salesExecutives && salesExecutives.length > 0 ? salesExecutives[0].id : 'exec-1'
  );
  // Map of blocked slots: key `${execId}_${date}_${time}` -> boolean, and holiday map `${date}` -> reason
  const [blockedSlotsMap, setBlockedSlotsMap] = useState<Record<string, boolean>>({});
  const [holidayDatesMap, setHolidayDatesMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    apiService
      .getSiteVisitAvailability(activeTenant?.id)
      .then((res: any) => {
        if (cancelled || !res) return;
        const nextBlocked: Record<string, boolean> = {};
        Object.entries(res.blocked_slots || {}).forEach(([k, times]) => {
          const idx = k.lastIndexOf(':');
          if (idx > 0 && Array.isArray(times)) {
            const exId = k.slice(0, idx);
            const dt = k.slice(idx + 1);
            times.forEach((tm: any) => {
              nextBlocked[`${exId}_${dt}_${tm}`] = true;
            });
          }
        });
        setBlockedSlotsMap(nextBlocked);
        setHolidayDatesMap(res.holidays || {});
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeTenant?.id]);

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

  // Check if slot or full date is blocked by executive availability / holiday
  const isSlotBlockedByExec = (execId: string, date: string, time: string) => {
    return Boolean(
      holidayDatesMap[date] ||
        blockedSlotsMap[`ALL_TEAM_${date}_ALL`] ||
        blockedSlotsMap[`${execId}_${date}_ALL`] ||
        blockedSlotsMap[`${execId}_${date}_${time}`]
    );
  };

  // Toggle slot availability for sales executive (persists to backend so chatbot respects it!)
  const toggleSlotAvailability = (execId: string, date: string, time: string) => {
    const key = `${execId}_${date}_${time}`;
    const nextBlocked = !blockedSlotsMap[key];
    setBlockedSlotsMap(prev => ({
      ...prev,
      [key]: nextBlocked,
    }));
    apiService
      .setSiteVisitAvailability({
        tenantId: activeTenant?.id,
        execId,
        date,
        time,
        blocked: nextBlocked,
        reason: nextBlocked ? 'Marked Off-Duty / Unavailable' : '',
      })
      .catch(() => {});
    showToast(`${nextBlocked ? 'Blocked' : 'Opened'} ${time} on ${date}`);
  };

  const toggleDateHoliday = (execId: string, date: string) => {
    const isAllTeam = execId === 'ALL_TEAM';
    const currentlyBlocked = isAllTeam
      ? Boolean(holidayDatesMap[date])
      : Boolean(blockedSlotsMap[`${execId}_${date}_ALL`]);
    const nextBlocked = !currentlyBlocked;
    if (isAllTeam) {
      setHolidayDatesMap(prev => {
        const next = { ...prev };
        if (nextBlocked) next[date] = 'Holiday / Sales Office Closed';
        else delete next[date];
        return next;
      });
    } else {
      setBlockedSlotsMap(prev => ({ ...prev, [`${execId}_${date}_ALL`]: nextBlocked }));
    }
    apiService
      .setSiteVisitAvailability({
        tenantId: activeTenant?.id,
        execId,
        date,
        time: 'ALL',
        blocked: nextBlocked,
        reason: isAllTeam ? 'Holiday / Sales Office Closed' : 'Executive on Leave / Holiday',
      })
      .catch(() => {});
    showToast(
      nextBlocked
        ? `Marked ${date} as ${isAllTeam ? 'Team Holiday' : 'Executive On Leave'}`
        : `Cleared holiday / leave for ${date}`
    );
  };

  // Filtered bookings (strictly scoped to activeProject)
  const filteredBookings = projectBookings.filter(b => {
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
    setActionFeedback({
      actionType: 'updated',
      title: 'Sales Executive Assigned!',
      subtitle: `${execName} is now assigned to escort this site visit.`,
      details: [
        { label: 'Booking ID', value: `#${bookingId}` },
        { label: 'Assigned Executive', value: execName },
      ],
    });
  };

  const handleCreateManualBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingFormError(null);
    if (!buyerName.trim()) {
      setBookingFormError('Buyer full name is required.');
      return;
    }

    const phoneRes = validatePhone(buyerPhone, { required: true, label: 'Phone number' });
    if (!phoneRes.valid) {
      setBookingFormError(phoneRes.error || 'Enter a valid phone number.');
      return;
    }
    const emailRes = validateEmail(buyerEmail, { required: false, label: 'Email address' });
    if (!emailRes.valid) {
      setBookingFormError(emailRes.error || 'Enter a valid email address.');
      return;
    }

    // Past date safety check
    if (visitDate < todayStr) {
      setBookingFormError('Past dates cannot be selected for site visits.');
      showToast('Error: Past dates cannot be selected for site visits.');
      return;
    }

    const proj = projects.find(p => p.id === projectId) || activeProject;
    const selectedExec = salesExecutives.find(e => e.id === assignedSalesExecId) || salesExecutives[0];

    const created = await createSiteVisitBooking({
      projectId: proj?.id || activeProject.id,
      projectName: proj?.name || activeProject.name,
      buyerName: buyerName.trim(),
      buyerPhone: phoneRes.normalized,
      buyerEmail: emailRes.normalized || `${buyerName.trim().toLowerCase().replace(/\s+/g, '.')}@example.com`,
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

    setPageMode('list');
    setIsDetailPageOpen(false);
    setSelectedBooking(created);

    // Reset Form
    setBuyerName('');
    setBuyerPhone('');
    setBuyerEmail('');
    setNotes('');
    setActionFeedback({
      actionType: 'created',
      title: 'Site Visit Scheduled!',
      subtitle: `Tour for "${created.buyerName}" booked and assigned to ${selectedExec ? selectedExec.name : 'Executive'}.`,
      details: [
        { label: 'Buyer Name', value: created.buyerName },
        { label: 'Project', value: created.projectName },
        { label: 'Date & Time', value: `${created.visitDate} @ ${created.visitTime}` },
        { label: 'Assigned Exec', value: selectedExec ? selectedExec.name : 'Executive' },
      ],
    });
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
    setActionFeedback({
      actionType: 'updated',
      title: 'Site Visit Rescheduled!',
      subtitle: `${selectedBooking.buyerName}'s visit moved to the new date and time.`,
      details: [
        { label: 'Buyer', value: selectedBooking.buyerName },
        { label: 'New Schedule', value: `${rescheduleDate} @ ${rescheduleTime}` },
        { label: 'Status', value: 'Rescheduled' },
      ],
    });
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
    setActionFeedback({
      actionType: 'deleted',
      title: 'Site Visit Cancelled',
      subtitle: `Booking for "${selectedBooking.buyerName}" has been marked cancelled.`,
      details: [
        { label: 'Buyer', value: selectedBooking.buyerName },
        { label: 'Original Slot', value: `${selectedBooking.visitDate} @ ${selectedBooking.visitTime}` },
        { label: 'Reason', value: cancelReason },
      ],
    });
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

  const getBookingDateYmd = (raw?: string) => (raw ? String(raw).split('T')[0].trim() : '');

  const getUpcomingBookingsInRange = (fromStr: string, toStr: string) => {
    const safeFrom = fromStr < todayStr ? todayStr : fromStr;
    const safeTo = toStr < todayStr ? todayStr : toStr;
    return bookings
      .filter(b => {
        const d = getBookingDateYmd(b.visitDate);
        if (!d) return false;
        // Strictly Today & Future only — never consider past bookings
        return d >= todayStr && d >= safeFrom && d <= safeTo;
      })
      .sort((a, b) => getBookingDateYmd(a.visitDate).localeCompare(getBookingDateYmd(b.visitDate)));
  };

  const upcomingInRange = getUpcomingBookingsInRange(exportFromDate, exportToDate);

  const handleExportFromChange = (val: string) => {
    setExportError(null);
    if (!val) return;
    if (val < todayStr) {
      setExportFromDate(todayStr);
      setExportError('Past dates are not allowed. Start date set to Today.');
      return;
    }
    setExportFromDate(val);
    if (exportToDate < val) {
      setExportToDate(val);
    }
  };

  const handleExportToChange = (val: string) => {
    setExportError(null);
    if (!val) return;
    if (val < todayStr) {
      setExportToDate(todayStr);
      setExportError('Past dates cannot be selected for download.');
      return;
    }
    if (val < exportFromDate) {
      setExportToDate(exportFromDate);
      setExportError('To Date cannot be earlier than From Date.');
      return;
    }
    setExportToDate(val);
  };

  const handleDownloadBookings = () => {
    setExportError(null);
    if (exportFromDate < todayStr || exportToDate < todayStr) {
      setExportError('Past dates are not allowed. Only today and upcoming site visits can be downloaded.');
      return;
    }
    if (exportToDate < exportFromDate) {
      setExportError('To Date must be on or after From Date.');
      return;
    }

    const rowsToExport = getUpcomingBookingsInRange(exportFromDate, exportToDate);
    if (rowsToExport.length === 0) {
      setExportError(`No upcoming bookings found between ${exportFromDate} and ${exportToDate}.`);
      return;
    }

    const headers = [
      'Booking ID',
      'Buyer Name',
      'Phone',
      'Email',
      'Project',
      'Visit Date',
      'Visit Time',
      'Visitors Count',
      'Preferred Config',
      'Assigned Executive',
      'Status',
      'Booking Type',
      'Notes',
    ];

    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const csvLines = [
      headers.join(','),
      ...rowsToExport.map(b =>
        [
          escapeCsv(b.id),
          escapeCsv(b.buyerName),
          escapeCsv(b.buyerPhone),
          escapeCsv(b.buyerEmail),
          escapeCsv(b.projectName),
          escapeCsv(getBookingDateYmd(b.visitDate)),
          escapeCsv(b.visitTime),
          escapeCsv(b.visitorsCount || 1),
          escapeCsv(b.preferredConfig),
          escapeCsv(b.assignedSalesExec || 'Unassigned'),
          escapeCsv(b.status),
          escapeCsv(b.bookingType || 'Manual'),
          escapeCsv(b.notes || ''),
        ].join(',')
      ),
    ];

    const csvBlob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(csvBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `PropOS_Site_Bookings_${exportFromDate}_to_${exportToDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);

    dispatchCrudToast({
      actionType: 'created',
      title: 'Site Bookings Exported!',
      subtitle: `Downloaded ${rowsToExport.length} upcoming booking(s) from ${exportFromDate} to ${exportToDate}.`,
    });
  };

  // ============================================================================
  // INLINE PAGE FLOW 1: SCHEDULE SITE VISIT (NO POP-UP, MATCHES LEADS FLOW)
  // ============================================================================
  if (pageMode === 'add') {
    return (
      <div className="p-4 md:p-6 max-w-7xl w-full mx-auto space-y-6 animate-in fade-in">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#0A0A0A] p-5 rounded-3xl border border-slate-200 dark:border-[#1F1F22] shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPageMode('list')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-black dark:hover:bg-[#141414] text-slate-700 dark:text-slate-300 text-xs font-extrabold transition flex items-center gap-1.5 border border-slate-200 dark:border-[#1F1F22] cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Bookings</span>
            </button>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-[#32D74B] flex items-center justify-center border border-emerald-500/20 shrink-0">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Schedule Site Visit &amp; Assign Executive
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Create a buyer tour booking and assign a dedicated sales executive escort.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <form onSubmit={handleCreateManualBooking} className="space-y-6">
            {bookingFormError && (
              <div className="p-3.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bookingFormError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Buyer Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vikramaditya Roy"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Phone Number * (10 Digits)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  placeholder="9876543210"
                  value={buyerPhone}
                  onKeyDown={blockNonPhoneKeyDown}
                  onChange={(e) => {
                    setBookingFormError(null);
                    setBuyerPhone(sanitizePhoneInput(e.target.value));
                  }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="vikram@example.com"
                  value={buyerEmail}
                  onChange={(e) => {
                    setBookingFormError(null);
                    setBuyerEmail(e.target.value);
                  }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Target Project
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Visit Date (Upcoming Only) *
                </label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Visit Time Slot *
                </label>
                <select
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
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
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Group Size / Visitors Count *
                </label>
                <select
                  value={visitorsCount}
                  onChange={(e) => setVisitorsCount(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value={1}>1 Person</option>
                  <option value={2}>2 People</option>
                  <option value={3}>3 People</option>
                  <option value={4}>4 People</option>
                  <option value={5}>5+ People</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Preferred Flat Config
                </label>
                <select
                  value={preferredConfig}
                  onChange={(e) => setPreferredConfig(e.target.value as FlatConfig)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Assign Sales Executive *
                </label>
                <select
                  value={assignedSalesExecId}
                  onChange={(e) => setAssignedSalesExecId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-extrabold text-emerald-600 dark:text-[#32D74B] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {salesExecutives.map(exec => (
                    <option key={exec.id} value={exec.id}>{exec.name} ({exec.role})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-[#1F1F22]">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Special Escort Instructions / Notes
              </label>
              <textarea
                rows={3}
                placeholder="Prepare sample flat keys & pre-approval folder prior to visit."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-[#1F1F22]">
              <button
                type="button"
                onClick={() => setPageMode('list')}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl text-xs font-extrabold text-white dark:text-black bg-emerald-600 dark:bg-[#32D74B] hover:opacity-90 shadow-lg shadow-emerald-500/20 transition cursor-pointer flex items-center gap-2"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Schedule &amp; Assign Escort</span>
              </button>
            </div>
          </form>
        </div>

        <ActionFeedbackModal feedback={actionFeedback} onClose={() => setActionFeedback(null)} />
      </div>
    );
  }

  // ============================================================================
  // INLINE PAGE FLOW 2: EDIT SITE VISIT LOGISTICS (NO POP-UP, MATCHES LEADS FLOW)
  // ============================================================================
  if (pageMode === 'edit' && selectedBooking) {
    return (
      <div className="p-4 md:p-6 max-w-7xl w-full mx-auto space-y-6 animate-in fade-in">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#0A0A0A] p-5 rounded-3xl border border-slate-200 dark:border-[#1F1F22] shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPageMode('list')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-black dark:hover:bg-[#141414] text-slate-700 dark:text-slate-300 text-xs font-extrabold transition flex items-center gap-1.5 border border-slate-200 dark:border-[#1F1F22] cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Bookings</span>
            </button>
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-[#00E5FF] flex items-center justify-center border border-sky-500/20 shrink-0">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Edit Booking: {selectedBooking.buyerName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Update visitor group size, preferred flat config, date, slot, and assigned sales escort.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <form onSubmit={handleEditSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Group Size / Visitors Count *
                </label>
                <select
                  value={editVisitorsCount}
                  onChange={(e) => setEditVisitorsCount(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value={1}>1 Person</option>
                  <option value={2}>2 People</option>
                  <option value={3}>3 People</option>
                  <option value={4}>4 People</option>
                  <option value={5}>5+ People</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Preferred Flat Config
                </label>
                <select
                  value={editPreferredConfig}
                  onChange={(e) => setEditPreferredConfig(e.target.value as FlatConfig)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Visit Date (Upcoming Only) *
                </label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={editVisitDate}
                  onChange={(e) => setEditVisitDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Visit Time Slot *
                </label>
                <select
                  value={editVisitTime}
                  onChange={(e) => setEditVisitTime(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  {TIME_SLOTS.map(slot => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Assign Sales Executive *
                </label>
                <select
                  value={editAssignedExecId}
                  onChange={(e) => setEditAssignedExecId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-extrabold text-emerald-600 dark:text-[#32D74B] focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  {salesExecutives.map(exec => (
                    <option key={exec.id} value={exec.id}>{exec.name} ({exec.role})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-[#1F1F22]">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Special Escort Instructions / Notes
              </label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-[#1F1F22]">
              <button
                type="button"
                onClick={() => setPageMode('list')}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-[#141414] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl text-xs font-extrabold text-white dark:text-black bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 shadow-lg transition cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Save Booking Changes</span>
              </button>
            </div>
          </form>
        </div>

        <ActionFeedbackModal feedback={actionFeedback} onClose={() => setActionFeedback(null)} />
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-6 w-full animate-in fade-in transition-colors">
      {/* Toast Notification */}
      {assignmentToast && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-emerald-500/40 flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{assignmentToast}</span>
        </div>
      )}

      {/* Top Controls Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-emerald-500 shrink-0" /> Site Visit Logistics & Schedule
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage buyer tours, assign executive UUIDs, check slot availability, reschedule, or cancel bookings.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22]">
            <button
              type="button"
              onClick={() => {
                setViewMode('cards');
                setIsDetailPageOpen(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('structured');
                setIsDetailPageOpen(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'structured'
                  ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm border border-slate-200 dark:border-[#2C2C2E]'
                  : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Structured
            </button>
          </div>

          <button
            onClick={() => setIsAvailabilityModalOpen(true)}
            className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs transition-all flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-brand-500 shrink-0" /> Availability
          </button>

          <button
            type="button"
            onClick={openSchedulePage}
            className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4 shrink-0" /> Schedule Visit
          </button>
        </div>
      </div>

      {/* Date-Range Download Bar (Today & Future Only — Past Excluded) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Download className="w-4 h-4 text-sky-600 dark:text-[#00E5FF] shrink-0" />
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Download Site Visit Schedule (Today &amp; Future Only)
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border border-emerald-200 dark:border-[#32D74B]/30">
                {upcomingInRange.length} Upcoming Match(es)
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-neutral-400">
              Select a date range from Today ({todayStr}) onwards. Past bookings before today are automatically excluded.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-end gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase mb-1">
                From Date (Min: Today)
              </label>
              <input
                type="date"
                min={todayStr}
                value={exportFromDate}
                onChange={(e) => handleExportFromChange(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-bold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase mb-1">
                To Date
              </label>
              <input
                type="date"
                min={exportFromDate < todayStr ? todayStr : exportFromDate}
                value={exportToDate}
                onChange={(e) => handleExportToChange(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] bg-slate-50 dark:bg-black text-xs font-bold text-slate-900 dark:text-white focus:border-sky-500 dark:focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadBookings}
              className="px-4 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black text-xs font-bold flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Download CSV ({upcomingInRange.length})</span>
            </button>
          </div>
        </div>

        {exportError && (
          <div className="p-2.5 rounded-r-xl bg-rose-50 dark:bg-[#1A0808] text-rose-700 dark:text-[#FF453A] border-l-4 border-rose-600 dark:border-[#FF453A] text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{exportError}</span>
          </div>
        )}
      </div>

      {/* VIEW MODE 1: PROJECT-CATALOG STYLE BOOKING CARDS */}
      {viewMode === 'cards' && isDetailPageOpen && selectedBooking && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] rounded-[16px] p-5 sm:p-6 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#1F1F22]">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsDetailPageOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-black dark:hover:bg-[#141414] border border-slate-200 dark:border-[#1F1F22] text-slate-700 dark:text-neutral-200 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  ← Back to Bookings
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">{selectedBooking.buyerName}</h3>
                    {getRelativeDateBadge(selectedBooking.visitDate)}
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                        selectedBooking.status === 'Cancelled'
                          ? 'bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] border-rose-200 dark:border-[#FF453A]/30'
                          : selectedBooking.status === 'Rescheduled'
                            ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                            : 'bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border-emerald-200 dark:border-[#32D74B]/30'
                      }`}
                    >
                      {selectedBooking.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                    Project: <strong className="text-slate-800 dark:text-white">{selectedBooking.projectName}</strong> • Visit #{selectedBooking.id}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 bg-slate-50 dark:bg-black p-2.5 rounded-xl border border-slate-200 dark:border-[#1F1F22] shrink-0">
                <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Assigned Executive</span>
                  <select
                    value={selectedBooking.assignedSalesExecId || selectedBooking.assignedSalesExec}
                    onChange={(e) => handleAssignSalesExec(selectedBooking.id, e.target.value)}
                    className="bg-transparent text-xs font-bold text-emerald-600 dark:text-[#32D74B] focus:outline-none cursor-pointer pr-2"
                  >
                    {salesExecutives.map(exec => (
                      <option key={exec.id} value={exec.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                        {exec.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Date &amp; Time Slot</span>
                <p className="font-mono font-bold text-sm text-slate-900 dark:text-white">{selectedBooking.visitDate}</p>
                <p className="text-amber-600 dark:text-amber-400 font-semibold">{selectedBooking.visitTime}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Buyer Contact</span>
                <p className="font-mono font-bold text-sm text-slate-900 dark:text-white">{selectedBooking.buyerPhone}</p>
                <p className="text-slate-500 dark:text-neutral-400 truncate">{selectedBooking.buyerEmail || '—'}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Configuration &amp; Group</span>
                <p className="font-bold text-sm text-sky-600 dark:text-[#00E5FF]">{selectedBooking.preferredConfig}</p>
                <p className="text-slate-500 dark:text-neutral-400">{selectedBooking.visitorsCount || 1} Visitor(s)</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Booking Source</span>
                <p className="font-bold text-sm text-slate-900 dark:text-white">{selectedBooking.bookingType || 'Manual'}</p>
                <p className="text-slate-500 dark:text-neutral-400 truncate">{selectedBooking.source || 'Builder Workspace'}</p>
              </div>
            </div>

            {selectedBooking.notes && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#1F1F22] text-xs space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Escort Instructions / Notes</span>
                <p className="text-slate-700 dark:text-neutral-200 leading-relaxed">{selectedBooking.notes}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-[#1F1F22]">
              <button
                type="button"
                onClick={() => openEditModal(selectedBooking)}
                className="px-4 py-2 rounded-xl bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Logistics
              </button>
              <button
                type="button"
                onClick={() => {
                  setRescheduleDate(selectedBooking.visitDate < todayStr ? todayStr : selectedBooking.visitDate);
                  setRescheduleTime(selectedBooking.visitTime);
                  setIsRescheduleModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-bold text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-[#141414] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <CalendarDays className="w-3.5 h-3.5 text-amber-500" /> Reschedule
              </button>
              {selectedBooking.status !== 'Cancelled' && (
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-[#FF453A]/30 text-rose-600 dark:text-[#FF453A] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancel Booking
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 1: PROJECT-CATALOG STYLE BOOKING CARDS */}
      {viewMode === 'cards' && !isDetailPageOpen && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Site Visit Bookings ({filteredBookings.length})
            </span>
            <div className="flex gap-1 bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] p-1 rounded-xl">
              {(['ALL', 'TODAY', 'TOMORROW', 'UPCOMING'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setDateFilter(filter)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                    dateFilter === filter
                      ? 'bg-white dark:bg-[#141414] text-sky-600 dark:text-[#00E5FF] shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="p-10 rounded-[16px] bg-white dark:bg-[#0A0A0A] border border-slate-200 dark:border-[#1F1F22] text-center text-xs text-slate-500 dark:text-neutral-400">
              No site visits found for this timeline filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredBookings.map(b => {
                const isSelected = selectedBooking?.id === b.id;
                return (
                  <div
                    key={b.id}
                    className={`relative rounded-[16px] bg-white dark:bg-[#0A0A0A] border p-5 flex flex-col justify-between space-y-5 shadow-sm transition hover:border-sky-400 dark:hover:border-[#00E5FF]/60 ${
                      isSelected
                        ? 'border-sky-500 dark:border-[#00E5FF] ring-1 ring-sky-500/20 dark:ring-[#00E5FF]/20'
                        : 'border-slate-200 dark:border-[#1F1F22]'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-0 right-0 px-3 py-1 rounded-bl-xl rounded-tr-[15px] bg-sky-600 dark:bg-[#00E5FF] text-white dark:text-black text-[10px] font-extrabold uppercase tracking-wider">
                        ACTIVE VISIT
                      </span>
                    )}

                    <div className="space-y-4">
                      <div className="pr-24">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{b.buyerName}</h3>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                          {b.projectName || 'Project Site Visit'} • {b.preferredConfig || 'Unit Tour'}
                        </p>
                      </div>

                      <div className="space-y-2.5 text-xs border-t border-slate-100 dark:border-[#1F1F22] pt-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Date & Time:</span>
                          <span className="font-mono font-bold text-slate-800 dark:text-white">
                            {b.visitDate} @ {b.visitTime}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Buyer Phone:</span>
                          <span className="font-mono font-semibold text-slate-700 dark:text-neutral-200">{b.buyerPhone}</span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Assigned Exec:</span>
                          <span className="font-bold text-sky-600 dark:text-[#00E5FF] truncate">
                            {b.assignedSalesExec || 'Unassigned'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Visitors:</span>
                          <span className="font-semibold text-slate-800 dark:text-neutral-200 watt-mono">
                            {b.visitorsCount || 1} Person(s)
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400 dark:text-neutral-500 shrink-0">Status:</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                              b.status === 'Cancelled'
                                ? 'bg-rose-50 dark:bg-[#1A0808] text-rose-600 dark:text-[#FF453A] border-rose-200 dark:border-[#FF453A]/30'
                                : b.status === 'Rescheduled'
                                  ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                                  : 'bg-emerald-50 dark:bg-[#052E16] text-emerald-700 dark:text-[#32D74B] border-emerald-200 dark:border-[#32D74B]/30'
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1F1F22]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBooking(b);
                          setIsDetailPageOpen(true);
                        }}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 dark:bg-[#00E5FF] hover:opacity-90 text-white dark:text-black text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Logistics
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        title="Edit Booking & Exec"
                        className="p-2.5 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#1F1F22] hover:border-sky-500 dark:hover:border-[#00E5FF] text-slate-700 dark:text-neutral-200 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {b.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBooking(b);
                            setIsCancelModalOpen(true);
                          }}
                          title="Cancel Site Visit"
                          className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 text-amber-600 dark:text-amber-300 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeletingBooking(b)}
                        title="Delete Booking"
                        className="p-2.5 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-[#FF453A] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE 2: STRUCTURED MASTER-DETAIL WORKSPACE (AS IT IS RIGHT NOW) */}
      {viewMode === 'structured' && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Bookings List */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Bookings ({filteredBookings.length})
            </span>
            <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto max-w-full">
              {(['ALL', 'TODAY', 'TOMORROW', 'UPCOMING'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setDateFilter(filter)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap ${dateFilter === filter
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
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${isSelected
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
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${b.status === 'Cancelled'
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

            {/* Action Buttons: Edit, Reschedule & Cancel APIs */}
            <div className="flex gap-3 justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => openEditModal(selectedBooking)}
                className="px-4 py-2 rounded-xl border border-brand-200 dark:border-brand-500/30 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-500/10 text-xs font-bold flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-4 h-4 text-brand-500" /> Edit Logistics
              </button>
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-200 block">
                    Time Slot Status ({visitDate})
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleDateHoliday(selectedExecForSlot, visitDate)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        blockedSlotsMap[`${selectedExecForSlot}_${visitDate}_ALL`]
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {blockedSlotsMap[`${selectedExecForSlot}_${visitDate}_ALL`] ? 'Exec On Leave ✓' : 'Mark Exec On Leave'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleDateHoliday('ALL_TEAM', visitDate)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        holidayDatesMap[visitDate]
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {holidayDatesMap[visitDate] ? 'Team Holiday ✓' : 'Mark Day Holiday'}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Toggle individual slots, mark an executive on leave, or mark a team holiday. AI Assistant checks this automatically.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                  {TIME_SLOTS.map(slot => {
                    const isBlocked = isSlotBlockedByExec(selectedExecForSlot, visitDate, slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleSlotAvailability(selectedExecForSlot, visitDate, slot)}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${isBlocked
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

      {deletingBooking && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0A0A] rounded-2xl p-6 border border-slate-200 dark:border-[#1F1F22] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F1F22] pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-500" /> Delete Site Visit Booking?
              </h3>
              <button type="button" onClick={() => setDeletingBooking(null)} className="text-slate-400 text-xs font-bold cursor-pointer">✕</button>
            </div>
            <p className="text-xs text-slate-600 dark:text-neutral-300">
              Permanently remove booking for <strong>{deletingBooking.buyerName}</strong> ({deletingBooking.visitDate} @ {deletingBooking.visitTime}) from your database?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBooking(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F1F22] text-xs font-semibold text-slate-600 dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const deleted = deletingBooking;
                  deleteSiteVisitBooking(deleted.id);
                  setDeletingBooking(null);
                  if (isDetailPageOpen && selectedBooking?.id === deleted.id) {
                    setIsDetailPageOpen(false);
                  }
                  setActionFeedback({
                    actionType: 'deleted',
                    title: 'Site Visit Deleted!',
                    subtitle: `Booking for "${deleted.buyerName}" has been removed from the database.`,
                    details: [
                      { label: 'Buyer', value: deleted.buyerName },
                      { label: 'Schedule', value: `${deleted.visitDate} @ ${deleted.visitTime}` },
                    ],
                  });
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionFeedbackModal
        feedback={actionFeedback}
        onClose={() => setActionFeedback(null)}
      />

    </div>
  );
};
