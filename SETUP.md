# Setup guide, Star's Cafe Loyalty Card Manager

Follow these steps once, in order. Never paste any key or password in chat. All values go into the Firebase console or Vercel only.

## 1. Create the Firebase project

1. Open the Firebase console at console.firebase.google.com.
2. Click Add project, name it stars-cafe-loyalty, and create it. You can turn off Google Analytics for this project.
3. Wait for the project to be ready.

## 2. Turn on Email and Password sign-in and Google sign-in

1. In the Firebase console, open Build, Authentication, Sign-in method.
2. Click Email/Password, turn on Enable, and save.
3. Click Google, turn on Enable, pick a support email, and save.

## 3. Add the owner user and the staff user

1. In Authentication, open the Users tab.
2. Click Add user.
3. Email: the owner email address you use for the cafe.
4. Password: pick a strong password and keep it safe. This is the password the login name Krishna uses on the site. Do not share it in chat.
5. Click Add user.
6. Click Add user again, for staff.
7. Email: the cafe email address.
8. Password: pick a staff password and keep it safe. Tell this password only to the staff. Staff sign in with their own name (Aashi, Mahi, Mahima or Sonal) and this staff password. No staff email is needed.
9. Click Add user.

## 4. Create the Firestore database and publish the rules

1. In the Firebase console, open Build, Firestore Database.
2. Click Create database, pick Production mode, choose the nearest location, and create it.
3. Open the Rules tab.
4. Replace the whole rules text with the contents of firestore.rules from this repo.
5. Click Publish.

## 5. Copy the web app config values

1. In the Firebase console, open Project settings, Your apps.
2. Click the web icon to add a web app, give it a nickname like loyalty-card, and register it.
3. Copy these values from the config shown: apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId.
4. Note the owner email address from step 3. You need it for the FIREBASE_OWNER_EMAIL variable below.

## 6. Add the values in Vercel

1. Open the Vercel dashboard, open the stars-cafe-loyalty-card project, and go to Settings, Environment Variables.
2. Add one variable for each of these names, with the matching value from step 5:
   - FIREBASE_API_KEY
   - FIREBASE_AUTH_DOMAIN
   - FIREBASE_PROJECT_ID
   - FIREBASE_STORAGE_BUCKET
   - FIREBASE_MESSAGING_SENDER_ID
   - FIREBASE_APP_ID
   - FIREBASE_OWNER_EMAIL (the owner email from step 3)
   - FIREBASE_STAFF_EMAIL (the staff email from step 3)
   - FIREBASE_ALLOWED_GOOGLE_EMAILS (your own Gmail address, or more than one separated by commas, for Google sign-in)
3. Save each one, then redeploy the project. The build step writes firebase-config.js from these values. The file is never put in the repo.

## 7. Check the site

1. Open the live site link from Vercel.
2. The sign in page must show. Sign in with login name Krishna and the password from step 3. Then sign out and test Sign in with Google with an allowed email. A Google account that is not on the allowed list must be signed out at once with a clear message.
3. Add one test card, give it 1 stamp, and check the reminder list and the WhatsApp button.
4. Delete the test card when you are done.

## Adding staff later

Staff sign in with their own name and the shared staff password from step 3. No staff email is needed. If a staff member leaves, change the staff password in Authentication, Users, and tell the new password only to the staff who stay. To give a staff member their own login later, create a user for them in Authentication, Users, with their email, and add their login name and email to the login list in build-config.js. Only add people you trust, because anyone signed in can see and change all cards.
