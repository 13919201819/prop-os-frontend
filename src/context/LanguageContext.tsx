'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../lib/api';
import { publicAsset } from '../lib/env';
import { LANG_TO_BILLING_COUNTRY, persistBillingCountry } from '../lib/pricing';

export interface CurrencyInfo {
  code: string;
  symbol: string;
  starterPrice: string;
  growthPrice: string;
  enterprisePrice: string;
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  flagUrl: string;
  dir: 'ltr' | 'rtl';
  currency: CurrencyInfo;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', flagUrl: publicAsset('/flags/gb.png'), dir: 'ltr', currency: { code: 'USD', symbol: '$', starterPrice: '$79', growthPrice: '$149', enterprisePrice: '$249' } },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', flagUrl: publicAsset('/flags/sa.png'), dir: 'ltr', currency: { code: 'AED', symbol: 'AED ', starterPrice: 'AED 289', growthPrice: 'AED 549', enterprisePrice: 'AED 915' } },
  { code: 'zh', name: 'Mandarin Chinese', nativeName: '中文 (普通话)', flag: '🇨🇳', flagUrl: publicAsset('/flags/cn.png'), dir: 'ltr', currency: { code: 'CNY', symbol: '¥', starterPrice: '¥575', growthPrice: '¥1,080', enterprisePrice: '¥1,800' } },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', flagUrl: publicAsset('/flags/jp.png'), dir: 'ltr', currency: { code: 'JPY', symbol: '¥', starterPrice: '¥11,990', growthPrice: '¥22,600', enterprisePrice: '¥37,800' } },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', flagUrl: publicAsset('/flags/ru.png'), dir: 'ltr', currency: { code: 'RUB', symbol: '₽', starterPrice: '₽7,490', growthPrice: '₽14,150', enterprisePrice: '₽23,650' } },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', flagUrl: publicAsset('/flags/es.png'), dir: 'ltr', currency: { code: 'EUR', symbol: '€', starterPrice: '€73', growthPrice: '€139', enterprisePrice: '€229' } },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', flagUrl: publicAsset('/flags/fr.png'), dir: 'ltr', currency: { code: 'EUR', symbol: '€', starterPrice: '€73', growthPrice: '€139', enterprisePrice: '€229' } },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', flagUrl: publicAsset('/flags/de.png'), dir: 'ltr', currency: { code: 'EUR', symbol: '€', starterPrice: '€73', growthPrice: '€139', enterprisePrice: '€229' } },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', flagUrl: publicAsset('/flags/in.png'), dir: 'ltr', currency: { code: 'INR', symbol: '₹', starterPrice: '₹3,499', growthPrice: '₹5,999', enterprisePrice: '₹8,449' } }
];

export interface DetectedCountryInfo {
  code: string;
  name: string;
  lang: string;
  flag: string;
  flagUrl: string;
}

