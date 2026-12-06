import { createRoot } from 'react-dom/client';
import PayFoodApp from './payfood-app';
import { ErrorBoundary } from '@/components/error-boundary';
import './index.css';
import './payfood-app.css';

createRoot(document.getElementById('root')!, {
  onCaughtError: (error, errorInfo) => console.error(error, errorInfo.componentStack),
}).render(
  <ErrorBoundary>
    <PayFoodApp />
  </ErrorBoundary>,
);
