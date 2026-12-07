import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/results.css';
import './styles/preview.css';
import './styles/overlay.css';
import './styles/menus.css';
import './styles/controls.css';
import './styles/views.css';
import './styles/responsive.css';
import './styles/premium.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
