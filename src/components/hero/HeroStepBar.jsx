import { useEffect, useState } from 'react';
import { HERO_RENDER_EVENT, goToHeroStep } from '../../features/avatar.js';
import { hasHeroBase, hasValidHeroName } from '../../features/gates.js';
import { state } from '../../features/state.js';
import StepBar from '../shared/StepBar.jsx';

export default function HeroStepBar() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const sync = () => setTick((n) => n + 1);
    window.addEventListener(HERO_RENDER_EVENT, sync);
    sync();
    return () => window.removeEventListener(HERO_RENDER_EVENT, sync);
  }, []);
  const named = hasValidHeroName();
  const drawn = named && hasHeroBase();
  const started = named && (drawn || state.heroStep > 2 || Boolean(state.hero?.originalImage || document.getElementById('heroDesc')?.value.trim()));
  const steps = [
    { open: true, done: named },
    { open: named, done: started },
    { open: named, done: drawn },
    { open: drawn, done: drawn },
  ];
  // Finalize (step 5) is part of Customise.
  return <StepBar idPrefix="heroDot" current={Math.min(state.heroStep || 1, 4)} steps={steps} onStep={goToHeroStep} />;
}
