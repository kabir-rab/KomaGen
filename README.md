# KomaGen — AI Manga & Comic Book PWA

An ultra-modern, client-side Progressive Web App (PWA) for generating consistent **1 to 4 page anime & manga comics** with Google Gemini, ready to host on **GitHub Pages**.

## Features Included
- **Desktop 3-Column Studio & Mobile Bottom-Tab App**
- **Character Studio**: Create one main hero from a photo or prompt and refine it iteratively with edits.
- **Anime/Manga Art Styles**: Modern Shonen, B&W Manga, 90s Retro Anime, Seinen/Dark, and Chibi/Cozy.
- **Genre & Pacing Controls**: Action, Adventure, Dramatic, Sad/Melancholic, Comedy.
- **Japanese Right-to-Left (RTL) Flip**: Both reader navigation flip and AI panel reading-order directive.
- **Local Story Library**: Auto-saves stories and pages offline in `IndexedDB` (`Dexie.js`).
- **Built-in Debug & Error Console**: Live collapsible terminal drawer with timestamps, status badges, and one-click copy.
- **API Rate Limit Banner**: Detects HTTP `429` / quota limits and displays a live countdown timer showing when the API resets.
- **Gmail Sign-In & BYOK Settings**: Includes Google Identity Services sign-in + direct Gemini API key setup (note: Google blocks third-party static sites from silently minting API keys on a user's account, so users copy their free key once from Google AI Studio and paste it locally).

## Deploy to GitHub Pages in 2 Minutes
1. Extract this zip file and upload all contents to a new GitHub repository (`main` branch).
2. In your repository on GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Push or re-run the included workflow (`.github/workflows/deploy.yml`). Your PWA will automatically build and go live!

## Local Development
```bash
npm install
npm run dev
```
