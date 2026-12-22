# BM Translator - Bahasa Brunei (offline)

Powered by [DarkwizLab.com](https://darkwizlab.com) · live at **https://gemzscreen.github.io/bm-translator/** · current version in `VERSION` (tap the version in the app header for *What's new*).

An app for your phone that translates Malay / Brunei Malay to and from English. It works offline.

| Feature | Offline? |
|---|---|
| Type text and see the meaning (phrase match + word-by-word guide, about 3,500 Brunei entries plus a general dictionary; Malay or English is recognised automatically) | Yes |
| Scan a photo (signs, letters, DOs, labels) | Yes, after a one-time 8 MB download |
| Sign gallery: 92 road, site and building signs as simplified drawings, with meaning, what to do and where you see them | Yes |
| Practice: five words a day, asked again until you remember them | Yes |
| Show to someone: Malay text full screen in large letters, with read-aloud | Yes |
| Jawi reading help: the 37 letters and common signboard words | Yes |
| Phrasebook: site, suppliers, safety, office, daily life, with read-aloud and saved favourites | Yes |
| My words: add your own terms, which the translator uses right away. Back them up or import them as JSON or CSV | Yes |
| Team words: one shared list for everyone who signs in (QS CRM account). The saved copy works without data | Yes, after signing in once |
| AI translation of whole letters: full translation, what it is about, what to do, formal words explained (QS CRM account, daily limit) | No, needs data |
| Speak instead of typing (voice input) | No, needs data. Offline, use the microphone on your keyboard. |
| Full-sentence machine translation (MyMemory, or open in Google Translate) | No, needs data |

---

## 1. Put it online (free, one time, about 10 minutes)

The app needs a secure (https) web address before your phone can install it and keep it for offline use. GitHub Pages hosts it for free.

1. Go to **github.com** and create a free account (skip this if you already have one).
2. Click **+** at the top right, then **New repository**. Name: `bm-translator`. Set it to **Public**. Click **Create repository**.
3. On the new page, click **uploading an existing file**.
4. Unzip `bm-translator.zip` on your computer. Open the `bm-translator` folder, select **everything inside it** (the `ocr` and `icons` folders and all the files), and drag it all into the GitHub upload area. Wait until every file is listed, then click **Commit changes**.
5. Go to the repository's **Settings**, then **Pages**. Under *Source* choose **Deploy from a branch**. Set the branch to **main** and the folder to **/ (root)**, then click **Save**.
6. Wait 1-2 minutes. Your app's address is:
   **`https://YOUR-GITHUB-USERNAME.github.io/bm-translator/`**

> The repository is public, but it only holds the app and the built-in glossary. **Your own words and history never leave your phone.**

## 2. Install it on your phone

1. Connect to Wi-Fi and open the address above.
   - **Android:** use **Chrome**. Tap **Install**, or menu ⋮ then **Add to Home screen**.
   - **iPhone:** use **Safari**. Tap **Share**, then **Add to Home Screen**.
2. Open the app from your home screen. Tap the gear (**Settings**) and tap **Download scanner for offline use**.
3. Done. Turn on airplane mode and test it: translating, the phrasebook, My words and scanning all keep working.

**For better read-aloud:** if Settings shows no Malay voice, install one in your phone's text-to-speech settings. Indonesian is a close fallback.

## 3. Daily use tips

- **Red words** are not in the glossary yet. Tap one, then **Add to My words**. The next time, it translates offline.
- The offline result is a **word-by-word guide**. Malay grammar is simple, so this is usually enough to understand a message. For contracts or letters, tap **Translate online** and have a Bruneian colleague confirm the wording.
- In **Phrases**, **My words**, use **Download backup** now and then. You can share the backup file with colleagues, and they can import it.
- **Scanning tip:** get close, keep the text flat, use good light, and choose **Malay only** or **English only** when you know the language. You can correct the text found before translating.

## 4. Versions and updates (same system as QS CRM)

- `VERSION` is the single source of truth. `version.js` holds `APP.version` and the in-app **CHANGELOG** (shown under *What's new*). `CHANGELOG.md` is generated from it.
- **To make a change:**
  1. Run `node scripts/version.mjs bump x.y.z`. This updates `VERSION`, `version.js`, the version buttons and the cache version in `sw.js`.
  2. Add `{ v:'x.y.z', date:'…', items:[…] }` at the top of `CHANGELOG` in `version.js`.
  3. Run `node scripts/version.mjs changelog`, then `node scripts/version.mjs check`, then `node test/t_engine.js`, `node test/t_practice.js` and `node test/t_cloud.js`.
- **Update flow:** Claude opens a pull request, the **Check** workflow runs (versions, syntax, security policy, engine and scanner tests), Gemz merges, then GitHub Pages republishes and the **Release** workflow tags `vX.Y.Z` with the changelog notes.
- Phones pick up the new version the next time the app is opened with data, and *What's new* opens once after the update.
- **To add built-in words for everyone:** edit `data.js` (one entry per line: `malay|english|note|example`, under a `#category` heading; note and example are optional, and an example is written `Malay = English`), then follow the steps above.

## 5. Security

- **Works without an account.** The app is static files. My words, history, favourites, practice results and the optional MyMemory email stay in the phone's own storage and are not uploaded, unless you tap **Add** to share one of your words with the team.
- **Optional sign-in (QS CRM account, Supabase).** The password is sent only to the sign-in service and never saved. The sign-in stays on the phone until you tap **Sign out**, which also removes the team words from it. The key in `cloud.js` is the public one: the database decides what each person may do.
- **AI translation** runs only when you tap the button. The text goes through the `bm-translate` function (in the `qs-crm` repository) to Anthropic's Claude. The database stores only how many times and how many characters, not the text. The AI key is a server secret and is never in this app.
- **Content Security Policy:** the page may only run its own scripts and only connect to itself, `api.mymemory.translated.net` and the project's Supabase address. No third-party scripts, CDNs, trackers or ads. The scanner engine (Tesseract.js 5.1.1) is a pinned copy in `ocr/`.
- **The app won't run inside another website (frame guard),** and it sends no referrer when opening links.
- **Imported files are checked:** maximum 2 MB, 5,000 entries and 300 characters per field. Everything shown on screen is escaped.
- **Protect the GitHub account**, because whoever controls the repository controls the app. Turn on two-factor authentication. Optionally, protect `main` so that changes only arrive through pull requests that pass Check.
- **Lock your phone.** Anyone holding the unlocked phone can see the saved words.

## Files

```
index.html            app screens and styles
app.js                app logic (screens, translate, voice, scan, phrasebook, my words, settings)
screens.js            sign gallery, practice, show to someone and Jawi screens
cloud.js              optional account: sign-in, team words and AI requests (no screen code)
team.js               team words page and the AI translation card
signs.js              the signs: drawing, Malay, English, place and what to do - edit to add signs
jawi.js               Jawi letters and signboard words
practice.js           which words to practise and when (no screen code)
engine.js             offline translation engine (phrase match, glossary, Malay root-word analysis)
data.js               built-in glossary and phrasebook - edit to add words
dict.js               general dictionary, second layer (generated from Wordnet Bahasa + Princeton WordNet; see LICENSES-dictionary.txt)
version.js            APP.version + in-app CHANGELOG (What's new)
VERSION, CHANGELOG.md version source of truth + generated changelog
scripts/version.mjs   version tool: check | bump | changelog | notes
test/t_engine.js      engine + scanner clean-up tests
test/t_practice.js    sign, Jawi and practice tests
test/t_cloud.js       sign-in, team words and AI request tests (no network)
.github/workflows/    Check (every PR) and Release (tags vX.Y.Z on main)
sw.js                 offline caching (service worker)
manifest.webmanifest  install settings (name, icon, colours)
icons/                app icons
ocr/                  offline text scanner (Tesseract.js 5.1.1, Apache-2.0), Malay + English language data
```
