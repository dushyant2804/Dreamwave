# After Hours — Milestone 4 Feature Update

This update builds on the Milestone 3 project and adds a richer character studio and conversational controls.

## Included
- Open-ended AI chat remains available per character, with separate local chat histories.
- Per-character long-term memory endpoints and memory management from Milestone 3 are retained.
- Global conversation language setting: English, Hinglish (Roman script), Dehati Hinglish, or adaptive.
- Profanity intensity setting: mild, occasional/natural, or stronger adult slang.
- Character-specific language, dialect intensity, and swearing style.
- Character Studio fields for adult age, gender, face shape, skin tone, eye colour, hairstyle, hair colour, body build, clothing style, personality, background, and romance boundaries.
- Character appearance specification is saved with the character and passed to the AI for continuity.
- AI prompt supports gradual romance, consensual non-graphic adult intimacy, fade-to-black scenes, and a no-nudity/no-explicit-description boundary.
- Relationship and chat data continue to be stored locally in the browser.

## Important visual-preview limitation
The creator currently shows a realistic starter portrait preview selected by character gender and saves every appearance choice as a detailed visual specification. It does **not** yet render a newly generated photorealistic face from each individual slider/selection. That requires connecting a dedicated image-generation provider and handling its API key securely on the backend. No image-generation API key is included in this package.

## Active character limitation
Characters are instructed to have their own plausible daily lives and routines in conversation. True scheduled first messages while the app is closed are not included in this update; that needs a reliable background scheduling/notification layer on Android and a separate activity-generation endpoint. The app does not pretend that characters think continuously while offline.

## Install this update over Milestone 3
1. Back up the current project folder before replacing anything.
2. Extract this package.
3. Copy the contents of `frontend/` over the existing `frontend/` folder and `backend/` over the existing `backend/` folder.
4. **Do not replace or delete your existing `backend/.env`, SQLite database, or local chat data.** This package intentionally does not include secrets or the database.
5. Keep your existing working Groq key in `backend/.env`. The default model remains whatever is set in your existing `.env`.
6. In Termux, install/update backend requirements if needed, then start the backend:

   ```bash
   cd ~/after-hours/backend
   pip install -r requirements.txt
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

7. In another Termux session, build/run the frontend:

   ```bash
   cd ~/after-hours/frontend
   npm install
   npm run dev -- --host 127.0.0.1
   ```

8. Open `http://127.0.0.1:5173` and test creating a character and chatting in each language mode.

## Android APK
The project is still a Vite + Capacitor app. APK creation is a separate build step and requires Android SDK/Gradle tooling. First verify the updated app in the browser and on-device; then run Capacitor Android sync and build the APK in an Android-capable environment.

## Adult-content boundaries
All characters are fictional adults aged 18+. The AI may support flirtation, kissing, cuddling, passionate embraces, sensual tension, and consensual intimacy described non-graphically or with fade-to-black. It must not generate nude imagery or explicit sexual descriptions. Consent and character boundaries must be respected.
