import React, { useState } from 'react';
import { Upload, Sparkles, Wand2, User } from 'lucide-react';
import { ART_STYLES } from '../../constants/styles';
import { generateHeroImage } from '../../services/geminiClient';

export default function CharacterStudio({ hero, onSaveHero, apiKey, styleId, setStyleId, onRateLimit }) {
  const [name, setName] = useState(hero?.name || 'Kira');
  const [description, setDescription] = useState(
    hero?.description || 'Silver bob-cut hair, glowing blue visor, dark techwear jacket with red accents'
  );
  const [editPrompt, setEditPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedStyle = ART_STYLES.find((s) => s.id === styleId) || ART_STYLES[0];

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onSaveHero({
        id: 'main-hero',
        name,
        description,
        styleId,
        image: reader.result,
        updatedAt: Date.now()
      });
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (isEdit = false) => {
    setLoading(true);
    try {
      const img = await generateHeroImage({
        apiKey,
        prompt: description,
        stylePrompt: selectedStyle.prompt,
        referenceImageBase64: isEdit ? hero?.image : null,
        editPrompt: isEdit ? editPrompt : null
      });
      onSaveHero({
        id: 'main-hero',
        name,
        description: isEdit ? `${description}; updated: ${editPrompt}` : description,
        styleId,
        image: img,
        updatedAt: Date.now()
      });
      if (isEdit) setEditPrompt('');
    } catch (err) {
      if (err.name === 'RateLimitError') onRateLimit(err);
      else alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Hero Character Studio</h2>
          <p className="text-xs text-zinc-400">Create or upload one main hero to stay consistent across every comic page.</p>
        </div>
        <label className="cursor-pointer flex items-center gap-2 text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded-xl transition">
          <Upload className="w-4 h-4 text-[#7C5CFC]" />
          Upload Photo
          <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </label>
      </div>

      {/* Preview Card */}
      <div className="bg-[#141418] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-center">
        <div className="w-44 h-44 rounded-xl bg-black/50 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
          {hero?.image ? (
            <img src={hero.image} alt={name} className="w-full h-full object-cover" />
          ) : (
            <div className="text-center text-zinc-500 space-y-2 p-3">
              <User className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-[11px]">No hero sheet yet</p>
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-3">
          <div>
            <label className="text-xs text-zinc-400">Hero Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#7C5CFC]"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Character Prompt</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#7C5CFC]"
            />
          </div>
          <button
            disabled={loading}
            onClick={() => handleGenerate(false)}
            className="w-full flex items-center justify-center gap-2 bg-[#7C5CFC] hover:bg-[#6B48F5] disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-xl transition"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Generating Hero Sheet...' : 'Generate Hero Sheet'}
          </button>
        </div>
      </div>

      {/* Iterative Refinement */}
      {hero?.image && (
        <div className="bg-[#141418] border border-white/10 rounded-2xl p-4 space-y-2">
          <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-[#7C5CFC]" /> Customize Existing Hero with Prompt
          </label>
          <div className="flex gap-2">
            <input
              placeholder='e.g. "Change jacket to crimson red, add a small cheek scar"'
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#7C5CFC]"
            />
            <button
              disabled={loading || !editPrompt.trim()}
              onClick={() => handleGenerate(true)}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-40 text-sm font-medium rounded-xl transition"
            >
              Refine
            </button>
          </div>
        </div>
      )}

      {/* Art Style Selector */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-zinc-400">Locked Art Style</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ART_STYLES.map((style) => (
            <button
              key={style.id}
              onClick={() => setStyleId(style.id)}
              className={`p-3 rounded-xl border text-left transition ${
                styleId === style.id
                  ? 'bg-[#7C5CFC]/20 border-[#7C5CFC] text-white'
                  : 'bg-[#141418] border-white/10 text-zinc-400 hover:border-white/20'
              }`}
            >
              <div className="text-xs font-semibold">{style.label}</div>
              <div className="text-[10px] opacity-70">{style.badge}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
