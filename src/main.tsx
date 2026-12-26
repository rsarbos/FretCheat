import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './RouterApp';
import { ErrorBoundary } from './components/shared/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
