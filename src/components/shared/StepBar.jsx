// The steps of a character editor, shared by the hero and the supporting characters, so that both go back the same way.

export const STEP_NAMES = ['Name', 'Mode', 'Create', 'Customise'];

/** `steps` says of each of the four whether it can be opened (`open`) and has been completed (`done`). */
export default function StepBar({ idPrefix, current, steps, onStep }) {
  return (
    <div role="group" aria-label="Steps" className="grid grid-cols-4 gap-1">
      {STEP_NAMES.map((name, i) => {
        const n = i + 1;
        const here = n === current;
        const { open, done } = steps[i];
        return (
          <button key={n} type="button" id={`${idPrefix}${n}`} disabled={!open} aria-current={here ? 'step' : undefined} onClick={() => onStep(n)}
            className={`min-h-[48px] min-w-0 rounded-xl border flex flex-col items-center justify-center text-[11px] font-semibold leading-tight transition disabled:opacity-35 disabled:cursor-not-allowed ${here ? 'bg-[#7C5CFC] border-[#7C5CFC] text-white' : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'}`}>
            {(here || done) && <span aria-hidden="true">{here ? n : '✓'}</span>}
            <span>{name}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Goes to the step before `step`. Nothing is changed by it. */
export function BackStep({ step, onClick, id }) {
  return (
    <button type="button" id={id} data-back onClick={onClick} className="pill-btn w-full py-2.5 min-h-[44px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold">
      ← Back to {STEP_NAMES[step - 2]}
    </button>
  );
}
