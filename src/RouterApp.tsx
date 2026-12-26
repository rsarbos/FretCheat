import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import LegacyApp from './App';
import { HubPage } from './pages/HubPage';
import { FretSoloPage } from './pages/FretSoloPage';
import { FretSheetPage } from './pages/FretSheetPage';
import { FretTunerPage } from './pages/FretTunerPage';

const FretWalkPage = lazy(() =>
  import('./pages/FretWalkPage').then(({ FretWalkPage }) => ({ default: FretWalkPage }))
);

function LegacyFretMapRedirect() {
  const location = useLocation();
  return (
    <Navigate
      to={{ pathname: '/fretsolo', search: location.search, hash: location.hash }}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HubPage />} />
        <Route path="/fretsolo" element={<FretSoloPage />} />
        <Route path="/fretmap" element={<LegacyFretMapRedirect />} />
        <Route path="/studio" element={<LegacyApp />} />
        <Route path="/fretsheet" element={<FretSheetPage />} />
        <Route path="/cheatsheet" element={<FretSheetPage />} />
        <Route path="/frettuner" element={<FretTunerPage />} />
        <Route
          path="/fretwalk"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#ECECE8]" aria-label="Loading FretWalk" />}>
              <FretWalkPage />
            </Suspense>
          }
        />
        <Route path="/auth/callback" element={<LegacyApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
