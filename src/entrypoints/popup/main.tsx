import { createRoot } from 'react-dom/client';
import App from './App';
import '../../ui/tokens.css';
import './style.css';
import { initI18n } from '../../core/i18n';

createRoot(document.getElementById('root')!).render(<App />);

requestAnimationFrame(() => void initI18n());
