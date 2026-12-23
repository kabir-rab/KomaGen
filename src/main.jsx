import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './pwa/install.js';
import App from './App.jsx';
import './styles/index.css';
import './styles/base.css';
import './styles/app.css';

registerSW({ immediate: true });
createRoot(document.getElementById('root')).render(<App />);
