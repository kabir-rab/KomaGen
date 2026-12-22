import Dexie from 'dexie';

export const db = new Dexie('KomaGenDB');

db.version(1).stores({
  hero: 'id, name, styleId, updatedAt',
  stories: '++id, title, genreId, styleId, pageCount, isRTL, createdAt',
  pages: '++id, storyId, pageNumber'
});
