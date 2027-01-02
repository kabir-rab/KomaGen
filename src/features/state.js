import { DEFAULT_IMAGE_MODEL, DEFAULT_TEXT_MODEL } from './config.js';

// The old key was written as 'false' by every fresh start, so it never recorded a real choice.
localStorage.removeItem('komagen_keep_realistic');

export let state = {
  apiKey: '',
  textModel: localStorage.getItem('komagen_text_model') || DEFAULT_TEXT_MODEL,
  keepRealistic: localStorage.getItem('komagen_keep_realistic_v2') !== 'false',
  imageModel: localStorage.getItem('komagen_image_model') || DEFAULT_IMAGE_MODEL,
  hero: null, // hydrated from IndexedDB by boot()
  heroHistory: [],
  heroStep: 1,
  heroCreationMode: 'photo',
  storyStep: 1,
  // { title, synopsis, characters: {hero, supporting}, pages, scenesKey }
  draftScript: null,
  stories: JSON.parse(localStorage.getItem('komagen_stories') || '[]'),
  genreId: 'action',
  styleId: 'shonen',
  pageCount: 2,
  isRTL: false,
  readerRTL: false,
  directionFor: null,
  activeStory: null,
  // The open project (see projects.js). `cast` are its supporting characters:
  // { id, name, role, description, photo, portrait, keepLikeness }
  projectId: null,
  cast: [],
  comics: [],
  ready: false,
  pageIndex: 0,
  zoom: 1,
  logs: [],
  rateLimitTimer: null
};

export const defaultHeroTraits = () => ({
  hairStyle: 'bob',
  hairColor: '#E2E8F0',
  skinColor: '#FDE2D2',
  outfit: 'techwear',
  accessory: true,
  seed: 0
});

export const untouchedHeroTraits = () => ({
  hairStyle: false,
  hairColor: false,
  skinColor: false,
  outfit: false
});
