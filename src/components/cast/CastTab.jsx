import { useEffect, useRef, useState } from 'react';
import { ART_STYLES } from '../../features/config.js';
import { state } from '../../features/state.js';
import { changePortrait, deleteCharacter, drawPortrait, getCharacter, joinStoryRow, listCharacters, readPicture, readStoryline, saveCharacter, undoChange } from '../../features/castStudio.js';
import { openLightbox } from '../../features/lightbox.js';
import { confirmAction } from '../../features/settings.js';
import { subscribeProjects } from '../../features/projects.js';
import { TAB_EVENT, switchTab } from '../../features/ui.js';
import { requestUploadConsent } from '../../features/uiEvents.js';
import { EDIT_CHARACTER_EVENT, backToStory } from '../../features/editLink.js';
import { useFromStory } from '../shared/BackToStory.jsx';
import CharacterEditor from './CharacterEditor.jsx';
import CharacterList from './CharacterList.jsx';

export default function CastTab() {
  const [, setTick] = useState(0);
  // { id, created, original, step, form: { name, role, description }, kind, mode, picks, change, note }
  const [editing, setEditing] = useState(null);
  const editingRef = useRef(null);
  const fileRef = useRef(null);
  const fromStory = useFromStory();
  editingRef.current = editing;
  const refresh = () => setTick((n) => n + 1);

  // Leaving the editor: a name cannot be left empty, and a new character may be one from the storyline.
  const finish = () => {
    const open = editingRef.current;
    if (!open) return;
    editingRef.current = null;
    if (!open.form.name.trim() && open.original) saveCharacter(open.id, { name: open.original });
    if (open.created) joinStoryRow(open.id);
    setEditing(null);
  };

  useEffect(() => {
    const onTab = () => { finish(); readStoryline(); refresh(); };
    const onEdit = ({ detail: { id } }) => { if (!id || getCharacter(id)) open(id); };
    window.addEventListener(TAB_EVENT, onTab);
    window.addEventListener(EDIT_CHARACTER_EVENT, onEdit);
    const unsubscribe = subscribeProjects(refresh);
    return () => {
      window.removeEventListener(TAB_EVENT, onTab);
      window.removeEventListener(EDIT_CHARACTER_EVENT, onEdit);
      unsubscribe();
    };
  }, []);

  // A drawn character opens on their portrait; anyone else where there is something left to do.
  const firstStep = (c) => {
    if (!c?.name) return 1;
    if (c.portrait) return 4;
    return c.photo || c.mode || c.description ? 3 : 2;
  };

  const open = (id) => {
    const c = id ? getCharacter(id) : null;
    const form = { name: c?.name || '', role: c?.role || 'other', description: c?.description || '' };
    setEditing({
      id: id || crypto.randomUUID(), created: !id, original: form.name, step: firstStep(c), form,
      kind: c?.kind || 'person', mode: c?.mode || '', picks: {}, change: '', note: '',
    });
    window.scrollTo(0, 0);
  };

  const patch = (changes) => setEditing((now) => now && { ...now, ...changes });
  const note = (text) => patch({ note: text });
  const save = (changes) => { saveCharacter(editing.id, changes, { create: editing.created }); refresh(); };
  // What a new character has so far; the kind and mode may have been chosen before there was a name.
  const draftOf = ({ created, form, kind, mode }) => (created ? { ...form, kind, ...(mode ? { mode } : {}) } : {});
  // What is typed is shown as typed; what is stored is trimmed.
  const type = (field, value) => {
    const form = { ...editing.form, [field]: value };
    setEditing({ ...editing, form });
    save(editing.created ? draftOf({ ...editing, form }) : { [field]: value });
  };
  const goTo = (step) => { patch({ step, note: '' }); window.scrollTo(0, 0); };
  const chooseKind = (kind) => { patch({ kind }); save({ kind }); };

  const chooseMode = async (mode) => {
    const { id, form } = editing;
    if (mode === 'text' && getCharacter(id)?.photo) {
      const name = form.name.trim() || 'this character';
      const ok = await confirmAction('Remove picture', `Text to Character does not use a picture. Remove the uploaded picture of ${name}?`, 'Remove picture');
      if (!ok) return;
      save({ mode, photo: null });
    } else {
      save({ mode });
    }
    patch({ mode, step: 3, note: '' });
  };

  const choosePicture = () => requestUploadConsent(() => {
    fileRef.current.value = '';
    fileRef.current.click();
  });

  const addPicture = async (file) => {
    if (!file) return;
    const { id, created, kind } = editing;
    try {
      const photo = await readPicture(file);
      saveCharacter(id, { ...draftOf(editing), kind, mode: 'upload', photo }, { create: created });
      patch({ mode: 'upload', note: '' });
    } catch (e) {
      note(e.message);
    }
    refresh();
  };

  const draw = async () => {
    const { id, kind, mode } = editing;
    note('');
    if (await drawPortrait(id)) {
      // A character from the storyline has only now joined the cast, which is where these are kept.
      saveCharacter(id, { kind, ...(mode ? { mode } : {}) });
      patch({ step: 4 });
    } else {
      note('The portrait could not be drawn. Please try again; the activity log says why.');
    }
    refresh();
  };

  const pick = (trait, value) => setEditing((now) => now && { ...now, picks: { ...now.picks, [trait]: value } });

  const apply = async () => {
    const { id, picks, change } = editing;
    note('');
    if (await changePortrait(id, picks, change)) patch({ picks: {}, change: '' });
    else note('The change could not be made, so the portrait is as it was. Please try again; the activity log says why.');
    refresh();
  };

  const remove = async () => {
    const name = editing.form.name.trim() || 'this character';
    const ok = await confirmAction('Delete character', `Delete ${name}, with their pictures, from the cast and the storyline?`, 'Delete');
    if (!ok) return;
    deleteCharacter(editing.id);
    editingRef.current = null;
    setEditing(null);
    if (fromStory) backToStory();
  };

  const style = ART_STYLES.find((s) => s.id === state.styleId) || ART_STYLES[0];

  return (
    <section id="tab-cast" className="hidden">
      <input ref={fileRef} id="castUploadInput" type="file" accept="image/*" className="hidden" onChange={(e) => addPicture(e.target.files?.[0])} />
      {editing ? (
        <CharacterEditor
          editing={editing}
          character={getCharacter(editing.id)}
          styleName={style.label}
          heroName={state.hero?.name || ''}
          others={listCharacters().filter((c) => c.id !== editing.id)}
          onType={type}
          onStep={goTo}
          onKind={chooseKind}
          onMode={chooseMode}
          onChoosePicture={choosePicture}
          onDropPicture={(file) => requestUploadConsent(() => addPicture(file))}
          onRemovePhoto={() => save({ photo: null, mode: 'upload' })}
          onLikeness={(keepLikeness) => save({ keepLikeness })}
          onDraw={draw}
          onPick={pick}
          onChangeText={(change) => patch({ change })}
          onApply={apply}
          onUndo={() => { undoChange(editing.id); note(''); refresh(); }}
          onView={openLightbox}
          onDelete={remove}
          fromStory={fromStory}
          onBack={fromStory ? backToStory : finish}
        />
      ) : (
        <CharacterList characters={listCharacters()} onOpen={open} onView={openLightbox} onContinue={() => switchTab('create')} />
      )}
    </section>
  );
}
