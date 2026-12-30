# Lift Calc

A dark-themed weightlifting companion for tracking lifts, calculating training percentages, and visualizing progress.

## Stack

React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui, Supabase (auth, database, edge functions), Recharts. All weights are in kilograms.

## Getting started

```bash
npm install
cp .env.example .env   # fill in your Supabase project URL + anon key
npm run dev
```

## Supabase setup

1. Create a Supabase project.
2. Apply the schema: `supabase db push` (or run `supabase/migrations/*.sql` directly in the SQL editor).
3. Deploy the edge functions (after step 2, which creates the daily usage limits): `supabase functions deploy`. The functions refuse every request until that migration is in place. When updating an existing project, run `supabase migration list` first: if the local and remote versions differ, `db push` will not work until they are reconciled with `supabase migration repair`.
4. Set the `ANTHROPIC_API_KEY` secret for the edge function: `supabase secrets set ANTHROPIC_API_KEY=sk-ant-...` (used by the photo scanner and form check to call the Claude API directly).

The AI functions need a signed-in user and share a daily limit across all users, set in `consume_ai_quota()`. For a personal deployment, also turn off new sign-ups in the Supabase dashboard.

## Guest mode

Without signing in, visitors can use the Calculator and Plates tabs, with state persisted locally in the browser. Signing up unlocks Log Workout, History, and Settings, all backed by Supabase with row-level security.
