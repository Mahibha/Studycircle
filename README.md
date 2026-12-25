# StudyCircle Login Starter

Responsive React + Vite + Firebase Email/Password authentication starter.

## Firebase project
This project is already configured with the StudyCircle Firebase Web App configuration supplied by the owner.

Before testing:
1. Open https://console.firebase.google.com/
2. Select project `studycircle-14b94`.
3. Open **Authentication** > **Sign-in method**.
4. Enable **Email/Password** and save.
5. In Authentication > Settings > Authorized domains, ensure your hosting domain is listed.

## Run locally
```bash
npm install
npm run dev
```

## Build check
```bash
npm run build
```

## Included
- Email/password signup and login
- Logout
- Password reset email
- Persistent login
- Basic form validation and friendly Firebase error messages
- Responsive light theme for mobile, tablet and laptop

## Important
- The Firebase Web App config is client-side project identification, not an admin credential.
- Never add Firebase Admin SDK private keys or service-account JSON to this frontend.
- Before adding Firestore/Realtime Database, configure restrictive Firebase Security Rules.
- Google sign-in, email verification, profile editing and the study dashboard are not included yet.
- Test signup, login, logout and password reset before publishing; no one can guarantee zero bugs on every device.
