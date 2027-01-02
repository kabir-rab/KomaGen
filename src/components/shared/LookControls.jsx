// The quick changes offered for a drawn character: the same controls for the hero and the supporting cast.
const HAIR_STYLES = [['bob', 'Bob Cut'], ['spiky', 'Spiky Shonen'], ['long', 'Long Flowing'], ['ponytail', 'High Ponytail']];
const OUTFITS = [['techwear', 'Techwear Jacket'], ['uniform', 'Academy Uniform'], ['armor', 'Neon Armor'], ['cloak', 'Wanderer Cloak']];
const HAIR_COLORS = [['#E2E8F0', 'Silver'], ['#EF4444', 'Crimson'], ['#3B82F6', 'Cobalt'], ['#A855F7', 'Violet'], ['#18181B', 'Obsidian'], ['#F59E0B', 'Amber']];
const SKIN_TONES = [['#FDE2D2', 'Porcelain'], ['#F1C29B', 'Warm Light'], ['#D99B6C', 'Tan'], ['#B57449', 'Bronze'], ['#7D4B2B', 'Deep']];

const select = 'w-full mt-1 bg-black/40 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#7C5CFC]';
const label = 'text-[10px] uppercase tracking-wider text-zinc-400 font-semibold';

/**
 * `ids` names the elements; `onPick(trait, value, button)` takes a choice ('' means keep current).
 * `selected` shows the choices made; leave it out where the page marks them itself, as the hero's does.
 * A pet has fur where a person has hair, and no hairstyle or skin tone.
 */
export default function LookControls({ ids, onPick, selected, pet = false }) {
  const dropdown = (trait, id, title, options) => (
    <div>
      <label className={label} htmlFor={id}>{title}</label>
      <select id={id} {...(selected ? { value: selected[trait] || '' } : {})} onChange={(event) => onPick(trait, event.currentTarget.value)} className={select}>
        <option value="">Keep current</option>
        {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </div>
  );
  const swatches = (trait, id, title, colours) => (
    <div className="space-y-1.5">
      <span className={label}>{title}</span>
      <div className="flex items-center gap-2.5" id={id}>
        {colours.map(([value, name]) => (
          <button key={value} type="button" title={name} aria-label={`${title}: ${name}`}
            {...(selected ? { 'aria-pressed': selected[trait] === value } : {})}
            // A second tap on the chosen colour keeps the current one.
            onClick={(event) => onPick(trait, selected && selected[trait] === value ? '' : value, event.currentTarget)}
            className={`swatch-btn${selected && selected[trait] === value ? ' active' : ''}`} style={{ background: value }} />
        ))}
      </div>
    </div>
  );
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        {!pet && dropdown('hairStyle', ids.hairStyle, 'Hair Style', HAIR_STYLES)}
        {dropdown('outfit', ids.outfit, pet ? 'Outfit / Accessory' : 'Outfit / Gear', OUTFITS)}
      </div>
      {!pet && <p className="text-[11px] text-zinc-400">Some hairstyles add hair. Leave the style on “Keep current” to keep yours.</p>}
      {swatches('hairColor', ids.hairSwatches, pet ? 'Fur Color' : 'Hair Color', HAIR_COLORS)}
      {!pet && swatches('skinColor', ids.skinSwatches, 'Skin Tone', SKIN_TONES)}
    </>
  );
}
