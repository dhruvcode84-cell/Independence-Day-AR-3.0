# UPICON Independence Day WebAR

A GitHub Pages-ready, mobile-first WebAR experience built with MindAR and Three.js.

## Included

- UPICON-branded enterprise landing page
- QR entry flow
- Camera permission screen
- Image-target tracking
- Animated tricolour flag using a custom shader
- Procedural 3D India Gate and Ashoka Chakra
- Confetti particles and cinematic entrance animation
- Leadership video displayed inside the AR scene
- Demo video and QR code
- Responsive mobile and desktop UI

## Required before production

### 1. Add the MindAR target file

1. Open `assets/card.png`.
2. Compile that exact image using the MindAR Image Target Compiler.
3. Download the generated `.mind` file.
4. Rename it to `card.mind`.
5. Put it in `assets/card.mind`.

The app intentionally checks for this file before starting the camera.

### 2. Replace the demo leadership video

Replace:

```text
assets/md-demo.mp4
```

Keep the same filename, or change `videoFile` in `config.js`.

Recommended format:

- MP4
- H.264 video
- AAC audio
- 16:9 landscape
- 1280×720 or 1920×1080
- Under 20 MB for reliable mobile loading

## Run locally

From the project folder:

```bash
npx serve .
```

Open the localhost URL shown in the terminal. The preview works without `card.mind`; actual camera tracking requires it.

## Deploy to GitHub Pages

1. Create a public GitHub repository named `upicon-independence-webar`.
2. Upload the contents of this folder so `index.html` is in the repository root.
3. Go to **Settings → Pages**.
4. Select **Deploy from a branch**.
5. Choose `main` and `/(root)`.
6. Save and wait for deployment.

Expected URL:

```text
https://dhruvcode84-cell.github.io/upicon-independence-webar/
```

The included QR code points to:

```text
https://dhruvcode84-cell.github.io/upicon-independence-webar/?source=qr
```

If the repository name or account changes, update `qrUrl` in `config.js` and regenerate `assets/qr-code.png`.

## Project structure

```text
upicon-enterprise-webar/
├── index.html
├── style.css
├── main.js
├── config.js
├── README.md
└── assets/
    ├── upicon-logo.png
    ├── card.png
    ├── card.mind        ← add after compiling
    ├── md-demo.mp4
    ├── qr-code.png
    ├── design-preview.png
    └── ADD_CARD_MIND_HERE.txt
```

## Customize text

Edit `config.js`:

```js
companyName: "UPICON",
greetingTitle: "Happy Independence Day",
greetingMessage: "..."
```

## Important mobile notes

- Use the HTTPS GitHub Pages URL for camera access.
- The user must tap the launch button before camera permission can be requested.
- Print or display the exact `assets/card.png` used to compile `card.mind`.
- Avoid glossy printing and strong reflections on the target card.
