import React, { useState } from 'react';
import { X, Key, ShieldAlert, ExternalLink, Mail } from 'lucide-react';
import { addLog } from '../../services/logger';

export default function SettingsModal({ isOpen, onClose, apiKey, setApiKey, googleClientId, setGoogleClientId }) {
  const [localKey, setLocalKey] = useState(apiKey || '');
  const [localClientId, setLocalClientId] = useState(googleClientId || '');
  const [gmailStatus, setGmailStatus] = useState('');

  if (!isOpen) return null;

  const handleSave = () => {
    setApiKey(localKey.trim());
    setGoogleClientId(localClientId.trim());
    localStorage.setItem('komagen_api_key', localKey.trim());
    localStorage.setItem('komagen_google_client_id', localClientId.trim());
    addLog('info', 'Settings', 'Updated local API configuration.');
    onClose();
  };

  // Real Google OAuth Identity flow (requires user's own OAuth Client ID for GitHub Pages)
  const handleGmailSignIn = () => {
    if (!localClientId.trim()) {
      setGmailStatus('Browser security requires a Google OAuth Client ID for Gmail sign-in on GitHub Pages, or paste your Gemini key directly below.');
      addLog('warn', 'GoogleAuth', 'Attempted Gmail sign-in without OAuth Client ID configured.');
      return;
    }
    if (!window.google?.accounts?.oauth2) {
      setGmailStatus('Google Identity Services script is still loading. Try again in a moment.');
      return;
    }
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: localClientId.trim(),
        scope: 'openid email profile https://www.googleapis.com/auth/cloud-platform',
        callback: (response) => {
          if (response.error) {
            addLog('error', 'GoogleAuth', 'OAuth sign-in failed', response);
            setGmailStatus(`Sign-in error: ${response.error}`);
            return;
          }
          addLog('info', 'GoogleAuth', 'Signed in with Google successfully. Redirecting to API Key setup.');
          setGmailStatus('Signed in! Note: Google requires creating/copying your free Gemini API key once in Google AI Studio.');
        }
      });
      tokenClient.requestAccessToken();
    } catch (err) {
      addLog('error', 'GoogleAuth', err.message);
      setGmailStatus(err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#141418] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Key className="w-5 h-5 text-[#7C5CFC]" /> API & Account Settings
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Gmail / Google Sign-In Section */}
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">Sign in with Gmail (Google)</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#7C5CFC]/20 text-[#7C5CFC]">BYOK Flow</span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Google does not allow third-party GitHub Pages apps to silently auto-mint Gemini API keys on a user&apos;s account for security reasons. You can sign in with Google below or grab a free key in 1 click from AI Studio.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleGmailSignIn}
              className="flex-1 flex items-center justify-center gap-2 bg-white text-black font-medium text-xs py-2.5 px-3 rounded-lg hover:bg-zinc-200 transition"
            >
              <Mail className="w-4 h-4" /> Continue with Gmail
            </button>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 bg-[#7C5CFC]/20 text-[#c4b5fd] border border-[#7C5CFC]/30 text-xs font-medium py-2.5 px-3 rounded-lg hover:bg-[#7C5CFC]/30 transition"
            >
              Get Key <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          {gmailStatus && <p className="text-xs text-amber-300">{gmailStatus}</p>}
          <input
            type="text"
            placeholder="Optional: Google OAuth Client ID (for custom login)"
            value={localClientId}
            onChange={(e) => setLocalClientId(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-[#7C5CFC]"
          />
        </div>

        {/* Direct Gemini API Key */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-zinc-300">Gemini API Key (Stored locally on device)</label>
          <input
            type="password"
            placeholder="AIzaSy..."
            value={localKey}
            onChange={(e) => setLocalKey(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#7C5CFC]"
          />
          <div className="flex items-start gap-2 text-[11px] text-zinc-400">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>Your key never leaves your browser and is stored only in localStorage.</span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-400 hover:text-white">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 text-sm font-medium bg-[#7C5CFC] hover:bg-[#6B48F5] text-white rounded-xl transition"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
