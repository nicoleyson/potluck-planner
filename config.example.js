// Firebase settings: a free shared database plus Google sign-in.
//
// None of these values are passwords. A website has to send them to every
// visitor's browser so it can talk to Firebase. What protects the data is
// database.rules.json plus the secret code in each invite link.
//
// To run the site on your own computer, copy this file to config.js and fill in
// your project's values. config.js is gitignored, so it never reaches GitHub.
// On GitHub, the deploy builds config.js from repo secrets instead (see README).
// Without a config.js the site runs in demo mode, saved only in your browser.
export const firebaseConfig = {
  apiKey: "",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "",
};
