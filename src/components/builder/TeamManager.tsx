import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Shield,
  Briefcase,
  TrendingUp,
  Award,
  Edit,
  Trash2,
  CheckCircle2,
  X,
  UserCheck,
  Phone,
  Mail,
  Building2,
  Clock,
  ChevronDown
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SalesExecutive, SalesExecutiveRole, UserRole } from '../../types';

export const TeamManager: React.FC = () => {
  const {
    salesExecutives,
    addSalesExecutive,
    updateSalesExecutive,
    removeSalesExecutive,
    assignSalesExecRole,
    projects
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingExec, setEditingExec] = useState<SalesExecutive | null>(null);
  const [deletingExec, setDeletingExec] = useState<SalesExecutive | null>(null);
  const [roleModalExec, setRoleModalExec] = useState<SalesExecutive | null>(null);

  // Avatar Presets
  const AVATAR_PRESETS = [
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=160',
    'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=160',
    'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=160',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=160',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=160',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=160'
  ];

  // New Executive Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Senior Executive' as SalesExecutiveRole,
    systemRole: 'sales_exec' as UserRole,
    status: 'Active' as 'Active' | 'On Leave' | 'Inactive',
    assignedProjects: [] as string[],
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=160'
  });

  const handleOpenAddModal = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      role: 'Senior Executive',
      systemRole: 'sales_exec',
      status: 'Active',
      assignedProjects: projects.map(p => p.name).slice(0, 1),
      avatar: AVATAR_PRESETS[Math.floor(Math.random() * AVATAR_PRESETS.length)]
    });
    setIsAddModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;

    addSalesExecutive({
      name: formData.name,
      email: formData.email,
      phone: formData.phone || '+91 98765 43210',
      role: formData.role,
      systemRole: formData.systemRole,
      status: formData.status,
      assignedProjects: formData.assignedProjects.length > 0 ? formData.assignedProjects : ['Prestige Grand Pinnacle'],
      badge: '🏆 Sales Specialist',
      dealsClosed: 0,
      salesRevenue: '₹0.00 Cr',
      conversionRate: '85%',
      avgResponseTime: '2 mins',
      avatar: formData.avatar
    });

    setIsAddModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExec) return;

    updateSalesExecutive(editingExec.id, {
      name: editingExec.name,
      email: editingExec.email,
      phone: editingExec.phone,
      role: editingExec.role,
      systemRole: editingExec.systemRole,
      status: editingExec.status,
      assignedProjects: editingExec.assignedProjects,
      badge: editingExec.badge,
      dealsClosed: editingExec.dealsClosed,
      salesRevenue: editingExec.salesRevenue,
      conversionRate: editingExec.conversionRate,
      avgResponseTime: editingExec.avgResponseTime,
      avatar: editingExec.avatar
    });

    setEditingExec(null);
  };

  const handleConfirmDelete = () => {
    if (deletingExec) {
      removeSalesExecutive(deletingExec.id);
      setDeletingExec(null);
    }
  };

  const handleSaveRoleChange = (role: SalesExecutiveRole, systemRole?: UserRole) => {
    if (roleModalExec) {
      assignSalesExecRole(roleModalExec.id, role, systemRole);
      setRoleModalExec(null);
    }
  };

  // Filter Logic
  const filteredExecutives = salesExecutives.filter(exec => {
    const matchesSearch =
      exec.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exec.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exec.phone.includes(searchQuery) ||
      exec.assignedProjects.some(p => p.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesRole = roleFilter === 'All' || exec.role === roleFilter;
    const matchesStatus = statusFilter === 'All' || exec.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Calculate Metrics
  const totalExecs = salesExecutives.length;
  const activeCount = salesExecutives.filter(e => e.status === 'Active').length;
  const totalDeals = salesExecutives.reduce((acc, curr) => acc + (curr.dealsClosed || 0), 0);
  const totalRevenueCr = salesExecutives.reduce((acc, curr) => {
    const num = parseFloat(curr.salesRevenue?.replace(/[^0-9.]/g, '') || '0');
    return acc + num;
  }, 0).toFixed(2);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-brand-950 to-slate-900 dark:from-slate-950 dark:via-brand-950/60 dark:to-slate-950 p-6 rounded-3xl border border-brand-500/20 text-white shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-brand-500/20 text-brand-300 border border-brand-500/30">
              Builder Team Hub
            </span>
            <span className="text-xs text-slate-400">• Multi-Tenant Access</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            Sales Executives & Roles Manager
          </h1>
          <p className="text-xs text-slate-300">
            Add team members, assign operational roles, manage permissions, and track sales performance.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 transition duration-200"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Sales Executive</span>
        </button>
      </div>

      {/* Metric Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Team Members</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{totalExecs}</h3>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> {activeCount} Active Now
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Deals Closed</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{totalDeals} Units</h3>
            <p className="text-[11px] text-brand-600 dark:text-brand-400 font-semibold mt-1">Across active projects</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Briefcase className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sales Revenue</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">₹{totalRevenueCr} Cr</h3>
            <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold mt-1">Total revenue driven</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Role Structure</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">4 Tiers</h3>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold mt-1">Manager to Specialist</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Shield className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone or project..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition"
          />
        </div>

        {/* Role & Status Filter Dropdowns */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Role:</span>
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="All">All Roles</option>
              <option value="Sales Manager">Sales Manager</option>
              <option value="Senior Executive">Senior Executive</option>
              <option value="Junior Executive">Junior Executive</option>
              <option value="Lead Specialist">Lead Specialist</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sales Executives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredExecutives.map(exec => (
          <div
            key={exec.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800/80 hover:border-brand-500/40 dark:hover:border-brand-500/40 p-5 shadow-sm hover:shadow-md transition duration-200 flex flex-col justify-between space-y-4"
          >
            {/* Header: Avatar, Name, Badge, Actions */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={exec.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120'}
                  alt={exec.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-brand-500/20 shadow-sm shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate flex items-center gap-1.5">
                    {exec.name}
                    {exec.badge && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20 shrink-0">
                        {exec.badge}
                      </span>
                    )}
                  </h4>
                  
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      exec.role === 'Sales Manager'
                        ? 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20'
                        : exec.role === 'Senior Executive'
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300 border border-brand-200 dark:border-brand-500/20'
                        : exec.role === 'Lead Specialist'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {exec.role}
                    </span>

                    <span className={`w-2 h-2 rounded-full ${
                      exec.status === 'Active' ? 'bg-emerald-500' : exec.status === 'On Leave' ? 'bg-amber-500' : 'bg-slate-400'
                    }`} />
                  </div>
                </div>
              </div>

              {/* Action Dropdown / Buttons */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setRoleModalExec(exec)}
                  title="Assign Role"
                  className="p-1.5 text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-lg transition"
                >
                  <Shield className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setEditingExec(exec)}
                  title="Edit Details"
                  className="p-1.5 text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-lg transition"
                >
                  <Edit className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setDeletingExec(exec)}
                  title="Remove Sales Executive"
                  className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{exec.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{exec.phone}</span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <div className="flex flex-wrap gap-1">
                  {exec.assignedProjects.map((p, idx) => (
                    <span key={idx} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-700 dark:text-slate-300 font-medium">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Metrics Footer */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-center bg-slate-50/50 dark:bg-slate-950/40 p-2.5 rounded-xl">
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Deals</span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">{exec.dealsClosed}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Revenue</span>
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">{exec.salesRevenue}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Conv. Rate</span>
                <span className="text-xs font-extrabold text-brand-600 dark:text-brand-400">{exec.conversionRate}</span>
              </div>
            </div>

          </div>
        ))}

        {filteredExecutives.length === 0 && (
          <div className="col-span-full p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <Users className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">No Sales Executives Found</h3>
            <p className="text-xs text-slate-500">No team members matched your current filter criteria.</p>
          </div>
        )}
      </div>

      {/* --- ADD SALES EXECUTIVE MODAL --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-brand-500" />
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Add New Sales Executive</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vikramaditya Sen"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="vikram@prestige.com"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 00000"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Profile Avatar Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Profile Photo Avatar</label>
                <div className="flex items-center gap-2 mb-2 overflow-x-auto pb-1">
                  {AVATAR_PRESETS.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData({ ...formData, avatar: url })}
                      className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                        formData.avatar === url ? 'border-brand-500 scale-105 shadow-md shadow-brand-500/20' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="preset" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  placeholder="Or enter custom image URL..."
                  value={formData.avatar}
                  onChange={e => setFormData({ ...formData, avatar: e.target.value })}
                  className="w-full px-3.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Operational Role</label>
                  <select
                    value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value as SalesExecutiveRole })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="Sales Manager">Sales Manager</option>
                    <option value="Senior Executive">Senior Executive</option>
                    <option value="Junior Executive">Junior Executive</option>
                    <option value="Lead Specialist">Lead Specialist</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">System Permission</label>
                  <select
                    value={formData.systemRole}
                    onChange={e => setFormData({ ...formData, systemRole: e.target.value as UserRole })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="sales_exec">Sales Executive</option>
                    <option value="builder_admin">Builder Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Assigned Projects</label>
                <div className="space-y-1 max-h-28 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
                  {projects.map(proj => (
                    <label key={proj.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.assignedProjects.includes(proj.name)}
                        onChange={e => {
                          if (e.target.checked) {
                            setFormData({ ...formData, assignedProjects: [...formData.assignedProjects, proj.name] });
                          } else {
                            setFormData({ ...formData, assignedProjects: formData.assignedProjects.filter(p => p !== proj.name) });
                          }
                        }}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span>{proj.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 shadow-md shadow-brand-500/20"
                >
                  Save & Add Executive
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT SALES EXECUTIVE MODAL --- */}
      {editingExec && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-brand-500" />
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Edit Executive Details</h3>
              </div>
              <button
                onClick={() => setEditingExec(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editingExec.name}
                  onChange={e => setEditingExec({ ...editingExec, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={editingExec.email}
                    onChange={e => setEditingExec({ ...editingExec, email: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                  <input
                    type="text"
                    value={editingExec.phone}
                    onChange={e => setEditingExec({ ...editingExec, phone: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Edit Photo Avatar */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Profile Photo Avatar</label>
                <div className="flex items-center gap-2 mb-2 overflow-x-auto pb-1">
                  {AVATAR_PRESETS.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setEditingExec({ ...editingExec, avatar: url })}
                      className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                        editingExec.avatar === url ? 'border-brand-500 scale-105 shadow-md shadow-brand-500/20' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="preset" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  placeholder="Or enter custom image URL..."
                  value={editingExec.avatar}
                  onChange={e => setEditingExec({ ...editingExec, avatar: e.target.value })}
                  className="w-full px-3.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Operational Role</label>
                  <select
                    value={editingExec.role}
                    onChange={e => setEditingExec({ ...editingExec, role: e.target.value as SalesExecutiveRole })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="Sales Manager">Sales Manager</option>
                    <option value="Senior Executive">Senior Executive</option>
                    <option value="Junior Executive">Junior Executive</option>
                    <option value="Lead Specialist">Lead Specialist</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={editingExec.status}
                    onChange={e => setEditingExec({ ...editingExec, status: e.target.value as any })}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Edit Metrics */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50/70 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Deals Closed</label>
                  <input
                    type="number"
                    min="0"
                    value={editingExec.dealsClosed}
                    onChange={e => setEditingExec({ ...editingExec, dealsClosed: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Sales Revenue</label>
                  <input
                    type="text"
                    value={editingExec.salesRevenue}
                    onChange={e => setEditingExec({ ...editingExec, salesRevenue: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-emerald-600 dark:text-emerald-400 font-extrabold focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Conversion Rate</label>
                  <input
                    type="text"
                    value={editingExec.conversionRate}
                    onChange={e => setEditingExec({ ...editingExec, conversionRate: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-brand-600 dark:text-brand-400 font-extrabold focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Avg Response Time</label>
                  <input
                    type="text"
                    value={editingExec.avgResponseTime}
                    onChange={e => setEditingExec({ ...editingExec, avgResponseTime: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Badge Title</label>
                <input
                  type="text"
                  placeholder="e.g. 🏆 Top Producer"
                  value={editingExec.badge || ''}
                  onChange={e => setEditingExec({ ...editingExec, badge: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingExec(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 shadow-md shadow-brand-500/20"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ROLE ASSIGNMENT MODAL --- */}
      {roleModalExec && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-brand-500" />
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Assign Role</h3>
              </div>
              <button
                onClick={() => setRoleModalExec(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select new operational role for <span className="font-bold text-slate-900 dark:text-white">{roleModalExec.name}</span>:
            </p>

            <div className="space-y-2">
              {(['Sales Manager', 'Senior Executive', 'Junior Executive', 'Lead Specialist'] as SalesExecutiveRole[]).map(r => (
                <button
                  key={r}
                  onClick={() => handleSaveRoleChange(r)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition border ${
                    roleModalExec.role === r
                      ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-300 dark:border-brand-500/30'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <span>{r}</span>
                  {roleModalExec.role === r && <CheckCircle2 className="w-4 h-4 text-brand-500" />}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setRoleModalExec(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- CONFIRM DELETE MODAL --- */}
      {deletingExec && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Remove Executive?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Are you sure you want to remove <span className="font-bold text-slate-900 dark:text-white">{deletingExec.name}</span> from the sales team? Active assigned leads will remain in the builder pool.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setDeletingExec(null)}
                className="w-1/2 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="w-1/2 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 transition"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
