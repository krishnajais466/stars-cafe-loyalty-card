# Star's Cafe Loyalty Card Manager

A staff and owner only tool for Star's Cafe, Nalasopara East. It tracks paper loyalty cards, counts stamps, and sends WhatsApp reminders to customers.

## Card terms

- Minimum order Rs 99 for 1 stamp.
- 1 stamp per order, 1 stamp per day.
- 5 stamps get 1 free drink, a cold coffee or a mojito.
- A card is valid for 1 month from the date it was given.
- 1 card per customer.

## What it does

- Sign in gate before anything else. Sign in uses Firebase Auth. Only the login name Krishna works, with the owner password. There is no Google sign-in. After 5 wrong tries the sign-in locks for 1 minute.
- Add a card with customer name, phone number, card date, and 5 tappable stamp slots. A card only saves after the consent box is ticked.
- 1 stamp per day only. A second stamp on the same day is blocked with a clear message.
- At 5 stamps, mark the free drink claimed. Claiming starts a new card, with stamps reset to 0 and the card date set to today.
- A Needs a reminder list at the top: cards expiring within the days you set, cards with 4 stamps, cards with 5 stamps, and expired cards. Each row has one message written for that card's situation, a WhatsApp button that opens WhatsApp with the message ready to send, and a one tap Call button. The days box under the list sets how many days before expiry a card shows here. It starts at 7 and you can change it from 1 to 30. The setting is saved and shared with everyone signed in.
- Every card has its own message box under its buttons. The box starts with the message for that card. Change the text and tap Send on WhatsApp to use your own message. The message is saved for that card.
- A separate Data page (data.html) shows all cards in a table: customer, phone, card given, expiry, stamps, status. It has search and a card count, and it is also sign-in only.
- Search cards by name or phone. Edit, delete, or close any card.
- A short privacy note sits at the bottom of the page.

## Files

- index.html, the app page
- app.js, all app logic
- styles.css, warm brown and cream solid colors
- favicon.svg
- 404.html, privacy.html, terms.html
- firestore.rules, signed in users only, nothing else
- vercel.json, runs build-config.js at build time
- build-config.js, writes firebase-config.js from Vercel env vars
- SETUP.md, the exact Firebase console steps
- README.md, this file

## Data

Cards live in the Firestore collection cards. The expiry date is the card date plus 1 month, worked out in code. Phone numbers are stored with country code 91.

## Security notes

- No password, secret key, or Firebase config value is in this repo. firebase-config.js is written at build time from Vercel env vars and is in .gitignore.
- Firestore rules allow read and write on cards only for signed in users. Everything else is denied.
- See SETUP.md before the first deploy.
