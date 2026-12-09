import { createRoot } from 'react-dom/client';
import App from './App';
import '../../ui/tokens.css';

createRoot(document.getElementById('root')!).render(<App />);

import { initI18n } from '../../core/i18n';

requestAnimationFrame(() => void initI18n());
