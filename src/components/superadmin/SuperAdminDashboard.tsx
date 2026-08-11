import React, { useState } from 'react';
import {
  ShieldCheck,
  Building2,
  Users,
  CreditCard,
  TrendingUp,
  Activity,
  Server,
  Search,
  Plus,
  MoreVertical,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { mockSubscriptionPlans } from '../../data/mockData';
import { Tenant } from '../../types';

export const SuperAdminDashboard: React.FC<{ activeTab?: string }> = ({ activeTab = 'sa_overview' }) => {
  const { tenants } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [newTenantModal, setNewTenantModal] = useState(false);

  const filteredTenants = tenants.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.plan.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 w-full space-y-6 animate-in fade-in">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-purple-400 shrink-0" />
            <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">Super Admin Console</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Platform Governance & Multi-Tenant Control</h1>
          <p className="text-xs sm:text-sm text-purple-200/80 mt-1 max-w-xl">
            Monitor tenant health, subscription revenue, vector storage allocation, and platform usage across all real estate builders.
          </p>
        </div>

        <button
          onClick={() => setNewTenantModal(true)}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-semibold text-xs transition shadow-lg shadow-purple-500/30 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Provision New Builder Tenant
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Tenants</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold mt-2 text-slate-900 dark:text-white">{tenants.length}</p>
          <div className="flex items-center gap-1 text-[11px] text-emerald-500 font-semibold mt-1">
            <TrendingUp className="w-3 h-3" /> +2 this month
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total AI Conversations</span>
            <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold mt-2 text-slate-900 dark:text-white">12,370</p>
          <div className="flex items-center gap-1 text-[11px] text-emerald-500 font-semibold mt-1">
            <TrendingUp className="w-3 h-3" /> +18.4% vs last week
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Platform Health</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold mt-2 text-emerald-500">99.98%</p>
          <p className="text-[11px] text-slate-400 mt-1">ElevenLabs & RAG low-latency OK</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Monthly Recurring Revenue</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold mt-2 text-slate-900 dark:text-white">$4,890</p>
          <p className="text-[11px] text-slate-400 mt-1">Enterprise & Growth tiers</p>
        </div>
      </div>

      {/* Tenant Management Table */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Tenant Organizations</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Each builder operates in a fully isolated data & vector space.</p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search builder or plan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto min-w-full">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase">
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Plan Tier</th>
                <th className="py-3 px-4">Projects</th>
                <th className="py-3 px-4">Conversations / Mo</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredTenants.map(t => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/60 transition">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{t.logo}</span>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-slate-100">{t.name}</p>
                        <p className="text-[10px] text-slate-400">ID: {t.id} • {t.memberCount} Team Members</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      t.plan === 'Enterprise' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20' :
                      t.plan === 'Growth' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20' :
                      'bg-slate-500/10 text-slate-600 border border-slate-500/20'
                    }`}>
                      {t.plan}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold">{t.totalProjects} Projects</td>
                  <td className="py-3 px-4 font-medium">
                    {t.monthlyConversations.toLocaleString()} / {t.maxConversations.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subscription Tier Cards */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Platform Subscription Tiers</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mockSubscriptionPlans.map(plan => (
            <div
              key={plan.id}
              className={`p-6 rounded-2xl bg-white dark:bg-slate-900 border transition-all relative ${
                plan.popular
                  ? 'border-brand-500 shadow-lg ring-2 ring-brand-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 right-6 px-2.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold uppercase tracking-wider shadow">
                  Most Popular
                </span>
              )}
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{plan.name}</h3>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
                ${plan.monthlyPrice} <span className="text-xs font-normal text-slate-400">/ month</span>
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Mock */}
      {newTenantModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold">Provision New Tenant</h3>
            <p className="text-xs text-slate-500">Create isolated workspace for builder enterprise.</p>
            <input
              type="text"
              placeholder="Organization Name (e.g. Oberoi Realty)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <select className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
              <option>Growth Tier ($499/mo)</option>
              <option>Enterprise Tier ($1299/mo)</option>
              <option>Starter Tier ($199/mo)</option>
            </select>
            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setNewTenantModal(false)}
                className="px-4 py-2 rounded-xl border text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => setNewTenantModal(false)}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold"
              >
                Create Workspace
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
