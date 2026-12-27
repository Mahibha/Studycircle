# StudyCircle

React + Vite + Firebase Email/Password login starter.

## Firebase setup
The Firebase Web App config supplied for project `studycircle-14b94` is already in `src/firebase.js`.

In Firebase Console:
1. Open Authentication > Sign-in method.
2. Enable Email/Password.
3. In Authentication > Settings > Authorized domains, add your Vercel domain if it is not listed.

## Deploy
Vercel settings:
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

## Included
- Signup with name, email and password
- Login and logout
- Password reset email
- Persistent authentication
- Responsive light theme
- Error screen instead of a silent blank page when an app-level error occurs

No frontend can promise zero bugs. Test signup, login, logout and password reset after deployment.


## Install StudyCircle as an Android app (PWA)
This project includes a web app manifest, Android icons, and a service worker.
After deploying the updated project to an HTTPS host (the existing Vercel setup is suitable):
1. Open the deployed StudyCircle website in Chrome on Android.
2. Open Chrome's three-dot menu.
3. Tap **Install app** (or **Add to Home screen**, depending on Chrome version).
4. Confirm. StudyCircle will open in its own app-style window.

The service worker caches the app shell and same-origin static build assets for basic offline loading. Firebase/Auth/Firestore and other cross-origin traffic are deliberately not cached; live study and sign-in still require an internet connection.
