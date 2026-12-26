import React from 'react';
import type { Metadata } from 'next';
import '../index.css';
import { publicAsset } from '../lib/env';

export const metadata: Metadata = {
  title: 'PropSales AI | 24×7 Digital Real Estate Sales Executive & Booking SaaS',
  description: 'AI Sales Operating System for Real Estate Developers.',
  icons: {
    icon: publicAsset('/favicon.png'),
  },
};

const THEME_INIT_SCRIPT = `
try {
  var t = localStorage.getItem('propsales_theme');
  if (t === 'light') {
    document.documentElement.classList.remove('dark');
  } else {
    document.documentElement.classList.add('dark');
  }
} catch (e) {}
`;

const TRANSLATE_INIT_SCRIPT = `
(function() {
  try {
    var isManual = localStorage.getItem('propsales_language_manual') === 'true';
    var savedLang = localStorage.getItem('propsales_language');
    var activeLang = (isManual && savedLang) ? savedLang : 'en';
    if (activeLang === 'en') {
      document.documentElement.classList.add('notranslate');
      var host = window.location.hostname;
      var domainVariants = ['', host, '.' + host, 'localhost', '127.0.0.1'];
      domainVariants.forEach(function(dom) {
        var domParam = dom ? '; domain=' + dom : '';
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/' + domParam;
        document.cookie = 'googtrans=/en/en; path=/' + domParam;
      });
    }
  } catch(e) {}
})();

function googleTranslateElementInit() {
  if (window.google && window.google.translate) {
    new window.google.translate.TranslateElement({
      pageLanguage: 'en',
      includedLanguages: 'en,ar,zh-CN,ja,ru,es,fr,de,hi',
      autoDisplay: false
    }, 'google_translate_element');
  }
}

(function() {
  try {
    var observer = new MutationObserver(function() {
      var loaderSelectors = [
        '.goog-te-spinner-pos',
        '.goog-te-spinner',
        '.VIpgJd-y6524b-O02E3c',
        '.VIpgJd-y6524b-Lg26de',
        '.VIpgJd-ZVi9od-ORwBfc',
        '#goog-gt-tt',
        '.goog-te-balloon-frame'
      ];
      loaderSelectors.forEach(function(sel) {
        var elems = document.querySelectorAll(sel);
        for (var i = 0; i < elems.length; i++) {
          var el = elems[i];
          if (el && el.parentNode) {
            el.parentNode.removeChild(el);
          }
        }
      });
    });
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    } else {
      document.addEventListener('DOMContentLoaded', function() {
        observer.observe(document.body, { childList: true, subtree: true });
      });
    }
  } catch(e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700;800&family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,600&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              .goog-te-banner-frame, .goog-te-banner, .goog-te-balloon-frame, #goog-gt-tt,
              .goog-te-spinner-pos, .goog-te-spinner, .VIpgJd-y6524b-O02E3c,
              .VIpgJd-y6524b-Lg26de, .VIpgJd-ZVi9od-ORwBfc, .goog-te-gadget,
              #google_translate_element, .goog-te-menu-frame, iframe.skiptranslate, iframe[id^=":"] {
                display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important;
              }
              body { top: 0px !important; position: static !important; }
              .goog-text-highlight { background-color: transparent !important; box-shadow: none !important; }
            `,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: TRANSLATE_INIT_SCRIPT }} />
        <script
          async
          type="text/javascript"
          src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
        />
      </head>
      <body className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased font-sans transition-colors duration-200">
        <div id="google_translate_element" style={{ display: 'none' }} />
        {children}
      </body>
    </html>
  );
}