const COUNTRY_TO_LANG: Record<string, { lang: string; name: string }> = {
  SA: { lang: 'ar', name: 'Saudi Arabia' },
  AE: { lang: 'ar', name: 'United Arab Emirates' },
  EG: { lang: 'ar', name: 'Egypt' },
  QA: { lang: 'ar', name: 'Qatar' },
  KW: { lang: 'ar', name: 'Kuwait' },
  OM: { lang: 'ar', name: 'Oman' },
  BH: { lang: 'ar', name: 'Bahrain' },
  JO: { lang: 'ar', name: 'Jordan' },
  LB: { lang: 'ar', name: 'Lebanon' },
  IQ: { lang: 'ar', name: 'Iraq' },
  LY: { lang: 'ar', name: 'Libya' },
  MA: { lang: 'ar', name: 'Morocco' },
  TN: { lang: 'ar', name: 'Tunisia' },
  DZ: { lang: 'ar', name: 'Algeria' },
  CN: { lang: 'zh', name: 'China' },
  TW: { lang: 'zh', name: 'Taiwan' },
  HK: { lang: 'zh', name: 'Hong Kong' },
  MO: { lang: 'zh', name: 'Macau' },
  JP: { lang: 'ja', name: 'Japan' },
  RU: { lang: 'ru', name: 'Russia' },
  BY: { lang: 'ru', name: 'Belarus' },
  KZ: { lang: 'ru', name: 'Kazakhstan' },
  ES: { lang: 'es', name: 'Spain' },
  MX: { lang: 'es', name: 'Mexico' },
  AR: { lang: 'es', name: 'Argentina' },
  CO: { lang: 'es', name: 'Colombia' },
  CL: { lang: 'es', name: 'Chile' },
  PE: { lang: 'es', name: 'Peru' },
  FR: { lang: 'fr', name: 'France' },
  BE: { lang: 'fr', name: 'Belgium' },
  CH: { lang: 'fr', name: 'Switzerland' },
  DE: { lang: 'de', name: 'Germany' },
  AT: { lang: 'de', name: 'Austria' },
  IN: { lang: 'hi', name: 'India' },
  US: { lang: 'en', name: 'United States' },
  GB: { lang: 'en', name: 'United Kingdom' },
  CA: { lang: 'en', name: 'Canada' },
  AU: { lang: 'en', name: 'Australia' }
};

export const TRANSLATING_TEXTS: Record<string, { label: string; sublabel: string }> = {
  en: { label: 'Translating to English...', sublabel: 'PropOS AI Engine' },
  ar: { label: 'جاري الترجمة إلى العربية...', sublabel: 'محرك الترجمة الذكي PropOS' },
  zh: { label: '正在翻译成中文...', sublabel: 'PropOS AI 翻译引擎' },
  ja: { label: '日本語に翻訳中...', sublabel: 'PropOS AI 翻訳エンジン' },
  ru: { label: 'Перевод на русский язык...', sublabel: 'ИИ-система перевода PropOS' },
  es: { label: 'Traduciendo al español...', sublabel: 'Motor de traducción PropOS AI' },
  fr: { label: 'Traduction en français...', sublabel: 'Moteur de traduction PropOS AI' },
  de: { label: 'Übersetzen ins Deutsche...', sublabel: 'PropOS KI-Übersetzungsmotor' },
  hi: { label: 'हिन्दी में अनुवाद किया जा रहा है...', sublabel: 'PropOS AI अनुवाद इंजन' }
};

