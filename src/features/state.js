import { DEFAULT_IMAGE_MODEL, DEFAULT_TEXT_MODEL } from './config.js';

export let state = {
  apiKey: '',
  textModel: localStorage.getItem('komagen_text_model') || DEFAULT_TEXT_MODEL,
  keepRealistic: localStorage.getItem('komagen_keep_realistic') === 'true',
  imageModel: localStorage.getItem('komagen_image_model') || DEFAULT_IMAGE_MODEL,
  hero: JSON.parse(localStorage.getItem('komagen_hero') || 'null'),
  heroHistory: [],
  heroStep: 1,
  heroCreationMode: 'photo',
  storyStep: 1,
  draftScript: null,
  stories: JSON.parse(localStorage.getItem('komagen_stories') || '[]'),
  genreId: 'action',
  styleId: 'shonen',
  pageCount: 2,
  isRTL: false,
  activeStory: null,
  pageIndex: 0,
  zoom: 1,
  logs: [],
  rateLimitTimer: null
};
