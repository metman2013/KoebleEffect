# KoebleEffect website

The source of **koebleeffect.com**, which used to be built with Publii. The
site is now a set of plain files in this repository:

- **Posts** are Markdown files in `src/posts/` (main site) and `src/workshop/posts/` (Workshop).
- **Settings** (menu, tags, logo, social links) are in `src/_data/settings/`.
- **Eleventy** turns them into the website with its own dark theme
  (`src/assets/css/site.css`). Every old address from the Publii site still works.
- **GitHub Actions** builds the site and publishes it to **GitHub Pages**
  whenever something changes on the `main` branch.
- **`/admin/`** is a point-and-click editor (Sveltia CMS) for writing posts and
  uploading pictures from any browser.

## How the admin stays secure

The admin has no server, no database and no password of its own, so there is
nothing to hack on the website itself.

| Concern | How it is handled |
| --- | --- |
| Who can edit? | Only someone who can write to *this* repository, signing in with GitHub (through a GitHub App installed on this repository only) or with a token limited to it. Finding `/admin/` gives a stranger nothing. |
| Where is the login stored? | Your sign-in stays in your browser. It is only ever sent to `api.github.com` and to the site's own sign-in service at `auth.koebleeffect.com`. A Content-Security-Policy on the admin page blocks it from going anywhere else. |
| What if a token leaks? | It only works on this one repository and expires on the date you choose. You can revoke it in one click in GitHub settings. |
| What does a save do? | It makes a normal Git commit, so every change is recorded, with who made it and when, and can be undone. |
| The CMS code itself | It is installed from npm, pinned in `package-lock.json` and served from this site, not from a CDN. Dependabot proposes updates monthly. |
| The build | GitHub Actions are pinned to exact commits, with read-only permissions except for the publish step. |

## One-time setup

### 1. Turn on GitHub Pages
Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
The `Deploy site` workflow then runs on every push. It can also be started by
hand from the **Actions** tab.

### 2. The admin's repository
`src/admin/config.yml` points the admin at `metman2013/KoebleEffect`. If the
repository is ever renamed or moved, update the `repo:` line there.

### 3. Create your sign-in token
GitHub → your picture → **Settings → Developer settings → Personal access
tokens → Fine-grained tokens → Generate new token**:

- **Repository access:** *Only select repositories* → this repository
- **Permissions → Repository permissions → Contents:** *Read and write*
  (Metadata: read-only is added automatically)
- **Expiration:** your choice (90 days is a good balance)

Open `https://koebleeffect.com/admin/`, choose **Sign In Using Access Token**
and paste it. When it expires, make a new one the same way.

### 4. Point the domain at GitHub Pages
1. **Settings → Pages → Custom domain:** `koebleeffect.com` → Save.
2. At Cloudflare (where the DNS for koebleeffect.com is managed), replace the
   current records for the bare domain with GitHub Pages' addresses:
   - `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `AAAA` records for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `CNAME` for `www` → `metman2013.github.io`

   Set these records to **DNS only** (grey cloud) until GitHub has issued the
   HTTPS certificate.
3. Back in **Settings → Pages**, tick **Enforce HTTPS** once it is offered.
4. Recommended: **Settings → Pages → Add a verified domain** (from your
   account settings), so nobody else can claim the domain on GitHub.

Before you switch DNS, check the new site at
`https://metman2013.github.io/KoebleEffect/`. Pages on that
preview address may show without styling, because the site expects to be at
the root of a domain. It will look right on koebleeffect.com.

### 5. Lock down the account (strongly recommended)
- Turn on **two-factor authentication** on your GitHub account.
- Keep the repository's collaborators limited to people who should be able to
  publish.

## "Sign In with GitHub" (sign-in service)

The **Sign In with GitHub** button goes through
[Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth), a
small free Cloudflare Worker at `https://auth.koebleeffect.com`. It is
registered as a **GitHub App** installed on this repository only, so signing in
gives access to this repository and nothing else in your account. Sign-ins last
8 hours and renew automatically. You sign in again only after 6 months of not
using the admin. Revoke it any time under GitHub **Settings → Applications →
Authorized GitHub Apps**.

One-time setup:

