"use strict";

var fs = require("fs");
var path = require("path");

var required = [
  "FIREBASE_API_KEY",
  "FIREBASE_AUTH_DOMAIN",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_STORAGE_BUCKET",
  "FIREBASE_MESSAGING_SENDER_ID",
  "FIREBASE_APP_ID",
  "FIREBASE_OWNER_EMAIL"
];

var missing = required.filter(function (key) {
  return !process.env[key];
});

if (missing.length > 0) {
  console.error("Missing Firebase env vars: " + missing.join(", "));
  console.error("Add them in Vercel, Settings, Environment Variables, then deploy again. See SETUP.md.");
  process.exit(1);
}

var config = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

var allowedGoogleEmails = (process.env.FIREBASE_ALLOWED_GOOGLE_EMAILS || "").split(",").map(function (s) {
  return s.trim().toLowerCase();
}).filter(function (s) {
  return s.length > 0;
});

var staffEmail = process.env.FIREBASE_STAFF_EMAIL || process.env.FIREBASE_OWNER_EMAIL;
var loginUsers = {
  "Krishna": process.env.FIREBASE_OWNER_EMAIL,
  "Aashi": staffEmail,
  "Mahi": staffEmail,
  "Mahima": staffEmail,
  "Sonal": staffEmail
};

var out = "window.FIREBASE_CONFIG = " + JSON.stringify(config, null, 2) + ";\n" +
  "window.LOGIN_USERS = " + JSON.stringify(loginUsers, null, 2) + ";\n" +
  "window.ALLOWED_GOOGLE_EMAILS = " + JSON.stringify(allowedGoogleEmails) + ";\n";

fs.writeFileSync(path.join(__dirname, "firebase-config.js"), out);
console.log("Wrote firebase-config.js from Vercel env vars.");
