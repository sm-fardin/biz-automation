# Putting Shop Automation on the Google Play Store — the real steps

This app is a **web app** (HTML, CSS, JavaScript). It is **not** on the Play Store yet, and nobody can put it there without the steps below. This file explains exactly what is needed, what is already done, and what only the account owner (SM Fardin) can do.

## What is already prepared in this repo

- `manifest.json` — app name, icons, colours, start page. This is what makes the app installable.
- `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-512-maskable.png` — the icons the Play Store and Android need.
- `sw.js` — a service worker, so the app loads offline after the first visit and passes the installability checks.
- The app runs over HTTPS on GitHub Pages (required for installable web apps).

## What you (the owner) need to do

### 1. Get a Google Play developer account — $25, one-time, paid by you
- Go to https://play.google.com/console and sign up with your own Google account.
- Google charges a **$25 one-time registration fee**, paid with your own card. Muse cannot create this account or pay for it, and will not ask for your card.
- You will need to verify your identity as Google asks (this can take a few days).

### 2. Wrap the web app into an Android app — two honest options

**Option A (recommended for this app): Capacitor**
- Capacitor wraps the same web files into a real native Android app. No domain or extra website is needed.
- Roughly: install Node.js, `npm install @capacitor/core @capacitor/cli`, `npx cap init`, copy the web files in, `npx cap add android`, open the project in Android Studio, and build the signed **.aab** (Android App Bundle).
- This is the simpler route for a GitHub Pages app, because it does not need any extra file on the website.

**Option B: Trusted Web Activity (TWA) with Bubblewrap**
- Bubblewrap (a free Google tool) wraps the live PWA into an Android app.
- Roughly: `npm install -g @bubblewrap/cli`, `bubblewrap init --manifest=https://fardin6490.github.io/biz-automation/manifest.json`, `bubblewrap build`.
- **Catch:** a TWA needs a Digital Asset Links file proving you own the website, served at the domain root: `https://fardin6490.github.io/.well-known/assetlinks.json`. A project GitHub Pages site does **not** control the domain root — that file can only be served from a user site repo (`Fardin6490.github.io`) or a custom domain. A template for that file is in this repo at `assetlinks.json.template` — fill in your own signing key fingerprint when you have it; do not publish it with a fingerprint you do not own.

### 3. App signing key — do not lose it
- When you build the .aab, Android Studio / Play App Signing creates a signing key. Google Play can manage it for you (Play App Signing, recommended). Keep the keystore and its passwords safe — if you lose them, you cannot update the app later.

### 4. Create the store listing and upload
- In Play Console: create an app, fill in the store listing (name, description, screenshots — take them from the live site), answer the content-rating questionnaire and the data-safety form (this app stores data only in the browser, on the device — say so honestly), upload the signed .aab, and submit for review.
- Review usually takes a few days. Google can reject an app that looks unfinished or misleading, so only submit the real, working app.

## What Muse cannot do for you

- Create or pay for your Google Play developer account.
- Sign the app with your key, or submit it to your account.
- Guarantee the app will be accepted, or that it will earn money.

## Costs, honestly

- Play developer account: $25 one-time.
- Everything else here (GitHub Pages, the app itself, Capacitor/Bubblewrap): free.
- No income is guaranteed. The app is a demo shop with sample products — a real shop would set its own products, prices and WhatsApp number first (see `logic.js`).
