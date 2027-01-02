import { closeSettings, saveSettings } from '../../features/settings.js';

export default function SettingsModal() {
  return (
    <div id="settingsModal" className="hidden fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#141418] border border-white/10 rounded-2xl max-w-sm w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base">
            {"Gemini API & Model Settings"}
          </h3>
          <button onClick={(event) => { closeSettings(); }} className="text-zinc-400 hover:text-white">
            ✕
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-300">
              Gemini API Key (saved locally)
            </label>
            <input id="apiKeyInput" type="password" placeholder="AIzaSy..." className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#7C5CFC]" />
            <p className="text-[11px] text-zinc-400 mt-1">
              {"Get a key from "}
              <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-[#a78bfa] underline">
                Google AI Studio
              </a>
              .
            </p>
          </div>
          <div>
            <label className="text-xs text-zinc-300">
              Script / Text Model
            </label>
            <input id="textModelInput" type="text" placeholder="gemini-3.8-flash" className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#7C5CFC]" />
          </div>
          <div>
            <label className="text-xs text-zinc-300">
              Image Generation Model
            </label>
            <input id="imageModelInput" type="text" placeholder="gemini-nano-banana-3" className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#7C5CFC]" />
          </div>
        </div>
        <p id="settingsError" role="alert" className="hidden text-xs text-rose-300" />
        <div className="flex justify-end gap-2">
          <button onClick={(event) => { closeSettings(); }} className="px-4 py-2 text-xs text-zinc-400">
            Cancel
          </button>
          <button id="settingsSaveBtn" onClick={(event) => { saveSettings(); }} className="px-4 py-2 text-xs font-semibold bg-[#7C5CFC] text-white rounded-xl disabled:opacity-50">
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
