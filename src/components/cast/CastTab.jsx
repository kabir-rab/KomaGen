import { useEffect, useRef, useState } from 'react';
import { ART_STYLES } from '../../features/config.js';
import { state } from '../../features/state.js';
import { changePortrait, deleteCharacter, drawPortrait, getCharacter, joinStoryRow, listCharacters, readPicture, readStoryline, saveCharacter, undoChange } from '../../features/castStudio.js';
import { openLightbox } from '../../features/lightbox.js';
import { confirmAction } from '../../features/settings.js';
import { subscribeProjects } from '../../features/projects.js';
import { TAB_EVENT, switchTab } from '../../features/ui.js';
import { requestUploadConsent } from '../../features/uiEvents.js';
import CharacterEditor from './CharacterEditor.jsx';
import CharacterList from './CharacterList.jsx';

export default function CastTab() {
  const [, setTick] = useState(0);
  // { id, created, original, form: { name, role, description }, wantsPicture, note, change }
  const [editing, setEditing] = useState(null);
  const editingRef = useRef(null);
  const fileRef = useRef(null);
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
    window.addEventListener(TAB_EVENT, onTab);
    const unsubscribe = subscribeProjects(refresh);
    return () => { window.removeEventListener(TAB_EVENT, onTab); unsubscribe(); };
  }, []);

  const open = (id) => {
    const c = id ? getCharacter(id) : null;
    const form = { name: c?.name || '', role: c?.role || 'other', description: c?.description || '' };
    setEditing({ id: id || crypto.randomUUID(), created: !id, original: form.name, form, wantsPicture: Boolean(c?.photo), note: '', change: '' });
    window.scrollTo(0, 0);
  };

  const save = (changes) => { saveCharacter(editing.id, changes, { create: editing.created }); refresh(); };
  // What is typed is shown as typed; what is stored is trimmed.
  const type = (field, value) => {
    const form = { ...editing.form, [field]: value };
    setEditing({ ...editing, form });
    save(editing.created ? form : { [field]: value });
  };
  const note = (text) => setEditing((now) => now && { ...now, note: text });

  const choosePicture = () => requestUploadConsent(() => {
    fileRef.current.value = '';
    fileRef.current.click();
  });

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const { id, created, form } = editing;
    try {
      const photo = await readPicture(file);
      saveCharacter(id, { ...(created ? form : {}), photo }, { create: created });
      note('');
    } catch (e) {
      note(e.message);
    }
    refresh();
  };

  const draw = async () => {
    const { id } = editing;
    note('');
    if (!(await drawPortrait(id))) note('The portrait could not be drawn. Please try again; the activity log says why.');
    refresh();
  };

  const setChange = (change) => setEditing((now) => now && { ...now, change });

  const apply = async () => {
    const { id, change } = editing;
    note('');
    if (await changePortrait(id, change)) setChange('');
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
  };

  const style = ART_STYLES.find((s) => s.id === state.styleId) || ART_STYLES[0];

  return (
    <section id="tab-cast" className="hidden">
      <input ref={fileRef} id="castUploadInput" type="file" accept="image/*" className="hidden" onChange={onFile} />
      {editing ? (
        <CharacterEditor
          editing={editing}
          character={getCharacter(editing.id)}
          styleName={style.label}
          heroName={state.hero?.name || ''}
          others={listCharacters().filter((c) => c.id !== editing.id)}
          onType={type}
          onMode={(wantsPicture) => setEditing({ ...editing, wantsPicture })}
          onChoosePicture={choosePicture}
          onRemovePhoto={() => { save({ photo: null }); setEditing((now) => ({ ...now, wantsPicture: false })); }}
          onLikeness={(keepLikeness) => save({ keepLikeness })}
          onDraw={draw}
          onChangeText={setChange}
          onApply={apply}
          onUndo={() => { undoChange(editing.id); note(''); refresh(); }}
          onView={openLightbox}
          onDelete={remove}
          onBack={finish}
        />
      ) : (
        <CharacterList characters={listCharacters()} onOpen={open} onView={openLightbox} onContinue={() => switchTab('create')} />
      )}
    </section>
  );
}
