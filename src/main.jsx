import { createRoot } from 'react-dom/client';
import './pwa/install.js';
import './pwa/update.js';
import App from './App.jsx';
import './styles/index.css';
import './styles/base.css';
import './styles/app.css';

createRoot(document.getElementById('root')).render(<App />);
