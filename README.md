# Raz Lucky Corporation - Daily Sales

## Test

Open `index.html` in a browser with internet access. If Firebase is not configured, the app runs in demo mode and stores data in browser local storage.

## Firebase setup

1. Create a project in the Firebase Console and add a Web app.
2. Add the Web app configuration to `js/config.js`:
   `const firebaseConfig = { ... };`
3. Enable **Email/Password** authentication and add an approved user.
4. Create a Firestore database in production mode.
5. Paste `firestore.rules` into the Firestore Rules tab and publish it.
6. Add an entry to the `users` collection when needed. The document ID should be the user's UID.

## GitHub Pages

1. Commit and push all project files to the `main` branch.
2. In repository settings, open **Pages** and deploy from `main` / root.
3. Add `USERNAME.github.io` to Firebase Authentication's authorized domains.
