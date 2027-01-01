# KomaGen: ideas and plan

Nothing here is built or promised yet. It records ideas discussed, so they are not lost.
What the app does today is in [SPEC.md](SPEC.md).

## Privacy and security
- **Unlock the key with Face ID, fingerprint or Windows Hello** using passkeys (WebAuthn PRF). Keep today's method where a device does not support it. A passkey is tied to the web address, so settle on any custom domain first.
- **Encrypt the saved hero and stories**, converting existing saves carefully.
- **A custom domain**, so other sites on the same `github.io` address cannot share browser storage.

## App
- **See the character portraits before the pages are drawn**, and redraw any you do not like. Today they are made automatically while the comic is generated.
- **Move screens to React state**, one at a time, starting with the hero steps.
- **Combine several comics into one book**, to meet printers' minimum page counts.
- **A smaller first download**, by splitting the main script.
- **Bundle the fonts**, so the app looks the same offline.

## To check on real devices
- That Google accepts the page shape and size settings (the console warns if not), and that a printed 6 × 9 book looks right.
- Install, update and offline use on iPhone, iPad and Android.
- Likeness with **Keep realistic features** on and off, using real Gemini output.
- The install arrow on a phone held sideways.

## 1.0.0
Drop the beta label once the checks above pass.
