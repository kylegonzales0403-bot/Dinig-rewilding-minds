import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import { StoreProvider } from './store.tsx';
import { ToastHost } from './components/ui/Feedback.tsx';
import './index.css';
import './fx.css';
import './glass.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <App />
        <ToastHost />
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>
);
