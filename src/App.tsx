'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, X } from 'lucide-react';
import Lenis from 'lenis';
import { AppProvider, useApp } from './context/AppContext';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';

import { SaaSMarketingLanding } from './components/marketing/SaaSMarketingLanding';
import { ProjectEditorPage } from './components/builder/ProjectEditorPage';
import { CreateProjectModal } from './components/builder/CreateProjectModal';
import { PaymentCheckoutModal } from './components/payment/PaymentCheckoutModal';
import { PaymentCheckoutPage } from './components/payment/PaymentCheckoutPage';
import { WidgetSettings } from './components/builder/WidgetSettings';
import { SuperAdminDashboard } from './components/superadmin/SuperAdminDashboard';
import { BuilderDashboard } from './components/builder/BuilderDashboard';
import { BuilderAdminDashboard } from './components/builder/BuilderAdminDashboard';
import { LeadConversionPipeline } from './components/builder/LeadConversionPipeline';
import { ProjectManager } from './components/builder/ProjectManager';
import { ProjectDocumentsPage } from './components/builder/ProjectDocumentsPage';
import { LeadManager } from './components/builder/LeadManager';
import { BookingsCalendar } from './components/builder/BookingsCalendar';
import { AIDemandAnalytics } from './components/builder/AIDemandAnalytics';
import { FlatInventoryManager } from './components/builder/FlatInventoryManager';
import { WhatsAppIntegration } from './components/builder/WhatsAppIntegration';
import { TeamManager } from './components/builder/TeamManager';
import { OrganizationPage } from './components/organization/OrganizationPage';
import { SalesExecWorkspace } from './components/sales/SalesExecWorkspace';
import { BuyerLandingPage } from './components/buyer/BuyerLandingPage';
import { PropSalesWidget } from './components/ai/PropSalesWidget';
import { WhatsAppWidget } from './components/ai/WhatsAppWidget';
import { LegalModals, LegalModalType } from './components/legal/LegalModals';
import { CookieConsentBanner } from './components/legal/CookieConsentBanner';
import { Footer } from './components/layout/Footer';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { NotFoundPage } from './components/pages/NotFoundPage';
import { TrialExpiredPaywallModal } from './components/subscription/TrialExpiredPaywallModal';
import { WorkspaceTransitionOverlay } from './components/ui/WorkspaceTransitionOverlay';
import { GlobalCrudToast } from './components/ui/ActionFeedbackModal';
import { UserRole, Project } from './types';
import { logStep } from './lib/logger';
import { extractAppSlug, tabFromPathname, resolveWorkspaceSlug, buildWorkspaceUrl } from './lib/routes';

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 Minutes Inactivity Session Timeout

