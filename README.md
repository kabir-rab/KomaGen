# KomaGen

AI manga studio, built with React, Vite and Tailwind CSS as an installable PWA.

## Deploy
1. Push these files to the `main` branch of `KomaGen-`.
2. In the repository, open Settings → Pages and set Source to **GitHub Actions**.
3. The site appears at `https://<your-username>.github.io/KomaGen-/`.

## Develop
`npm install`, then `npm run dev`.

## Layout
- `src/components/` – UI, grouped by screen
- `src/features/` – app logic, grouped by concern
- `src/styles/` – Tailwind entry and custom CSS
- `public/icons/` – PWA icons

The logic in `src/features/` updates the DOM by element id, as the original did. Keep components free of
React state unless you move that part of the logic into React too, or re-renders may overwrite it.
## Licence
KomaGen is released under the [MIT Licence](LICENSE). It comes with no warranty. The licence covers the app’s code, not Google’s services. KomaGen is not affiliated with or endorsed by Google.
