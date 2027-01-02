# KomaGen: ideas and plan

Nothing here is built or promised yet. It records ideas discussed, so they are not lost.
What the app does today is in [SPEC.md](SPEC.md).

## Privacy and security
- **Unlock the key with Face ID, fingerprint or Windows Hello** using passkeys (WebAuthn PRF). Keep today's method where a device does not support it. A passkey is tied to the web address, so settle on any custom domain first.
- **Encrypt the saved hero and stories**, converting existing saves carefully.
- **A custom domain**, so other sites on the same `github.io` address cannot share browser storage.

## App
- **An optional fingerprint or Face ID lock** for saved projects and photos.
- **Redraw out-of-date portraits automatically.**
- **Back up and restore a project** as a file, to move it between devices.
- **Move the remaining screens to React state** (Projects and Cast already use it), one at a time, starting with the hero steps.
- **Combine several comics into one book**, to meet printers' minimum page counts.
- **A smaller first download**, by splitting the main script.
- **Bundle the interface fonts** (the title page fonts already are), so the app looks the same offline.

## To check on real devices
- That real Google accepts the page shape setting (fixed in beta.41, not yet confirmed there) and the **Print quality** size (the console warns if either is refused), and that a printed 6 × 9 book looks right.
- Install, update and offline use on iPhone, iPad and Android.
- Likeness with **Keep realistic features** on and off, for the hero, other people and pets, using real Gemini output.
- The install arrow on a phone held sideways.

## 1.0.0
Drop the beta label once the checks above pass.
