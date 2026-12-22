import React, { lazy, Suspense, useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import './index.css';

// Each version loads on its own, so visitors only download the one they open.
const App = lazy(() => import('./App'));
const PortfolioV2 = lazy(() => import('./components/v2/PortfolioV2'));
const PortfolioV3 = lazy(() => import('./components/v3/PortfolioV3'));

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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary name="RootLevel">
      <Suspense fallback={null}>
        <RootRouter />
      </Suspense>
    </ErrorBoundary>
  </React.StrictMode>
);
