'use client';

import React, { useState, useEffect } from 'react';
import Lenis from 'lenis';
import { AppProvider, useApp } from '../context/AppContext';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';

import { SaaSMarketingLanding } from '../components/marketing/SaaSMarketingLanding';
import { CreateProjectModal } from '../components/builder/CreateProjectModal';
import { WidgetSettings } from '../components/builder/WidgetSettings';
import { SuperAdminDashboard } from '../components/superadmin/SuperAdminDashboard';
import { BuilderDashboard } from '../components/builder/BuilderDashboard';
import { ProjectManager } from '../components/builder/ProjectManager';
import { LeadManager } from '../components/builder/LeadManager';
import { BookingsCalendar } from '../components/builder/BookingsCalendar';
import { AIDemandAnalytics } from '../components/builder/AIDemandAnalytics';
import { SalesExecWorkspace } from '../components/sales/SalesExecWorkspace';
import { BuyerLandingPage } from '../components/buyer/BuyerLandingPage';
import { PropSalesWidget } from '../components/ai/PropSalesWidget';
import { UserRole } from '../types';

const MainContent: React.FC = () => {
  const { activeRole, setActiveRole, flats } = useApp();
  
  const [showSaaSLanding, setShowSaaSLanding] = useState<boolean>(true);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState<boolean>(false);
  
  const [activeTab, setActiveTab] = useState<string>('b_dashboard');
  const [widgetMode, setWidgetMode] = useState<'chat' | 'voice' | 'recommend' | 'compare' | 'booking'>('chat');
  const [widgetKey, setWidgetKey] = useState(0);

  // Check for ?role=buyer query param on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('role') === 'buyer') {
        setActiveRole('buyer');
        setShowSaaSLanding(false);
      }
    }
  }, [setActiveRole]);

  // Initialize Lenis Smooth Scroll
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  const handleEnterAppFromLanding = (role: UserRole) => {
    setActiveRole(role);
    setShowSaaSLanding(false);
  };

  const openWidgetWithMode = (mode: 'chat' | 'voice' | 'recommend' | 'compare' | 'booking' = 'chat') => {
    setWidgetMode(mode);
    setWidgetKey(prev => prev + 1);
  };

  if (showSaaSLanding) {
    return (
      <SaaSMarketingLanding
        onEnterApp={handleEnterAppFromLanding}
        onOpenLegalModal={() => {}}
        cookieConsent={null}
      />
    );
  }

  const renderRoleContent = () => {
    switch (activeRole) {
      case 'super_admin':
        return <SuperAdminDashboard activeTab={activeTab} />;
      case 'builder_admin':
        switch (activeTab) {
          case 'b_projects':
            return <ProjectManager />;
          case 'b_leads':
            return <LeadManager />;
          case 'b_bookings':
            return <BookingsCalendar />;
          case 'b_analytics':
            return <AIDemandAnalytics />;
          case 'b_widget_settings':
            return <WidgetSettings />;
          case 'b_inventory':
            return (
              <div className="p-6 max-w-7xl mx-auto space-y-4">
                <h1 className="text-2xl font-extrabold text-white">Flat Inventory & Availability Grid</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {flats.map(f => (
                    <div key={f.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex justify-between font-bold text-white">
                        <span>{f.unitNumber} ({f.config})</span>
                        <span className="text-brand-400 font-extrabold">₹{f.priceLakhs}L</span>
                      </div>
                      <p className="text-xs text-slate-400">{f.tower} • Floor {f.floor} • {f.areaSqFt} sq.ft</p>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400">
                        {f.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          case 'b_dashboard':
          default:
            return <BuilderDashboard onNavigateTab={(tab) => setActiveTab(tab)} />;
        }
      case 'sales_exec':
        return <SalesExecWorkspace />;
      case 'buyer':
      default:
        return <BuyerLandingPage onOpenWidget={openWidgetWithMode} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 transition-colors">
      <Navbar
        onOpenSaaSPage={() => setShowSaaSLanding(true)}
        onOpenCreateProject={() => setIsCreateProjectOpen(true)}
      />

      <div className="flex-1 flex">
        {activeRole !== 'buyer' && (
          <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        )}

        <main className="flex-1 min-w-0">
          {renderRoleContent()}
        </main>
      </div>

      {/* Builder Project Creation Wizard Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
      />

      {/* Floating AI Assistant Widget ONLY visible in buyer showcase mode or when explicitly opened */}
      {activeRole === 'buyer' && (
        <PropSalesWidget key={widgetKey} initialMode={widgetMode} isOpenByDefault={true} />
      )}
    </div>
  );
};

export default function HomePage() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
