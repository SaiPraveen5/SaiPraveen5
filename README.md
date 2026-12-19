# SaiPraveen Arjunan — Developer Portfolio

A responsive, Netflix-inspired developer portfolio built with HTML, CSS and vanilla JavaScript. Hosted free with GitHub Pages; the contact form can use Supabase.

## 1. Preview locally

Open `index.html` in a browser, or run a local static server (for example, VS Code Live Server).

## 2. Enable the Supabase contact form

1. Create a free project at [Supabase](https://supabase.com/).
2. Open **SQL Editor** in the Supabase dashboard.
3. Run the SQL in [supabase/schema.sql](supabase/schema.sql).
4. Open **Project Settings / API** (or the project's Connect dialog) and copy the Project URL and **publishable key**.
5. Edit `config.js`:
   - replace `https://YOUR_PROJECT_ID.supabase.co` with your Project URL;
   - replace `YOUR_SUPABASE_PUBLISHABLE_KEY` with your publishable key.
6. Commit the updated `config.js` to GitHub.

The publishable key is intended for browser use. Never put a Supabase secret key or legacy `service_role` key in this public repository. The table uses Row Level Security and permits inserts only; do not add a public read policy. Review Supabase's security guidance before collecting real visitor information.

## 3. Publish free with GitHub Pages

This repository is public, so GitHub Free supports GitHub Pages.

1. Open **Settings** in this repository.
2. Select **Pages** in the left sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then click **Save**.
5. Wait for the Pages deployment to finish. The site URL should be:
   **https://saipraveen5.github.io/SaiPraveen5/**

GitHub Pages may take several minutes to publish after the first setup.

## 4. Personalise before sharing

- Replace the sample project cards with real project names, descriptions and repository/demo links.
- Add a resume PDF only when you are ready to make it public.
- Add any professional profile links you want displayed.
- Confirm that your work history, dates and skill list are accurate.

## Stack

- Frontend: HTML5, CSS3, JavaScript
- Hosting: GitHub Pages
- Contact form/database: Supabase Postgres + Row Level Security
