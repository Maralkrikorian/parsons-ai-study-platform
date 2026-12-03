# Parsons AI Study Platform

An interactive programming study app built around two-dimensional Parsons puzzles. Learners arrange and indent code blocks, practice selected programming concepts in different contexts, and track progress. Puzzle generation uses Google Gemini.

## Features

- AI-generated Python Parsons puzzles with selectable programming concepts and contexts
- Multi-concept practice, hints, distractors, and answer explanations
- Account sign-in and saved learning history
- Progress tracking and adaptive challenge levels
- Existing Parsons examples and browser-based puzzle components

## Requirements

- Node.js 22 or newer (the server uses Node's built-in `node:sqlite` module)
- A Google Gemini API key

## Run locally

1. Clone the repository and enter its folder.
2. Install dependencies:

   ```bash
   npm ci
   ```

3. Copy `.env.example` to `.env` and add your Gemini API key to `GEMINI_API_KEY`. Keep `.env` private.
4. Start the app:

   ```bash
   npm start
   ```

5. Open <http://localhost:3000>. The root page redirects to the Parsons puzzle interface.

For development with automatic server restarts, use `npm run dev`.

## Project layout

```text
.
├── examples/                 Puzzle pages and progress dashboard
├── lib/                      Browser-side libraries used by the examples
├── personalized/js/          AI generation, account UI, and study features
├── tests/                    Existing browser test files
├── ui-extension/             Parsons site UI extensions
├── account-db.js             Account, session, and progress storage
├── server.js                 Express server and Gemini API routes
├── parsons.js / parsons.css  Core Parsons puzzle UI
└── package.json              Project scripts and dependencies
```

Local SQLite files are created automatically under `.data/` the first time the server runs. They are intentionally excluded from Git. Do not commit API keys, `.env` files, or personal account data.

## Credits

The puzzle interface builds on the open-source js-parsons project. See [LICENSE](LICENSE) for license and attribution details.
