# Static catalogue and GitHub Pages

The learning app uses a server for login, progress, and admin actions. A direct
static export of the whole app would remove those features. The repository now
has a separate static catalogue build so public theory content can go to GitHub
Pages while the existing Vercel or Cloudflare app stays unchanged.

Run `bun run build:static-catalog`. It creates `static-site/` with Greek theory
markdown and an English catalogue. An English section is disabled until a file
exists under `content/md/en/`. The section keeps its stable ID and shows a clear
translation message. No Greek text is silently presented as English.

The build copies stable content IDs from `content/manifest.json`. Do not delete
or reuse lesson IDs. Disable a lesson in the database when it is retired. This
keeps `user_progress.lesson_id` meaningful for existing users.

Set `APP_URL` when the static page should link to the dynamic app. The value is
written to `static-site/config.json` for the next integration step.

This is the first migration slice. The next slice can add the interactive
module-one pages and a versioned progress adapter without changing the existing
server routes.
