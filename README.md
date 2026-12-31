# TRACK

A private daily tracker for one person: today, training, food and plan. Plain HTML, CSS and JavaScript with a Supabase database.

- The page holds only the app. Personal data loads after sign-in.
- Row level security limits every row to its owner. The key in `main.js` is the public one and grants nothing without a sign-in.
- Newest edit wins across devices, and entries wait in a queue when the connection drops.
