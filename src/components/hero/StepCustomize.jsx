import { updateHeroTrait, onHeroEditPromptInput, resetHeroPicks, runHeroGeneration, setHeroStep } from '../../features/avatar.js';
import { undoHeroEdit } from '../../features/hero.js';

export default function StepCustomize() {
  return (
    <div id="hero-step-4" className="hidden hero-step-panel space-y-3.5">
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
            Hair Style
          </label>
          <select id="custHairStyle" onChange={(event) => { updateHeroTrait('hairStyle', event.currentTarget.value); }} className="w-full mt-1 bg-black/40 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#7C5CFC]">
            <option value="">
              Keep current
            </option>
            <option value="bob">
              Bob Cut
            </option>
            <option value="spiky">
              Spiky Shonen
            </option>
            <option value="long">
              Long Flowing
            </option>
            <option value="ponytail">
              High Ponytail
            </option>
          </select>
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
            Outfit / Gear
          </label>
          <select id="custOutfit" onChange={(event) => { updateHeroTrait('outfit', event.currentTarget.value); }} className="w-full mt-1 bg-black/40 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#7C5CFC]">
            <option value="">
              Keep current
            </option>
            <option value="techwear">
              Techwear Jacket
            </option>
            <option value="uniform">
              Academy Uniform
            </option>
            <option value="armor">
              Neon Armor
            </option>
            <option value="cloak">
              Wanderer Cloak
            </option>
          </select>
        </div>
      </div>
      <p className="text-[11px] text-zinc-400">
        Some hairstyles add hair. Leave the style on “Keep current” to keep yours.
      </p>
      <div className="space-y-1.5">
        <label className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
          Hair Color
        </label>
        <div className="flex items-center gap-2.5" id="hairColorSwatches">
          <button type="button" onClick={(event) => { updateHeroTrait('hairColor', '#E2E8F0', event.currentTarget); }} className="swatch-btn" style={{ "background": "#E2E8F0" }} title="Silver" />
          <button type="button" onClick={(event) => { updateHeroTrait('hairColor', '#EF4444', event.currentTarget); }} className="swatch-btn" style={{ "background": "#EF4444" }} title="Crimson" />
          <button type="button" onClick={(event) => { updateHeroTrait('hairColor', '#3B82F6', event.currentTarget); }} className="swatch-btn" style={{ "background": "#3B82F6" }} title="Cobalt" />
          <button type="button" onClick={(event) => { updateHeroTrait('hairColor', '#A855F7', event.currentTarget); }} className="swatch-btn" style={{ "background": "#A855F7" }} title="Violet" />
          <button type="button" onClick={(event) => { updateHeroTrait('hairColor', '#18181B', event.currentTarget); }} className="swatch-btn" style={{ "background": "#18181B" }} title="Obsidian" />
          <button type="button" onClick={(event) => { updateHeroTrait('hairColor', '#F59E0B', event.currentTarget); }} className="swatch-btn" style={{ "background": "#F59E0B" }} title="Amber" />
        </div>
      </div>
      <div className="space-y-1.5">
        <label className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
          Skin Tone
        </label>
        <div className="flex items-center gap-2.5" id="skinColorSwatches">
          <button type="button" onClick={(event) => { updateHeroTrait('skinColor', '#FDE2D2', event.currentTarget); }} className="swatch-btn" style={{ "background": "#FDE2D2" }} title="Porcelain" />
          <button type="button" onClick={(event) => { updateHeroTrait('skinColor', '#F1C29B', event.currentTarget); }} className="swatch-btn" style={{ "background": "#F1C29B" }} title="Warm Light" />
          <button type="button" onClick={(event) => { updateHeroTrait('skinColor', '#D99B6C', event.currentTarget); }} className="swatch-btn" style={{ "background": "#D99B6C" }} title="Tan" />
          <button type="button" onClick={(event) => { updateHeroTrait('skinColor', '#B57449', event.currentTarget); }} className="swatch-btn" style={{ "background": "#B57449" }} title="Bronze" />
          <button type="button" onClick={(event) => { updateHeroTrait('skinColor', '#7D4B2B', event.currentTarget); }} className="swatch-btn" style={{ "background": "#7D4B2B" }} title="Deep" />
        </div>
      </div>
      <div>
        <input id="heroEditPrompt" type="text" onInput={(event) => { onHeroEditPromptInput(); }} placeholder="Pick presets above and/or type custom tweaks (all sent together)" className="w-full bg-black/40 border border-white/15 rounded-2xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#7C5CFC]" />
      </div>
      <div className="space-y-2 pt-1">
        <button type="button" onClick={(event) => { runHeroGeneration('edit'); }} id="applyEditBtn" className="pill-btn w-full py-3 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-xs font-semibold shadow-lg shadow-[#7C5CFC]/20">
          {" Apply Changes / Regenerate "}
        </button>
        <button type="button" id="undoEditBtn" onClick={(event) => { undoHeroEdit(); resetHeroPicks(); }} className="hidden pill-btn w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold">
          {" Undo last change "}
        </button>
        <button type="button" onClick={(event) => { setHeroStep(5); }} className="pill-btn w-full py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold">
          {" Finalize Character "}
        </button>
      </div>
    </div>
  );
}
