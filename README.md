# KoebleEffect website

The source of **koebleeffect.com**, which used to be built with Publii. The
site is now a set of plain files in this repository:

- **Posts** are Markdown files in `src/posts/` (main site) and `src/workshop/posts/` (Workshop).
- **Settings** (menu, tags, logo, social links) are in `src/_data/settings/`.
- **Eleventy** turns them into the website, using the old Publii theme, so the
  site looks the same and every old address still works.
- **GitHub Actions** builds the site and publishes it to **GitHub Pages**
  whenever something changes on the `main` branch.
- **`/admin/`** is a point-and-click editor (Sveltia CMS) for writing posts and
  uploading pictures from any browser.

## How the admin stays secure

The admin has no server, no database and no password of its own, so there is
nothing to hack on the website itself.

| Concern | How it is handled |
| --- | --- |
| Who can edit? | Only someone holding a GitHub token with write access to *this* repository. Finding `/admin/` gives a stranger nothing. |
| Where is the login stored? | Your token stays in your browser. It is never sent to the website, only to `api.github.com`. A Content-Security-Policy on the admin page blocks it from being sent anywhere else. |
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

## Writing posts

1. Go to `/admin/`, open **Koeble Effect posts** or **Workshop posts**, and
   click **New**.
2. Fill in the title, write the post, and add a featured image, a YouTube
   link or a photo gallery if you like.
3. Tick **Draft** to save without publishing. Untick it when it is ready.
4. **Save.** The site updates about a minute later. Progress shows under the
   repository's **Actions** tab.

Other options on each post:
- **Featured** lists the post in the sidebar.
- **Hidden** keeps the post off the home page and tag lists while still
  reachable by link. The Weather page uses this.

Menus, tags, the logo and social links are under **Site settings**.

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
src/assets/, src/workshop/assets/   theme CSS/JS from the Publii themes
src/media/, src/workshop/media/     images (new uploads go to media/uploads/)
src/dj/                 the stand-alone DJ page, copied as is
src/admin/              the editor and its configuration
.github/workflows/      build and deploy to GitHub Pages
```