const MainContent: React.FC = () => {
  const { activeRole, setActiveRole, flats, isPaymentModalOpen, closePaymentModal, widgetConfig, isTrialExpired, isAuthenticated, isAuthChecking, isWorkspaceTransitioning, setIsWorkspaceTransitioning, activeTenant, logout } = useApp();

  const [showSaaSLanding, setShowSaaSLandingState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const savedProfile = localStorage.getItem('propsales_user_profile');
      if (savedProfile) {
        return false;
      }
      const sessionLanding = sessionStorage.getItem('propsales_show_landing');
      if (sessionLanding !== null) {
        return sessionLanding === 'true';
      }
      const savedLanding = localStorage.getItem('propsales_show_landing');
      const lastActive = localStorage.getItem('propsales_last_active_time');
      if (lastActive) {
        const inactiveDuration = Date.now() - Number(lastActive);
        if (inactiveDuration > SESSION_TIMEOUT_MS) {
          // Session timed out due to inactivity!
          sessionStorage.removeItem('propsales_show_landing');
          localStorage.removeItem('propsales_show_landing');
          localStorage.removeItem('propsales_last_active_time');
          return true;
        }
      }
      if (savedLanding === 'false') {
        return false;
      }
    }
    return true;
  });

  const setShowSaaSLanding = (val: boolean) => {
    setShowSaaSLandingState(val);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('propsales_show_landing', String(val));
      localStorage.setItem('propsales_show_landing', String(val));
      if (!val) {
        localStorage.setItem('propsales_last_active_time', String(Date.now()));
      }
    }
  };

  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState<boolean>(false);
  const [projectToEditForEditor, setProjectToEditForEditor] = useState<Project | null>(null);

  const [activeTab, setActiveTabState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const urlTab = tabFromPathname(window.location.pathname);
      if (urlTab) return urlTab;
      const sessionTab = sessionStorage.getItem('propsales_active_tab');
      if (sessionTab) return sessionTab;
      const savedTab = localStorage.getItem('propsales_active_tab');
      if (savedTab) return savedTab;
    }
    return 'b_dashboard';
  });

  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('propsales_active_tab', tab);
      localStorage.setItem('propsales_active_tab', tab);
      localStorage.setItem('propsales_last_active_time', String(Date.now()));
    }
  };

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
      const slug = extractAppSlug(window.location.pathname);
      if (params.get('role') === 'buyer' || slug === 'buyer') {
        setActiveRole('buyer');
        setShowSaaSLanding(false);
      }
    }
  }, [setActiveRole]);

  // Session Timeout
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateLastActive = () => {
      if (localStorage.getItem('propsales_show_landing') === 'false') {
        localStorage.setItem('propsales_last_active_time', String(Date.now()));
      }
    };

    // User activity listeners to keep session alive while active
    window.addEventListener('mousemove', updateLastActive, { passive: true });
    window.addEventListener('keydown', updateLastActive, { passive: true });
    window.addEventListener('click', updateLastActive, { passive: true });
    window.addEventListener('scroll', updateLastActive, { passive: true });

    // Inactivity session timeout checker (runs every 60s)
    const timeoutCheckInterval = setInterval(() => {
      const lastActive = localStorage.getItem('propsales_last_active_time');
      if (lastActive && Date.now() - Number(lastActive) > SESSION_TIMEOUT_MS) {
        logStep('session.inactivity_timeout', { inactiveMs: Date.now() - Number(lastActive) });
        logout();
        setShowSaaSLanding(true);
        sessionStorage.removeItem('propsales_show_landing');
        localStorage.removeItem('propsales_show_landing');
        localStorage.removeItem('propsales_last_active_time');
      }
    }, 60000);

    return () => {
      window.removeEventListener('mousemove', updateLastActive);
      window.removeEventListener('keydown', updateLastActive);
      window.removeEventListener('click', updateLastActive);
      window.removeEventListener('scroll', updateLastActive);
      clearInterval(timeoutCheckInterval);
    };
  }, [setActiveRole]);

  const lenisRef = useRef<Lenis | null>(null);

  // Initialize Lenis Smooth Scroll properly with exponential lerp damping
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.08,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      anchors: true,
      naiveDimensions: true,
    });
    lenisRef.current = lenis;

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenisRef.current = null;
      lenis.destroy();
    };
  }, []);

  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [is404, setIs404] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const slug = extractAppSlug(window.location.pathname);
      const search = window.location.search;
      return slug === '404' || search.includes('route=404');
    }
    return false;
  });
  const [showLogoutToast, setShowLogoutToast] = useState<boolean>(false);
  const hasSyncedInitialUrlRef = useRef<boolean>(false);

  // Sync browser address bar URL with active workspace view and support Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined' || isInitialLoading || isAuthChecking || is404) return;

    const targetSlug = resolveWorkspaceSlug({
      showSaaSLanding,
      isAuthenticated,
      activeRole,
      activeTab,
      isPaymentModalOpen,
    });
    const currentSlug = extractAppSlug(window.location.pathname);
    if (currentSlug !== targetSlug) {
      const targetUrl = buildWorkspaceUrl(targetSlug);
      if (!hasSyncedInitialUrlRef.current) {
        window.history.replaceState(null, '', targetUrl);
      } else {
        window.history.pushState(null, '', targetUrl);
      }
    }
    hasSyncedInitialUrlRef.current = true;
  }, [isInitialLoading, isAuthChecking, is404, showSaaSLanding, isAuthenticated, activeRole, activeTab, isPaymentModalOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const urlTab = tabFromPathname(window.location.pathname);
      if (urlTab) {
        setActiveTabState(urlTab);
        sessionStorage.setItem('propsales_active_tab', urlTab);
        localStorage.setItem('propsales_active_tab', urlTab);
      } else if (extractAppSlug(window.location.pathname) === '' && isAuthenticated && !showSaaSLanding) {
        setActiveTabState('b_dashboard');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated, showSaaSLanding]);

  // Recalculate Lenis scroll dimensions whenever view or loading state changes
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      lenisRef.current?.resize();
    });
    return () => cancelAnimationFrame(id);
  }, [isInitialLoading, isAuthChecking, showSaaSLanding, activeRole, activeTab]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (showLogoutToast) {
      const timer = setTimeout(() => {
        setShowLogoutToast(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showLogoutToast]);

  const handleEnterAppFromLanding = (role: UserRole) => {
    logStep('routing.enter_app_from_landing', { role });
    setActiveRole(role);
    setShowSaaSLanding(false);
    if (role === 'super_admin') {
      setActiveTab('super_admin_portal');
    }
  };

  const openWidgetWithMode = (mode: 'chat' | 'voice' | 'recommend' | 'compare' | 'booking' = 'chat') => {
    setWidgetMode(mode);
    setWidgetKey(prev => prev + 1);
  };

  const renderLogoutToast = () => {
    if (!showLogoutToast) return null;
    return createPortal(
      <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl space-y-5 text-center animate-in zoom-in-95 duration-200 relative">

          {/* Centered Emerald Success Icon Badge */}
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-inner shadow-emerald-500/10">
            <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
          </div>

          {/* Centered Header Text */}
          <div className="space-y-1.5">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              Successfully Logged Out
            </h3>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Session Ended Safely
            </p>
          </div>

          {/* Centered Informational Body */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/60 text-center">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              You have been successfully logged out of your builder workspace. All active authentication session tokens have been safely cleared.
            </p>
          </div>

          {/* Action Button */}
          <button
            onClick={() => setShowLogoutToast(false)}
            className="w-full py-3 rounded-xl text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/30 transition cursor-pointer"
          >
            Got It, Return to Home
          </button>

        </div>
      </div>,
      document.body
    );
  };

  // Full Screen Initial / Auth Checking Screen
  if (isInitialLoading || isAuthChecking) {
    return <LoadingScreen message="Verifying PropOS Account & Workspace..." />;
  }

  // 404 Not Found Page View
  if (is404) {
    return (
      <NotFoundPage
        onNavigateHome={() => {
          setIs404(false);
          setShowSaaSLanding(true);
        }}
        onNavigateInventory={() => {
          setIs404(false);
          setShowSaaSLanding(false);
          setActiveRole('builder_admin');
          setActiveTab('b_inventory');
        }}
      />
    );
  }

  // Standalone Product Super Admin Portal View (Dedicated Login & Control Panel)
  if (activeTab === 'super_admin_portal') {
    return (
      <SuperAdminDashboard
        activeTab="overview"
      />
    );
  }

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

  // Enforce Auth Wall: When unauthenticated, return to SaaS Marketing Landing (except explicit Buyer showcase)
  if (!isAuthenticated && (showSaaSLanding || activeRole !== 'buyer')) {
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
        {renderLogoutToast()}
        {isWorkspaceTransitioning && (
          <WorkspaceTransitionOverlay
            isOpen={isWorkspaceTransitioning}
            tenantName={activeTenant?.name || 'Builder Workspace'}
            onComplete={() => setIsWorkspaceTransitioning(false)}
          />
        )}
      </>
    );
  }

  const renderRoleContent = () => {
    switch (activeRole) {
      case 'super_admin':
        return <SuperAdminDashboard activeTab={activeTab} />;
      case 'builder_admin':
        switch (activeTab) {
          case 'b_project_editor':
            return (
              <ProjectEditorPage
                initialProjectToEdit={projectToEditForEditor}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            );
          case 'b_documents':
            return (
              <ProjectDocumentsPage
                onNavigateBackToProject={() => {
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('propsales_view_mode_projects', 'structured');
                  }
                  setActiveTab('b_projects');
                }}
                onNavigateToCatalogue={() => {
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('propsales_view_mode_projects', 'cards');
                  }
                  setActiveTab('b_projects');
                }}
                onNavigateToCreateProject={() => {
                  setProjectToEditForEditor(null);
                  setActiveTab('b_project_editor');
                }}
              />
            );
          case 'b_projects':
            return (
              <ProjectManager
                onNavigateToEditor={(proj) => {
                  setProjectToEditForEditor(proj);
                  setActiveTab('b_project_editor');
                }}
                onNavigateToDocuments={() => {
                  setActiveTab('b_documents');
                }}
              />
            );
          case 'b_leads':
            return <LeadManager />;
          case 'b_conversion':
            return <LeadConversionPipeline />;
          case 'b_admin_metrics':
            return <BuilderAdminDashboard onNavigateTab={(tab) => setActiveTab(tab)} />;
          case 'b_bookings':
            return <BookingsCalendar />;
          case 'b_growth':
            return <AIDemandAnalytics />;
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
          case 'b_subscription':
            return <OrganizationPage initialTab="billing" />;
          case 'b_settings':
            return <OrganizationPage initialTab="profile" />;
          case 'super_admin_dashboard':
            return <SuperAdminDashboard activeTab={activeTab} />;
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

  const handleLogout = async () => {
    logStep('auth.logout_initiated', { activeRole, activeTab });
    try {
      const { apiService } = await import('./lib/api');
      await apiService.logoutUser();
      logStep('auth.logout_backend_notified');
    } catch (err) {
      logStep('auth.logout_backend_error', { error: String(err) }, 'WARN');
    }
    logout();
    setActiveTabState('b_dashboard');
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('propsales_active_tab');
      localStorage.removeItem('propsales_active_tab');
      localStorage.removeItem('propsales_last_active_time');
      window.history.replaceState(null, '', buildWorkspaceUrl(''));
    }
    setShowSaaSLanding(true);
    setShowLogoutToast(true);
    logStep('auth.logout_returned_to_landing');
  };

  const isInternalWorkspace = activeRole !== 'buyer';

  return (
    <div className={`min-h-screen flex flex-col bg-slate-50 dark:bg-black text-slate-900 dark:text-white transition-colors ${isInternalWorkspace ? 'internal-watt-theme' : ''}`}>
      <Navbar
        onOpenSaaSPage={() => setShowSaaSLanding(true)}
        onOpenCreateProject={() => {
          setProjectToEditForEditor(null);
          setActiveTab('b_project_editor');
        }}
        onEditProject={(proj) => {
          setProjectToEditForEditor(proj);
          setActiveTab('b_project_editor');
        }}
        onLogout={handleLogout}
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

      {/* Floating AI & WhatsApp Business Assistant Widgets */}
      {widgetConfig?.widgetMode === 'whatsapp' ? (
        <WhatsAppWidget isOpenByDefault={activeRole === 'buyer'} />
      ) : widgetConfig?.widgetMode === 'dual_combined' ? (
        <>
          <PropSalesWidget key={widgetKey} initialMode={widgetMode} isOpenByDefault={activeRole === 'buyer'} />
          <WhatsAppWidget position="dual-floating" />
        </>
      ) : (
        <>
          <PropSalesWidget key={widgetKey} initialMode={widgetMode} isOpenByDefault={activeRole === 'buyer'} />
          <WhatsAppWidget position="dual-floating" />
        </>
      )}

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

      {/* 1-Month Free Trial Expired Upgrade Paywall Modal Overlay */}
      {!showSaaSLanding && isTrialExpired && activeRole !== 'buyer' && activeRole !== 'super_admin' && (
        <TrialExpiredPaywallModal
          onLogout={handleLogout}
        />
      )}

      {renderLogoutToast()}
      {isWorkspaceTransitioning && (
        <WorkspaceTransitionOverlay
          isOpen={isWorkspaceTransitioning}
          tenantName={activeTenant?.name || 'Builder Workspace'}
          onComplete={() => setIsWorkspaceTransitioning(false)}
        />
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AppProvider>
        <MainContent />
        <GlobalCrudToast />
      </AppProvider>
    </LanguageProvider>
  );
};

export default App;
