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