interface LanguageContextType {
  currentLanguage: string;
  setLanguage: (lang: string) => void;
  languages: LanguageOption[];
  t: (key: string, fallback?: string) => string;
  isRTL: boolean;
  activeLanguageObj: LanguageOption;
  loadingTranslations: boolean;
  detectedCountry: DetectedCountryInfo | null;
  isAutoDetected: boolean;
  showAutoDetectToast: boolean;
  dismissAutoDetectToast: () => void;
  isTranslatingOverlay: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguageState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const isManual = localStorage.getItem('propsales_language_manual') === 'true';
      const saved = localStorage.getItem('propsales_language');
      if (isManual && saved && SUPPORTED_LANGUAGES.some(l => l.code === saved)) {
        return saved;
      }
    }
    // Default language is ALWAYS English ('en') unless manually chosen
    return 'en';
  });

  const [isAutoDetected, setIsAutoDetected] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('propsales_language_manual') !== 'true';
    }
    return true;
  });

  const [detectedCountry, setDetectedCountry] = useState<DetectedCountryInfo | null>(null);
  const [showAutoDetectToast, setShowAutoDetectToast] = useState<boolean>(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [loadingTranslations, setLoadingTranslations] = useState<boolean>(false);
  const [isTranslatingOverlay, setIsTranslatingOverlay] = useState<boolean>(false);
  const [translatingTargetLang, setTranslatingTargetLang] = useState<string>('en');

  const activeLanguageObj = SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0];
  const isRTL = false; // Layout remains LTR across all languages to preserve UI design structure

  const loadTranslations = async (lang: string) => {
    setLoadingTranslations(true);
    try {
      const dict = await apiService.getTranslations(lang);
      if (dict && Object.keys(dict).length > 0) {
        setTranslations(dict);
      }
    } catch (e) {
      console.warn('Failed to load translations from endpoint:', e);
    } finally {
      setLoadingTranslations(false);
    }
  };

  // Perform async GeoIP Auto-Detection on mount for metadata only
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isManual = localStorage.getItem('propsales_language_manual') === 'true';
    
    // Async Geo Location detection
    apiService.detectGeoLocation().then((geoData) => {
      if (geoData && geoData.country_code) {
        const cCode = geoData.country_code.toUpperCase();
        const countryMeta = COUNTRY_TO_LANG[cCode] || { lang: geoData.detected_lang || 'en', name: geoData.country_name || 'Global Region' };
        const suggestedLang = countryMeta.lang;
        const matchingLangObj = SUPPORTED_LANGUAGES.find(l => l.code === suggestedLang) || SUPPORTED_LANGUAGES[0];

        const countryInfo: DetectedCountryInfo = {
          code: cCode,
          name: countryMeta.name,
          lang: suggestedLang,
          flag: matchingLangObj.flag,
          flagUrl: matchingLangObj.flagUrl
        };

        setDetectedCountry(countryInfo);

        // Keep default language as English ('en') unless manually changed by user
        if (!isManual) {
          setIsAutoDetected(true);
        }
      }
    }).catch(err => {
      console.info('GeoIP Auto-detection notice:', err);
    });
  }, []);

  useEffect(() => {
    loadTranslations(currentLanguage);
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_language', currentLanguage);
      if (currentLanguage === 'en') {
        document.documentElement.classList.add('notranslate');
      } else {
        document.documentElement.classList.remove('notranslate');
      }
      document.documentElement.setAttribute('dir', 'ltr');
      document.documentElement.setAttribute('lang', currentLanguage);
      triggerGoogleTranslate(currentLanguage);
    }
  }, [currentLanguage]);

  const triggerGoogleTranslate = (langCode: string) => {
    if (typeof window === 'undefined') return;
    const gtLangMap: Record<string, string> = {
      en: '',
      ar: 'ar',
      zh: 'zh-CN',
      ja: 'ja',
      ru: 'ru',
      es: 'es',
      fr: 'fr',
      de: 'de',
      hi: 'hi'
    };
    const target = gtLangMap[langCode] !== undefined ? gtLangMap[langCode] : '';

    try {
      const hostname = window.location.hostname;
      const domainOptions = ['', `; domain=${hostname}`, `; domain=.${hostname}`];
      
      // Clear legacy/stale googtrans cookies
      domainOptions.forEach(d => {
        document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${d}`;
        document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;${d}`;
      });

      if (langCode !== 'en' && target) {
        document.cookie = `googtrans=/en/${target}; path=/;`;
        document.cookie = `googtrans=/en/${target}; domain=${hostname}; path=/;`;
      } else {
        document.cookie = `googtrans=/en/en; path=/;`;
        document.cookie = `googtrans=/en/en; domain=${hostname}; path=/;`;
      }

      const selectElem = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
      if (selectElem) {
        let matchedIndex = -1;
        for (let i = 0; i < selectElem.options.length; i++) {
          const optValue = selectElem.options[i].value;
          if (langCode === 'en' && (optValue === '' || optValue === 'en')) {
            matchedIndex = i;
            break;
          } else if (langCode !== 'en' && optValue === target) {
            matchedIndex = i;
            break;
          }
        }

        if (matchedIndex !== -1) {
          selectElem.selectedIndex = matchedIndex;
        } else if (langCode === 'en') {
          selectElem.selectedIndex = 0;
        }

        selectElem.dispatchEvent(new Event('change'));
      }

      // Restore original text via Google Translate banner iframe if present
      if (langCode === 'en') {
        const bannerIframe = document.querySelector('.goog-te-banner-frame') as HTMLIFrameElement | null;
        if (bannerIframe) {
          try {
            const innerDoc = bannerIframe.contentDocument || bannerIframe.contentWindow?.document;
            const restoreBtn = innerDoc?.querySelector('.goog-te-button button') as HTMLElement | null;
            if (restoreBtn) {
              restoreBtn.click();
            }
          } catch (e) {
            // Ignore cross-origin frame access restriction
          }
        }
      }
    } catch (err) {
      console.warn('Google translate trigger error:', err);
    }
  };

  const setLanguage = (lang: string) => {
    if (SUPPORTED_LANGUAGES.some(l => l.code === lang)) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('propsales_language_manual', 'true');
        localStorage.setItem('propsales_language', lang);
      }
      setIsAutoDetected(false);
      setShowAutoDetectToast(false);

      // Sync billing country & currency with the selected language
      const mappedCountry = LANG_TO_BILLING_COUNTRY[lang];
      if (mappedCountry) {
        persistBillingCountry(mappedCountry);
      }

      // Trigger target language loader overlay
      setTranslatingTargetLang(lang);
      setIsTranslatingOverlay(true);

      setCurrentLanguageState(lang);
      triggerGoogleTranslate(lang);

      // Smoothly hide overlay after Google Translate completes DOM translation (1.4s)
      setTimeout(() => {
        setIsTranslatingOverlay(false);
      }, 1400);
    }
  };

  const dismissAutoDetectToast = () => {
    setShowAutoDetectToast(false);
  };

  const t = (key: string, fallback?: string): string => {
    if (!key) return fallback || '';
    if (key === 'PropSales' || key === 'PropOS' || key === 'PropSales AI OS') {
      return key;
    }
    if (translations[key]) {
      return translations[key];
    }
    return fallback || key;
  };

  const currentTranslatingMeta = TRANSLATING_TEXTS[translatingTargetLang] || TRANSLATING_TEXTS.en;
  const targetFlagObj = SUPPORTED_LANGUAGES.find(l => l.code === translatingTargetLang) || SUPPORTED_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage,
        languages: SUPPORTED_LANGUAGES,
        t,
        isRTL,
        activeLanguageObj,
        loadingTranslations,
        detectedCountry,
        isAutoDetected,
        showAutoDetectToast,
        dismissAutoDetectToast,
        isTranslatingOverlay
      }}
    >
      {children}

      {/* Target Language Translation Loader Overlay */}
      {isTranslatingOverlay && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/85 backdrop-blur-xl flex flex-col items-center justify-center animate-in fade-in duration-200 pointer-events-auto">
          <div className="p-8 sm:p-10 rounded-3xl bg-slate-950/90 border border-blue-900/40 shadow-2xl shadow-blue-950/50 max-w-md w-[90%] text-center space-y-5 relative overflow-hidden">
            {/* Background Ambient Glow (Hero Dark Blue) */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-sky-600/20 rounded-full blur-3xl pointer-events-none" />

            {/* Target Language Flag & Animated Pulse Ring */}
            <div className="relative flex items-center justify-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-sky-500 p-0.5 shadow-xl shadow-blue-500/20 flex items-center justify-center animate-bounce">
                <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center p-2">
                  <img src={targetFlagObj.flagUrl} alt={targetFlagObj.name} className="w-12 h-8 object-cover rounded-md shadow-md border border-slate-800" />
                </div>
              </div>
            </div>

            {/* Target Language Translation Text (Semi-Bold font) */}
            <div className="space-y-1.5 relative z-10">
              <h3 className="text-xl sm:text-2xl font-semibold text-white tracking-tight notranslate" translate="no">
                {currentTranslatingMeta.label}
              </h3>
              <p className="text-xs text-sky-400 font-semibold tracking-wide uppercase notranslate" translate="no">
                {currentTranslatingMeta.sublabel}
              </p>
            </div>

            {/* Progress Loading Bar (Hero Blue Palette) */}
            <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
              <div className="bg-gradient-to-r from-blue-600 via-sky-500 to-blue-400 h-full w-full animate-pulse" />
            </div>
          </div>
        </div>
      )}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

