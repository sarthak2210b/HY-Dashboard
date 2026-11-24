# Hindu YUVA Dashboard

Member and officer dashboard for Hindu YUVA at ASU. The app is a Firebase-hosted progressive web app with Firestore for shared club data and Firebase Authentication for member access.

## What is included

- Member dashboard, events, attendance, points, channel, inventory, meeting reports, and Shakti assistant interface
- Firestore security rules in `firestore.rules`
- Firebase Hosting configuration in `firebase.json`
- Cloud Functions starter source in `functions/`

## Run locally

Install the Firebase CLI, then serve the project from this folder:

```bash
firebase emulators:start
```

## Deploy

```bash
firebase deploy --only hosting,firestore:rules
```

Deploy Functions separately only after adding and testing a function:

```bash
firebase deploy --only functions
```

## Notes for contributors

Firebase project configuration is intentionally kept in `.firebaserc` so authorized team members can deploy to the club project. Never commit API keys, service-account JSON files, or `.env` files.
