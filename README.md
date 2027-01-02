<p align="center"><img src="public/icons/icon-192x192.png" alt="KomaGen" width="128"></p>

<p align="center">
  <a href="https://github.com/kabir-rab/KomaGen/actions/workflows/deploy.yml"><img alt="Tests and deploy" src="https://img.shields.io/github/actions/workflow/status/kabir-rab/KomaGen/deploy.yml?branch=main&label=tests%20and%20deploy"></a>
  <a href="https://kabir-rab.github.io/KomaGen/"><img alt="Version" src="https://img.shields.io/github/package-json/v/kabir-rab/KomaGen?label=version"></a>
</p>

# KomaGen

KomaGen is a free, open-source manga studio that runs in your browser. Create a hero, write a story and turn it into illustrated manga pages with Google’s Gemini AI.

**Version 1.0.0-beta.50.** Beta: expect some rough edges.

**[Open KomaGen](https://kabir-rab.github.io/KomaGen/)**

## What it’s for
Making short personal comics without needing to draw: for fun, storyboarding ideas or trying out characters.

## Features
- **Projects:** keep each comic's hero, cast, story and versions together, and come back to them
- Create a hero from a description or a picture, in five guided steps
- An optional supporting cast, described or drawn from your own pictures
- Edit a page's scenes and redraw only what changed
- Plan a story, edit its storyline and panels, then render the pages
- Choose genre, art style, page count and right-to-left reading
- Keep realistic features (on by default): keep your face, build, beard and hair from a photo
- Villains and supporting characters that look the same from page to page
- Keep stories in a library and read them with zoom and full screen
- Share comics as PDF files, and import ones others send you
- Page numbers, the story title and a small KomaGen logo along the bottom of pages and exports
- A title page for every comic, lettered to match your art style
- Book-shaped pages: every page is portrait, and PDFs are 6 × 9 inches
- Export to PDF or PNG
- Install it like an app on Android, iPhone, iPad and desktop
- Read saved stories offline (creating needs the internet)

## Install it
- **Android, Chrome or Edge:** tap **Get app** at the top.
- **iPhone and iPad:** open the site in Safari, tap **Share**, then **Add to Home Screen**.

## Updates
KomaGen checks for a new version when it opens. If there is one, the start screen shows it downloading and then restarts. On a slow connection, tap **Continue without waiting**. If an update arrives while you are using the app, a small banner shows it downloading, then **Update ready**. It never reloads over work in progress. You can also check from the settings cog, under **About**.

If you used a version before beta.28, close every KomaGen tab or the installed app once, then open it again.

## How to use it

KomaGen opens on **Projects**. Tap **+ New project**. A project keeps its hero, supporting cast, story and comics, and saves as you go. Open it again at any time. Use **⋯** to rename, duplicate or delete it; deleting a project leaves its comics in the Library. A hero you saved in an earlier version is copied into your first project.

### 1. Add your key
<img src="public/guide/1-key.jpg" alt="Add your key" width="260">

### 2. Name your hero
<img src="public/guide/2-name.jpg" alt="Name your hero" width="260">

### 3. Create your hero
<img src="public/guide/3-mode.jpg" alt="Create your hero" width="260">

When you customise your hero, only what you pick is changed. **Undo last change** takes you back. Some hairstyles add hair.

### Supporting cast (optional)
While making or editing a character, tap any step in the bar at the top, or **Back**, to redo it. Nothing changes until you tap **Generate**, and **Undo** brings the previous drawing back.

On the **Cast** screen, add villains, friends or pets. It works like making your hero:

1. Give a name and role, and choose **Person** or **Pet**.
2. Choose **Text to Character** or **Upload Image**.
3. Describe them, or add a picture, then tap **Generate**. With a picture there is no description box: the picture decides how they look. **Keep realistic features** keeps their face, body, hair and markings.
4. Pick a hairstyle, outfit or colour, or type a change such as “make the cat a bit chubbier”, then tap **Apply Changes**. Only that is changed, and **Undo** takes it back. Pets get fur colour and accessories.

Each drawing or change is one image request. A character’s picture is also sent with each comic page they appear on. Only upload pictures of people who have agreed, and never of children.

### 4. Write a story

The storyline lists your characters as cards. Characters already in your Cast come in with their own looks; anyone the story invents is added to your Cast and tagged **New**. Tap a card to edit that character, then **Back to story**. **Remove from story** keeps them in your Cast.

Once the scenes are written, each page has **Who’s in this page**. Everyone in your Cast is listed, so you can tick someone the scene never mentions; ticked characters have their pictures sent with that page. **+ New character** adds one. After a page is drawn, **What was sent** lists the pictures that went with it.

The first card is the **Title page**, with its own **Who’s on the cover** ticks (your villain to start with). The cover is drawn in the style of your first page, and **Redraw title page** redraws just that, for one image.


First check the title, plot and characters. Each character has a role (villain, ally or other) and a description of how they look, which you can edit. To keep them looking the same on every page, KomaGen draws a reference picture of up to three of the characters named in your scenes, villains first. Each one is an extra image request on your Gemini key. Then tap **Confirm & create scenes**. If you later change the plot or who is in it, create the scenes again.

To change part of your comic, open step 3, tap **Edit** on a page, change its panels and tap **Save**. **Redraw changed pages** makes a new version and only draws, and charges for, what changed. A new title costs nothing. Changing the hero, art style, genre, reading direction or print quality means drawing every page again. Earlier versions stay in your Library. Comics made before Projects can't be partly redrawn.
<img src="public/guide/4-story.jpg" alt="Write a story" width="260">

### 5. Open your library
<img src="public/guide/5-library.jpg" alt="Open your library" width="260">

### Title pages
Each new comic gets its own cover art and random title lettering in the style you picked. It stays the same every time you open it, and it is included in your PDF and image downloads. The cover art is one extra image from Google for each comic. Comics made earlier get a title over their first page at no cost.

### Printing as a book
The PDF has 6 × 9 inch pages with a white margin. Before you make a comic, turn on **Print quality** for sharper pages. It uses more storage, may cost more with Google, and some image models can't do it. Comics made earlier keep their old shape and sharpness. Printers usually need more pages than one comic has.

### 6. Read and export
<img src="public/guide/6-reader.jpg" alt="Read and export" width="260">

**Projects and pictures are saved on this device only and are not encrypted.** Tap your photo on the project page to view, replace, download or delete it. Clearing your browser's data removes your projects, so export comics you want to keep.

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
