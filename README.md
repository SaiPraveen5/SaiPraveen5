# SaiPraveen Arjunan — Developer Portfolio

A responsive, Netflix-inspired developer portfolio built with HTML, CSS and vanilla JavaScript. Hosted free with GitHub Pages; the contact form is designed to use Supabase.

## Live portfolio

[https://saipraveen5.github.io/SaiPraveen5/](https://saipraveen5.github.io/SaiPraveen5/)

## Preview locally

Open `index.html` in a browser, or run a local static server (for example, VS Code Live Server).

## Publish with GitHub Pages

This repository uses the GitHub Pages-managed **GitHub Actions** workflow for deployment; no custom workflow file is required in the repository.

1. Open this repository on GitHub and go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. GitHub Pages creates and manages the **pages build and deployment** workflow for this repository. It builds and deploys the site when changes are pushed to the `main` branch.
4. Wait for the workflow to finish successfully. Your site is published at [https://saipraveen5.github.io/SaiPraveen5/](https://saipraveen5.github.io/SaiPraveen5/).

If the Pages settings currently show **Deploy from a branch**, switch the source to **GitHub Actions**. You can monitor the latest **pages build and deployment** run in the **Actions** tab; confirm that its build and deploy jobs both succeed. A first deployment or a new commit can take a few minutes to appear.

## Enable the Supabase contact form

The contact form code and database schema are in place, but the form will remain inactive until you connect your own Supabase project.

1. Create a project at [Supabase](https://supabase.com/).
2. Open **SQL Editor** in the Supabase dashboard.
3. Run the SQL from [supabase/schema.sql](supabase/schema.sql).
4. Open the project's **Connect** dialog or **Project Settings → API** and copy the Project URL and **publishable key**.
5. In this repository, edit `config.js`:
   - replace `https://YOUR_PROJECT_ID.supabase.co` with your Project URL;
   - replace `YOUR_SUPABASE_PUBLISHABLE_KEY` with your publishable key.
6. Commit the updated `config.js` to the `main` branch. GitHub Actions will redeploy the portfolio.

The publishable key is intended for browser use. **Never add a Supabase secret key or legacy `service_role` key to this public repository.** Row Level Security is enabled and the supplied policy allows public submissions only; it does not grant visitors permission to read submitted messages. Review your Supabase security settings before collecting real visitor information.

## Personalise before sharing

- Add a public repository or live demo URL to each project when you have one. The existing LinkedIn project links are retained; no demo or source-code URLs have been guessed.
- Keep your resume PDF current before making it public.
- Recheck work history, dates, education details and skills periodically.

## Technology

- **Frontend:** HTML5, CSS3, vanilla JavaScript
- **Hosting:** GitHub Pages via GitHub Actions
- **Contact form/database:** Supabase Postgres with Row Level Security
