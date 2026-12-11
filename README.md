# MindTune

[![CI](https://github.com/Chiraagv27/MindTune/actions/workflows/ci.yml/badge.svg)](https://github.com/Chiraagv27/MindTune/actions/workflows/ci.yml)
[![Deploy database](https://github.com/Chiraagv27/MindTune/actions/workflows/deploy-database.yml/badge.svg)](https://github.com/Chiraagv27/MindTune/actions/workflows/deploy-database.yml)

**Speak messy. Get precision.**

MindTune is an AI-powered prompt optimiser that transforms rough, unstructured ideas, typed or spoken, into sharp, high-quality prompts. It scores your prompt in real time, explains every change it makes, and saves your full history so you can pick up exactly where you left off.

---

## Features

### Core
- **Voice-to-Prompt**: Click the mic, speak naturally, and MindTune transcribes and tunes your prompt automatically.
- **3 Optimisation Modes**: Developer, Beginner, and Step-by-step. Each mode changes how the AI structures and rewrites your prompt.
- **Streaming Output**: The optimised prompt streams word-by-word, just like ChatGPT.

### Understanding
- **What Changed & Why**: A full breakdown of every edit the AI made, so you can learn prompt engineering as you go.
- **Ask Anything (Q&A)**: A built-in chat lets you ask follow-up questions about your optimised prompt. All conversations are saved.

### Management
- **Full Prompt History**: Every optimised prompt, explanation, change log, and Q&A thread is saved to your account. Click any past session to restore everything.
- **Delete Individual Prompts**: Remove any history entry from the panel.
- **Shareable Links**: Generate a permanent read-only link to share any optimisation with anyone: no account needed to view.

### AI Providers
- **Multiple Providers**: Switch between Gemini 2.5 Flash (default), OpenAI, Anthropic Claude, and Groq/Llama.
- **Bring Your Own Key (BYOK)**: Paste your own API key for any provider. Keys are stored in your browser scoped to your account and never sent to our servers. Includes a built-in key verification test.

### Auth & Account
- **Login / Sign Up**: Secure email and password authentication via Supabase Auth.
- **Username**: Set a unique username at signup, displayed as "Hi, {username}" in the header.
- **Profile Dropdown**: View your registered email and username from the header.
- **Forgot Password**: Sends a reset link to your email. The old password stops working immediately after reset.
- **Delete Account**: Permanently deletes your account, login credentials, and all associated data.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Language | TypeScript |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) + `@tailwindcss/typography` |
| AI SDK | [Vercel AI SDK](https://sdk.vercel.ai/) |
| AI Providers | Google Gemini, OpenAI, Anthropic, Groq |
| Database & Auth | [Supabase](https://supabase.com/) |
| Icons | [Lucide React](https://lucide.dev/) |
| Markdown | [react-markdown](https://github.com/remarkjs/react-markdown) |
| Share IDs | [nanoid](https://github.com/ai/nanoid) |
| Voice | Web Speech API (browser-native) |

---

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com/) project
- A Google AI (Gemini) API key: or any supported provider key

### 1. Clone the repository

```bash
git clone https://github.com/your-username/mindtune.git
cd mindtune
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file in the root of the project:

```env
# Google Gemini (default provider)
GOOGLE_API_KEY=your_google_api_key

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Optional: other providers (or users can bring their own keys)
# OPENAI_API_KEY=
# ANTHROPIC_API_KEY=
# GROQ_API_KEY=
```

> **Never commit your `.env` file.** It is already listed in `.gitignore`.

### 4. Set up the database

Apply the migrations to your Supabase project. Production uses the **Deploy database** workflow in the CI/CD section below. For a new project, you can still open the **SQL Editor** and run each file in `supabase/migrations/` in order.

The migrations create the following tables:
- `optimization_logs`: stores prompts, scores, explanations, feedback, and share IDs
- `optimization_qa`: stores Q&A conversations per session
- `personal_info`: stores user profiles (email, username)

They also create:
- Row-Level Security (RLS) policies scoped to authenticated users
- Database triggers to cascade deletes across all tables when a user is removed

### 5. Configure Supabase Auth

In your Supabase Dashboard:
1. Go to **Authentication → Settings**
2. Set your **Site URL** (e.g. `http://localhost:3000` or your production URL)
3. Add your app URLs to **Redirect URLs** (e.g. `http://localhost:3000/**`, `https://your-domain.com/**`)
4. Enable **Email** as a sign-in provider
5. Under **Authentication → Providers → Google**, enable Google and save (use Supabase defaults or your own Google OAuth client ID/secret)

#### Google sign-in: show MindTune instead of `*.supabase.co`

Google’s “Choose an account **to continue to** …” line shows the **host that receives the OAuth callback**. With default Supabase Auth, that host is `your-project-ref.supabase.co`, not your app name. The app cannot override that string in code.

**Do both for the best result:**

1. **Google Cloud Console** ([OAuth branding](https://console.cloud.google.com/auth/branding))  
   - App name: **MindTune**  
   - Upload your logo  
   - App home page: your live site (e.g. production `/welcome`)  
   - Privacy policy: `/privacy`  
   - Terms: `/terms`  
   - Submit for verification if Google prompts you (shows name/logo on the consent screen).

2. **Supabase custom domain for Auth** ([docs](https://supabase.com/docs/guides/platform/custom-domains))  
   - Requires a Supabase plan that includes custom domains.  
   - Add something like `auth.yourdomain.com`, complete DNS, activate the domain.  
   - In **Google Cloud → Credentials → your OAuth client**, add redirect URI:  
     `https://auth.yourdomain.com/auth/v1/callback`  
     (keep the existing `https://….supabase.co/auth/v1/callback` until cutover).  
   - Set `NEXT_PUBLIC_SUPABASE_URL=https://auth.yourdomain.com` in `.env` and redeploy.  
   - Google will then show **to continue to auth.yourdomain.com** (use a domain that matches MindTune, e.g. `auth.mindtune.com`).

Until step 2 is done, users will still see the Supabase project URL on that line even if the consent screen title says MindTune.

### 6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── optimize/        # Streaming AI optimisation endpoint
│   │   ├── feedback/        # Thumbs up/down + text feedback
│   │   ├── qa/              # Q&A chat endpoint
│   │   ├── qa-history/      # Fetch saved Q&A for a session
│   │   ├── history/         # Fetch recent prompts list
│   │   ├── history/[id]/    # Delete individual prompt
│   │   ├── share/           # Generate shareable link
│   │   ├── verify-key/      # BYOK API key verification
│   │   ├── config/          # Server-side key availability check
│   │   └── auth/
│   │       └── delete-account/  # Permanent account deletion
│   ├── s/[shareId]/         # Read-only shared optimisation page
│   ├── welcome/             # Landing page route
│   └── page.tsx             # Main app entry
├── components/
│   ├── LandingPage.tsx      # Marketing landing page
│   ├── Auth.tsx             # Login / signup / forgot password
│   ├── UpdatePassword.tsx   # Password reset form
│   ├── PromptPerfectApp.tsx # Root app component + auth routing
│   ├── PromptChatBox.tsx    # Prompt input with voice support
│   ├── PromptPerfectForm.tsx # Mode + provider + API key form
│   ├── PromptPerfectActions.tsx # Tune it / Reset buttons
│   ├── PromptPerfectOutputs.tsx # Explanation + changes + Q&A
│   ├── PromptQABox.tsx      # Q&A chat interface
│   ├── FeedbackButtons.tsx  # Thumbs up/down + feedback textarea
│   ├── HistoryPanel.tsx     # Slide-in recent prompts panel
│   ├── ShareButton.tsx      # Generate + copy share link
│   ├── SettingsModal.tsx    # Sign out + delete account
│   ├── PromptPerfectHeader.tsx
│   ├── ApiKeyField.tsx      # BYOK key input with test button
│   ├── Select.tsx           # Custom styled dropdown
│   └── ThemeToggle.tsx
├── hooks/
│   ├── useOptimizePrompt.ts # Core optimisation state + API calls
│   ├── useApiConfig.ts      # Server key availability
│   └── useLocalStorageState.ts
└── lib/
    ├── prompts.ts           # System prompts for each mode
    ├──     ├── providers.ts         # AI provider + model management
    ├── types.ts             # Shared TypeScript types
    └── client/
        └── supabase.ts      # Supabase client singleton
```

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `GOOGLE_API_KEY` | Yes (default) | Google Gemini API key |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-only) |
| `OPENAI_API_KEY` | Optional | OpenAI server key |
| `ANTHROPIC_API_KEY` | Optional | Anthropic server key |
| `GROQ_API_KEY` | Optional | Groq server key |

---

## Deploying to Vercel

Vercel's Git integration deploys the app. Pull requests get preview deployments. A merge to `main` deploys production. That path is unchanged.

1. Push your repository to GitHub
2. Import the project in [Vercel](https://vercel.com/)
3. Add all environment variables from the table above in **Project Settings → Environment Variables**
4. Update your Supabase **Site URL** and **Redirect URLs** to your Vercel deployment URL
5. Deploy

Database migrations are not part of the Vercel build. They run in GitHub Actions. See CI/CD below.

---

## CI/CD

GitHub Actions workflows live in `.github/workflows/`. Dependabot (`.github/dependabot.yml`) opens weekly update pull requests for npm and GitHub Actions.

### When CI runs

`CI` runs on every pull request and on every push to `main`. `CI branch` runs on a push to any other branch.

A push to a branch that already has an open pull request does not run the checks twice. `CI branch` waits up to 40 seconds for a pull request opened from that push, then skips lint, tests, and the migration replay when one exists. The pull request run is the one that counts. A push to a branch that still has no pull request runs those checks itself. Fork pull requests run `CI` from the `pull_request` event.

A newer commit on the same branch cancels the CI run it replaces. Cancelling a pull request run does not cancel a database deploy, and a database deploy does not cancel one that is already applying SQL.

`CI` installs with `npm ci` from `package-lock.json`, restores the npm cache and the Next.js build cache, then runs lint, `npm run typecheck`, `npm test`, and `npm run build`. `npm run typecheck` is `tsc --noEmit` across the app and `__tests__`. `next build` does not typecheck test files, so a test-only type error has to fail this step. A second job starts a local Supabase Postgres and replays `supabase/migrations` from scratch (`supabase db start`, then `supabase db reset --no-seed`). A migration that Postgres rejects fails the pull request. The build uses dummy public env values and does not need real API keys.

### Production database

`Deploy database` is a job in `CI`. It runs only after lint, typecheck, test, build, and the migration replay have succeeded, and only on a push to `main`. It does not deploy the Next.js app.

Vercel does not wait for that job. Vercel starts as soon as `main` moves, and turning that off would drop the Git integration. `supabase db push` is usually finished while Vercel is still building, so the schema often lands first. That is not a guarantee. Each change has to survive both orders: if Vercel deploys first, the new app must still work with the old schema; if the migration runs first, the app already in production must still work with the new schema.

The job is in a GitHub Environment named `production`. Add required reviewers there if a person should approve before SQL runs. Vercel will not wait for that approval. Until someone approves, the new app can be live while the migration is still pending.

### One-time setup

Create the `production` environment if it does not exist (Settings, Environments, production). Add:

| Name | Kind | Value |
|---|---|---|
| `SUPABASE_POOLER_HOST` | Variable | Session pooler hostname only, with no port. Copy the host from the project's **Session pooler** connection string (port 5432), for example `aws-0-ap-southeast-1.pooler.supabase.com`. |
| `SUPABASE_DB_PASSWORD` | Secret | Database password for the hosted project |

Keep both on the `production` environment so pull request workflows cannot read them.

GitHub-hosted runners are IPv4-only. `db.ktugdxgckxjcjgkwvkwf.supabase.co` is IPv6-only, so the job does not use that host and does not call `supabase link`. It connects as `postgres.ktugdxgckxjcjgkwvkwf` through `SUPABASE_POOLER_HOST` on port **5432** (session mode). Port 6543 is the transaction pooler and is not used. Before the password is placed in a URL, the host must end in `.pooler.supabase.com`. Any other value skips the job.

If `SUPABASE_POOLER_HOST` or `SUPABASE_DB_PASSWORD` is missing, the job still exits successfully. It writes a warning on the run and a job summary that names the missing values. It does not touch the database. Add the values and re-run **Deploy database**.

When both are present, the job runs `supabase db push --dry-run --db-url ...` and only then `supabase db push --db-url ...`. Neither command uses `--include-all`.

`supabase db push --db-url` applies only versions that are not already in `supabase_migrations.schema_migrations`. Files already recorded are skipped, even if the SQL in git has been edited since.

Migrations in this repo were originally applied by running SQL in the dashboard, not by the CLI. History on the hosted project has to list every version that is already live before the first automatic push. If it does not, the push tries that file and stops on the first statement that collides with an object that already exists. Repair from the oldest missing version upward:

The values above live on the GitHub `production` environment. A local repair has to set them in the shell first. The host is the session pooler hostname only, and it must end in `.pooler.supabase.com`. `read -rs` takes the password without printing it.

```bash
export SUPABASE_POOLER_HOST='aws-0-ap-southeast-1.pooler.supabase.com'
read -rs SUPABASE_DB_PASSWORD
export SUPABASE_DB_PASSWORD
# Same encoding as Deploy database. A raw # or / in the password makes the URL invalid.
encoded_password="$(python3 -c 'import os, urllib.parse; print(urllib.parse.quote(os.environ["SUPABASE_DB_PASSWORD"], safe=""))')"
supabase migration repair --status applied <version> --db-url "postgresql://postgres.ktugdxgckxjcjgkwvkwf:${encoded_password}@${SUPABASE_POOLER_HOST}:5432/postgres"
```

The URL must use that encoded value. Pasting the raw password in its place fails when the password contains `#` or `/`. Use the session pooler on port 5432. `--remote` uses `db.ktugdxgckxjcjgkwvkwf.supabase.co`, which is IPv6-only.

Mark a version applied only when that SQL is already on the hosted database, and only after every older version is applied or repaired the same way. Do not repair a version that still needs to run. Do not record a newer version while an older one is still missing from the history table.

`20250404120000_sync_personal_info_email_on_auth_update.sql` was never applied. It is now `20261204120000_sync_personal_info_email_on_auth_update.sql`, which sorts after the versions already recorded. Do not mark `20250404120000` as applied.

The deploy workflow does not pass `--include-all`. If a newer version is recorded first, the next `supabase db push` stops and asks for that flag instead of applying the older file. That is intentional. `--include-all` would run every out-of-order file, including ones that undo a later change. `20261202140000_rate_limit_and_username.sql` grants `anon` execute on `username_is_taken`, and `20261204000000_comprehensive_security_fixes.sql` revokes it. Recording the December 4 file as applied and then replaying the December 2 file would restore anonymous execute, and the revoke would not run again.

`supabase/config.jsonc` is for local replay and CI. Do not run `supabase config push` against the hosted project.

### Branch protection

After this pull request's checks have run once:

1. Open Settings, Branches, Add a classic rule, or Settings, Rules, Rulesets, for `main`.
2. Require a pull request before merging.
3. Require status checks to pass. Add **Lint, typecheck, test, and build** and **Replay migrations**.
4. Also require the Vercel preview check that already appears on pull requests, so a red preview cannot merge.
5. Under Settings, Environments, open `production` (the first deploy run creates it if you have not) and add required reviewers.

---

## License

MIT
