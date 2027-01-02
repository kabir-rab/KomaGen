<p align="center"><img src="public/icons/icon-192x192.png" alt="KomaGen" width="128"></p>

<p align="center">
  <a href="https://github.com/kabir-rab/KomaGen/actions/workflows/deploy.yml"><img alt="Tests and deploy" src="https://img.shields.io/github/actions/workflow/status/kabir-rab/KomaGen/deploy.yml?branch=main&label=tests%20and%20deploy"></a>
  <a href="https://kabir-rab.github.io/KomaGen/"><img alt="Version" src="https://img.shields.io/github/package-json/v/kabir-rab/KomaGen?label=version"></a>
</p>

# KomaGen

KomaGen is a free, open-source manga studio that runs in your browser. Create a hero, write a story and turn it into illustrated manga pages with Google’s Gemini AI.

**Version 1.0.0-beta.52.** Beta: expect some rough edges.

**[Open KomaGen](https://kabir-rab.github.io/KomaGen/)**

## What it’s for
Making short personal comics without needing to draw: for fun, storyboarding ideas or trying out characters.

## Features
- Keep each comic's hero, cast, story and versions together in a project
- Make a hero, and villains, friends or pets, from a description or a picture
- Plan a story, edit each page's scenes, and choose genre, art style, page count and reading direction
- Change a comic later and redraw only what changed
- Read in the app, export to PDF or PNG, and import PDF comics others send you
- Install it like an app on Android, iPhone, iPad and desktop, and read saved comics offline (creating needs the internet)

## Install it
- **Android, Chrome or Edge:** tap **Get app** (the download button on small screens) at the top.
- **iPhone and iPad:** open the site in Safari, tap **Share**, then **Add to Home Screen**.

## Updates
KomaGen checks for a new version when it opens. If there is one, the start screen shows it downloading and then restarts. On a slow connection, tap **Continue without waiting**. If an update arrives while you are using the app, a small banner shows it downloading, then **Update ready**. It never reloads over work in progress. You can also check from the settings cog, under **About**.

If you used a version before beta.28, close every KomaGen tab or the installed app once, then open it again.

## How to use it

The screenshots use made-up, drawn sample characters.

### 1. Add your key
<img src="public/guide/1-key.jpg" alt="The screen for adding your Gemini API key" width="260">

Paste your Gemini API key and tap **Save and continue**. See [Getting your own API key](#getting-your-own-api-key). You can change it later from the settings cog, under **API key and models**. A new key is checked with Google before it is saved; if it doesn’t work, your old key is kept.

### 2. Start a project
<img src="public/guide/2-project.jpg" alt="The list of projects" width="260">

Tap **+ New project**. A project keeps its hero, supporting cast, story and comics, and saves as you go. Tap a project’s name, or the pencil beside it, to rename it. Use **⋯** in the list to rename, duplicate or delete it. Deleting a project leaves its comics in the Library. A hero saved in an early version of KomaGen is copied into your first project.

Inside a project, move between **Hero**, **Cast** and **Story** at the top.

### 3. Make your hero
<img src="public/guide/3-hero.jpg" alt="A finished hero on the Customise step" width="260">

1. Type a name and tap **Next**.
2. Choose **Text to Character** or **Upload Image**.
3. Describe your hero, or add a picture, then tap **Generate**. **Keep realistic features** (on to start with) keeps your face, body shape, beard and hairstyle from a photo.
4. Pick a hairstyle, outfit or colour, or type a change, then tap **Apply Changes / Regenerate**. Only what you ask for is changed, and **Undo last change** takes you back. Some hairstyles add hair.

Opening a character takes you to **Mode**, or **Name** if they don’t have one yet. Your picture and drawing are kept. Tap a step in the bar at the top, such as **Customise**, or **Back**, to move between steps. Nothing changes until you generate or apply a change.

### 4. Add a supporting cast (optional)
<img src="public/guide/4-cast.jpg" alt="The supporting cast, with a cat and a villain" width="260">

On **Cast**, tap **+ Add character** to add a villain, friend or pet. Give them a name and role, choose **Person** or **Pet**, then carry on as you did for your hero. Pets get fur colour and accessories.

With a picture there is no description box, because the picture decides how they look. **Keep realistic features** keeps their face, body shape and hair, or a pet's coat and markings. Only upload pictures of people who have agreed, and never of children.

### 5. Write your story
<img src="public/guide/5-story.jpg" alt="The storyline's characters shown as cards" width="260">

1. **Plot:** type your idea, pick a genre, art style and 1 to 4 pages, turn on right-to-left reading if you like, then tap **Draft Storyline**.
2. **Storyline:** check the title and summary, and the cards for your characters. Characters from your Cast keep their own looks. Anyone the story invents is added to your Cast and tagged **New**.
3. Tap **Confirm & create scenes**.

Tap a card to edit that character, then **Back to story**. Use **+ Add from Cast** or **+ New character** to add someone. **Remove from story** keeps them in your Cast.

### 6. Check the pages and make your comic
<img src="public/guide/6-pages.jpg" alt="The title page card and the first page's scene" width="260">

- **Edit** on a page changes its panels. Tap **Save** when done.
- **Who's in this page:** tick anyone in your Cast, even if the scene does not mention them. Their pictures are sent with that page. Your hero is always included.
- **Title page:** tick **Who's on the cover** (your first villain to start with).

Draw your hero first, then tap **Confirm & Generate Comic Pages**. Afterwards, **What was sent** on each card lists the pictures that went with it.

### 7. Find it in the Library
<img src="public/guide/7-library.jpg" alt="The Library of saved stories" width="260">

Tap a comic to read it, **PDF** to export it, or the bin to delete it. **Import a PDF comic** adds one someone sent you (up to 40 pages and 50 MB).

### 8. Read and share
<img src="public/guide/8-reader.jpg" alt="A title page open in the Reader" width="260">

Swipe or use the arrows to turn pages, pinch to zoom, and use the button at the top for full screen. Tap the middle of the page to hide the controls. The download button saves the whole comic as a PDF, or pages as PNG pictures.

## Title pages
Each comic you make gets its own cover art and title lettering to suit the art style. It stays the same every time you open it, and is included in your PDF and image downloads. The art is drawn to match your first page. If it can't be made, the first page is used instead. Comics made before title pages get a title over their first page at no cost.

## Printing as a book
Every page is portrait, and PDFs have 6 × 9 inch pages with a white margin. For sharper pages, turn on **Print quality** before you make the comic. It uses more storage, may cost more with Google, and some image models can't do it. Comics made earlier keep their old shape and sharpness. Printers usually need more pages than one comic has.

## Changing a comic
Open **Story**, go to **3. Scenes**, make your changes, then tap the **Redraw … changed pages** button. This makes a new version and reuses the unchanged pages and the title page. Earlier versions stay in your Library.

- A new title costs nothing.
- Changing the hero's drawing, art style, genre, reading direction or print quality means drawing every page again.
- If you change the summary, who is in the story, a character's role, your hero's name, the page count or genre, create the scenes again first. KomaGen asks before replacing them, because your page edits would be lost. Changing the art style or reading direction keeps your scenes.
- **Redraw title page** redraws only the cover.
- Comics made before projects can't be partly redrawn.

## What uses image requests
Your Gemini key pays for each picture:

- Each time you generate or change a hero or character: one image.
- A new comic: one for each page, one for the title page, and one for each character portrait it still needs (up to three of the characters in your scenes, villains first). A saved portrait is reused.
- Redrawing changed pages: one for each of those pages, plus any missing portraits. The button shows the number.
- **Redraw title page:** one image.

**Undo** is free. Drafting the storyline and scenes also sends requests to Google, using the text model.

## Privacy
**Projects and pictures are saved on this device only and are not encrypted.** When you generate, what is needed is sent to Google. Tap your photo on the project page to view, replace, download or delete it. Clearing your browser's data removes your projects and comics, so export the ones you want to keep.

## Getting your own API key
1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in with a Google account.
2. Choose **Create API key** and select or create a project.
3. Set up billing for that project (see the note below), and add a budget alert.
4. Copy the key and paste it into KomaGen.

**Cost and terms:** image generation may not be available on the free tier. Google’s [Gemini API terms](https://ai.google.dev/gemini-api/terms) also say that apps offered to people in the UK, EEA or Switzerland may use only paid services. Check the current terms and [pricing](https://ai.google.dev/gemini-api/docs/pricing). You are responsible for any charges on your key.

## Security
- Your key is stored encrypted on your device and sent only to Google. Your hero and stories are stored on your device **without encryption**.
- Treat your key like a password. Never share it, post it or commit it to GitHub.
- If you think it has leaked, delete it in AI Studio and create a new one.
- Don’t save your key on a shared or public computer, and be careful with browser extensions.
- Encryption can’t protect a key from malicious code running while the app is open.

## Safety when using online AI services
- What you type and upload is sent to Google and handled under Google’s terms. On free services outside the UK, EEA and Switzerland, it may be used to improve Google’s products and read by human reviewers.
- Don’t enter personal, confidential or sensitive information.
- Only use a person’s picture with their consent. **Never upload images of children.**
- Don’t create content that impersonates, harasses or harms anyone, or that is explicit, violent or hateful.
- AI output can be wrong, biased or unexpected. Check it before sharing, and say it was AI-made.
- Don’t copy other people’s characters or artwork. Check that you have the right to use what you upload and publish.
- The safety filters in this app and Google’s are not perfect.

## More
- [Developer guide](README_DEVELOPER.md): run, test and publish
- [Specification](SPEC.md): everything the app does
- [Road map](ROADMAP.md): ideas for later

## Licence
KomaGen is released under the [MIT Licence](LICENSE). It comes with no warranty. The licence covers the app’s code, not Google’s services. KomaGen is not affiliated with or endorsed by Google.
