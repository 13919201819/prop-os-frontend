import React, { useState, useEffect } from 'react';
import Lenis from 'lenis';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';

import { SaaSMarketingLanding } from './components/marketing/SaaSMarketingLanding';
import { CreateProjectModal } from './components/builder/CreateProjectModal';
import { PaymentCheckoutModal } from './components/payment/PaymentCheckoutModal';
import { PaymentCheckoutPage } from './components/payment/PaymentCheckoutPage';
import { WidgetSettings } from './components/builder/WidgetSettings';
import { SuperAdminDashboard } from './components/superadmin/SuperAdminDashboard';
import { BuilderDashboard } from './components/builder/BuilderDashboard';
import { ProjectManager } from './components/builder/ProjectManager';
import { LeadManager } from './components/builder/LeadManager';
import { BookingsCalendar } from './components/builder/BookingsCalendar';
import { AIDemandAnalytics } from './components/builder/AIDemandAnalytics';
import { FlatInventoryManager } from './components/builder/FlatInventoryManager';
import { WhatsAppIntegration } from './components/builder/WhatsAppIntegration';
import { TeamManager } from './components/builder/TeamManager';
import { SalesExecWorkspace } from './components/sales/SalesExecWorkspace';
import { BuyerLandingPage } from './components/buyer/BuyerLandingPage';
import { PropSalesWidget } from './components/ai/PropSalesWidget';
import { LegalModals, LegalModalType } from './components/legal/LegalModals';
import { CookieConsentBanner } from './components/legal/CookieConsentBanner';
import { Footer } from './components/layout/Footer';
import { UserRole } from './types';

const MainContent: React.FC = () => {
  const { activeRole, setActiveRole, flats, isPaymentModalOpen, closePaymentModal } = useApp();
  
  const [showSaaSLanding, setShowSaaSLanding] = useState<boolean>(true);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState<boolean>(false);
  
  const [activeTab, setActiveTab] = useState<string>('b_dashboard');
  const [widgetMode, setWidgetMode] = useState<'chat' | 'voice' | 'recommend' | 'compare' | 'booking'>('chat');
  const [widgetKey, setWidgetKey] = useState(0);

  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [cookieConsent, setCookieConsent] = useState<'accepted' | 'declined' | null>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('propsales_cookie_consent') as 'accepted' | 'declined') || null;
    }
    return null;
  });

  const handleAcceptCookies = () => {
    localStorage.setItem('propsales_cookie_consent', 'accepted');
    setCookieConsent('accepted');
  };

  const handleDeclineCookies = () => {
    localStorage.setItem('propsales_cookie_consent', 'declined');
    setCookieConsent('declined');
  };

  // Check for ?role=buyer query param on load (e.g. when opening from Widget Settings in a new tab)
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

  // Dedicated Full Page Checkout View
  if (isPaymentModalOpen) {
    return (
      <PaymentCheckoutPage
        onBack={closePaymentModal}
        onSuccessNavigate={() => {
          closePaymentModal();
          setShowSaaSLanding(false);
          setActiveRole('builder_admin');
        }}
      />
    );
  }

  if (showSaaSLanding) {
    return (
      <>
        <SaaSMarketingLanding
          onEnterApp={handleEnterAppFromLanding}
          onOpenLegalModal={(type) => setLegalModal(type)}
          cookieConsent={cookieConsent}
        />
        <LegalModals
          activeModal={legalModal}
          onClose={() => setLegalModal(null)}
          cookieConsent={cookieConsent}
          onAcceptCookies={handleAcceptCookies}
          onDeclineCookies={handleDeclineCookies}
        />
        <CookieConsentBanner
          onOpenCookieSettings={() => setLegalModal('cookies')}
          cookieConsent={cookieConsent}
          onAcceptCookies={handleAcceptCookies}
          onDeclineCookies={handleDeclineCookies}
        />
        <PaymentCheckoutModal
          isOpen={isPaymentModalOpen}
          onClose={closePaymentModal}
        />
      </>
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
            return <FlatInventoryManager />;
          case 'b_whatsapp':
            return <WhatsAppIntegration />;
          case 'b_team':
            return <TeamManager />;
          case 'b_dashboard':
          default:
            return <BuilderDashboard onNavigateTab={(tab) => setActiveTab(tab)} />;
        }
      case 'sales_exec':
        return <SalesExecWorkspace />;
      case 'buyer':
      default:
        return (
          <BuyerLandingPage
            onOpenWidget={openWidgetWithMode}
            onOpenLegalModal={(type) => setLegalModal(type)}
            cookieConsent={cookieConsent}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar
        onOpenSaaSPage={() => setShowSaaSLanding(true)}
        onOpenCreateProject={() => setIsCreateProjectOpen(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex">
          {activeRole !== 'buyer' && (
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
          )}

          <main className="flex-1 min-w-0">
            {renderRoleContent()}
          </main>
        </div>
      </div>

      {/* Builder Project Creation Wizard Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
      />

      {/* Floating AI Assistant Widget */}
      <PropSalesWidget key={widgetKey} initialMode={widgetMode} isOpenByDefault={activeRole === 'buyer'} />

      {/* Legal Modals & Cookie Banner */}
      <LegalModals
        activeModal={legalModal}
        onClose={() => setLegalModal(null)}
        cookieConsent={cookieConsent}
        onAcceptCookies={handleAcceptCookies}
        onDeclineCookies={handleDeclineCookies}
      />

      <CookieConsentBanner
        onOpenCookieSettings={() => setLegalModal('cookies')}
        cookieConsent={cookieConsent}
        onAcceptCookies={handleAcceptCookies}
        onDeclineCookies={handleDeclineCookies}
      />

      <PaymentCheckoutModal
        isOpen={isPaymentModalOpen}
        onClose={closePaymentModal}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
};

export default App;
