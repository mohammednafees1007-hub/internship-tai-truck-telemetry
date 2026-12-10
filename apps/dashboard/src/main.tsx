import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

const EquipmentHealthView = import.meta.env.VITE_LOCAL_MODE === 'synthetic'
  && new URLSearchParams(location.search).get('view') === 'equipment-health'
  ? lazy(() => import('./views/EquipmentHealthView')) : null;

if (EquipmentHealthView) document.title = 'Equipment Health | Simulated Fleet';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {EquipmentHealthView ? <Suspense fallback={<p role="status">Loading equipment health…</p>}><EquipmentHealthView /></Suspense> : <App />}
    </ErrorBoundary>
  </StrictMode>,
);