1. **Deploy the Worker.** Use the *Deploy to Cloudflare* button in the
   sveltia-cms-auth README. Keep the name `sveltia-cms-auth`.
2. **Give it its address.** In Cloudflare: **Workers & Pages →
   sveltia-cms-auth → Settings → Domains & Routes → Add → Custom domain** →
   `auth.koebleeffect.com`.
3. **Register a GitHub App** with the *Register new GitHub App* link in that
   README:
   - **Name:** e.g. `KoebleEffect CMS sign-in`
   - **Callback URL:** `https://auth.koebleeffect.com/callback`
   - **Expire user authorization tokens:** checked
   - **Webhook → Active:** unchecked
   - **Repository permissions:** Contents *Read and write*, Metadata
     *Read-only*, **Pull requests: No access** (this site doesn't need it)
   - **Where can this app be installed:** *Only on this account*

   Create it, copy the **Client ID**, then **Generate a new client secret**
   and copy that too.
4. **Install the app:** sidebar **Install App** → **Install** → *Only select
   repositories* → **KoebleEffect**.
5. **Add the Worker's settings** in Cloudflare under **sveltia-cms-auth →
   Settings → Variables and Secrets**, then deploy:
   - `GITHUB_CLIENT_ID` = the Client ID
   - `GITHUB_CLIENT_SECRET` = the client secret (type **Secret**)
   - `ALLOWED_DOMAINS` = `koebleeffect.com`

The access-token sign-in below still works as a backup.

## Writing posts

1. Go to `/admin/`, open **Koeble Effect posts** or **Workshop posts**, and
   click **New**.
2. Fill in the title, write the post, and add a featured image, a YouTube
   link or a photo gallery if you like.
3. Tick **Draft** to save without publishing. Untick it when it is ready.
4. **Save.** The site updates about a minute later. Progress shows under the
   repository's **Actions** tab.

Other options on each post:
- **Featured** was used by the old sidebar. The current design ignores it.
- **Hidden** keeps the post off the home page and tag lists while still
  reachable by link. The Weather page uses this.

Menus, tags, icons, social links and the home page welcome (heading, intro,
buttons and link cards) are under **Site settings**.

## Privacy

The site has no analytics, ads, tracking pixels, cookies or third-party scripts,
so it needs no cookie banner. YouTube videos and the weather widgets in posts
are turned into click-to-load placeholders when the site is built
(`lib/privacy-embeds.js`): nothing loads from YouTube, Ambient Weather or
weatherwidget.io until a visitor presses the button, and videos play from
youtube-nocookie.com. This also covers videos pasted into new posts in /admin/.
The public notice is at `/privacy/` (`src/privacy/index.njk`).

## Accessibility

The site aims for WCAG 2.2 AA (the standard used for ADA compliance). The public
statement is at `/accessibility/` (`src/accessibility/index.njk`). Things that
keep new content accessible automatically:
- headings inside posts are renumbered at build time so they start at h2 and
  never skip a level (`fixHeadings` filter in `eleventy.config.js`);
- gallery photos without a description get one ("Photo 3 from <post title>").
  Writing a real description in the editor is still better.
- Escape closes menus; layouts reflow down to 320px wide.

## Working on the site locally (optional)

```bash
npm install
```

```bash
npm start
```

Then open http://localhost:8080. `npm run build` writes the finished site to `_site/`.

## Layout of the repository

```
src/posts/              main-site posts (one .md file each; the file name is the address)
src/workshop/posts/     Workshop posts
src/_data/settings/     site settings edited from /admin/
src/_includes/          page templates
src/listing.njk         home, tag and author pages
src/assets/             site.css and site.js (both sections; the Workshop uses the amber .theme-workshop colors)
src/assets/fonts/       Cabin Sketch heading font (SIL Open Font License, see its LICENSE file)
src/media/, src/workshop/media/     images (new uploads go to media/uploads/)
src/apps/, src/_data/apps.json   the Apps (developer) page and the home page apps section, editable as "Apps page" in /admin/
src/media/apps/         app screenshots
src/dj/                 the DJ booking page (its words are in src/_data/dj.json, editable as "DJ page" in /admin/)
src/admin/              the editor and its configuration
.github/workflows/      build and deploy to GitHub Pages
```
