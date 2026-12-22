import React, { lazy, startTransition, Suspense, useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import './base.css';
import PortfolioV3 from './components/v3/PortfolioV3';

// The current site is in the main file. The earlier versions bring their own styles and fonts when opened.
const earlier = <T,>(load: () => Promise<T>) => {
  const fonts = document.createElement('link');
  fonts.rel = 'stylesheet';
  fonts.href =
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Rajdhani:wght@500;600;700&display=swap';
  document.head.append(fonts);
  return Promise.all([load(), import('./index.css')]).then(([m]) => m);
};
const App = lazy(() => earlier(() => import('./App')));
const PortfolioV2 = lazy(() => earlier(() => import('./components/v2/PortfolioV2')));

// Force browser tab title when on V1
const TAB_TITLE = 'YASIR DEVELOPER PORTFOLIO';
if (typeof document !== 'undefined') {
  const updateTitle = () => {
    if (window.location.pathname.startsWith('/v1') || window.location.hash.startsWith('#/v1')) {
      document.title = TAB_TITLE;
    }
  };
  window.addEventListener('focus', updateTitle);
  window.addEventListener('blur', updateTitle);
  document.addEventListener('visibilitychange', updateTitle);
}

const RootRouter: React.FC = () => {
  const [isV1, setIsV1] = useState(() => {
    return window.location.pathname.startsWith('/v1') || window.location.hash.startsWith('#/v1');
  });

  useEffect(() => {
    const handlePopState = () => {
      setIsV1(window.location.pathname.startsWith('/v1') || window.location.hash.startsWith('#/v1'));
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  if (isV1) {
    return (
      <>
        <App />
        <div className="fixed bottom-5 right-5 z-50 pointer-events-auto">
          <a
            href="/"
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/85 hover:bg-black text-white/90 hover:text-white border border-orange-500/30 backdrop-blur-md shadow-2xl text-xs font-mono transition-all hover:scale-105 active:scale-95 group transform-gpu"
            title="Go to the current site"
          >
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            <span>Current site</span>
          </a>
        </div>
      </>
    );
  }

  // The bento version stays reachable at /v2; the root path is the current site.
  return window.location.pathname.startsWith('/v2') ? <PortfolioV2 /> : <PortfolioV3 />;
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
// The first screen is already on the page (index.html), so React may build the rest in small steps
// and the entrance carries on from where it was.
startTransition(() =>
  root.render(
    <React.StrictMode>
      <ErrorBoundary name="RootLevel">
        <Suspense fallback={null}>
          <RootRouter />
        </Suspense>
      </ErrorBoundary>
    </React.StrictMode>
  )
);
