import pkg from '../package.json';

// Set the version in package.json. Update the date here on each release.
export const VERSION = pkg.version;
export const IS_BETA = VERSION.includes('-beta');
export const RELEASE_DATE = '25 December 2026';
