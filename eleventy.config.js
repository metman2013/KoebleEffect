import fs from "node:fs";
import crypto from "node:crypto";
import { privacyEmbeds } from "./lib/privacy-embeds.js";
import path from "node:path";
import { imageSize } from "image-size";
import markdownIt from "markdown-it";

const SRC = "src";
const TZ = "America/New_York";

// The two sections of the site. Each has its own posts folder, settings file
// (src/_data/settings/<key>.json), theme stylesheet and URL prefix.
const SECTIONS = {
  main: { prefix: "/", glob: `${SRC}/posts/*.md` },
  workshop: { prefix: "/workshop/", glob: `${SRC}/workshop/posts/*.md` },
};

const readSettings = (key) =>
  JSON.parse(fs.readFileSync(`${SRC}/_data/settings/${key}.json`, "utf8"));

// ---------- helpers ----------------------------------------------------------

const toDate = (v) => (v instanceof Date ? v : new Date(v));

// Local parts of a date in the site's timezone.
function parts(d) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  return Object.fromEntries(f.formatToParts(toDate(d)).map((p) => [p.type, p.value]));
}

const imgCache = new Map();
function dims(url) {
  if (!url || /^https?:/.test(url)) return null;
  if (imgCache.has(url)) return imgCache.get(url);
  let out = null;
  try {
    const s = imageSize(fs.readFileSync(path.join(SRC, decodeURI(url))));
    out = { width: s.width, height: s.height };
  } catch { /* missing or unreadable image: leave dimensions out */ }
  imgCache.set(url, out);
  return out;
}

// Publii stored resized copies next to each image: <dir>/responsive/<name>-<size>.<ext>
const SIZES = [["xs", 300], ["sm", 480], ["md", 768], ["lg", 1024], ["xl", 1360], ["2xl", 1600]];
function responsive(url, size) {
  if (!url || /^https?:/.test(url)) return null;
  const dir = path.posix.dirname(url);
  const ext = path.posix.extname(url);
  const name = path.posix.basename(url, ext);
  const candidate = `${dir}/responsive/${name}-${size}${ext}`;
  return fs.existsSync(path.join(SRC, decodeURI(candidate))) ? candidate : null;
}

function youtubeId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

const stripHtml = (s) => String(s || "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// ---------- config -----------------------------------------------------------

export default function (eleventyConfig) {
  // Markdown with raw HTML allowed: content only comes from people with write
  // access to the repository, and older posts keep their original embeds.
  eleventyConfig.setLibrary("md", markdownIt({ html: true, linkify: true, typographer: false }));

  // Static files
  for (const p of ["assets", "media", "workshop/media", "dj/media", "dj/*.png", "dj/dj.css", "dj/dj.js", "CNAME", "robots.txt"]) {
    eleventyConfig.addPassthroughCopy(`${SRC}/${p}`);
  }
  eleventyConfig.addPassthroughCopy({ [`${SRC}/admin/config.yml`]: "admin/config.yml" });
  // The CMS app is installed from npm (pinned in package-lock.json) and served from
  // this site, so the admin page loads no third-party script.
  eleventyConfig.addPassthroughCopy({ "node_modules/@sveltia/cms/dist": "admin/cms" }, { filter: (p) => !p.endsWith(".map") });

  eleventyConfig.ignores.add(`${SRC}/admin/config.yml`);

  // ---------- filters ----------
  eleventyConfig.addFilter("niceDate", (d) =>
    toDate(d).toLocaleDateString("en-US", { timeZone: TZ, year: "numeric", month: "long", day: "numeric" }));
  eleventyConfig.addFilter("localIso", (d) => { const p = parts(d); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; });
  eleventyConfig.addFilter("isoDate", (d) => toDate(d).toISOString());
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("dims", dims);
  eleventyConfig.addFilter("srcset", (url) =>
    SIZES.map(([s, w]) => { const r = responsive(url, s); return r ? `${r} ${w}w` : null; }).filter(Boolean).join(", "));
  eleventyConfig.addFilter("thumb", (url) => responsive(url, "xs") || url);
  eleventyConfig.addFilter("youtubeId", youtubeId);
  eleventyConfig.addFilter("excerpt", (html, n = 300) => {
    const t = stripHtml(html);
    return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t;
  });
  eleventyConfig.addFilter("absUrl", (url, base) => new URL(url, base).href);
  eleventyConfig.addFilter("tagInfo", (slug, settings) =>
    (settings.tags || []).find((t) => t.slug === slug) || { slug, name: slug });
  // Privacy: third-party embeds (YouTube, Ambient Weather, weatherwidget.io) only load after a click.
  eleventyConfig.addTransform("privacy-embeds", function (content) {
    const out = this.page.outputPath || "";
    if (!out.endsWith(".html") || out.includes("/admin/")) return content;
    return privacyEmbeds(content);
  });
  // Accessibility: post bodies sit under the page's <h1>, so their headings start at h2
  // and never skip a level (old posts used headings as big text). Text and styling are kept.
  eleventyConfig.addFilter("fixHeadings", (html) => {
    let prev = 1;
    const open = [];
    return String(html || "").replace(/<(\/?)h([1-6])\b([^>]*)>/gi, (m, close, lvl, rest) => {
      if (close) return `</h${open.pop() || lvl}>`;
      const level = Math.max(2, Math.min(Number(lvl), prev + 1));
      prev = level;
      open.push(level);
      return `<h${level}${rest}>`;
    });
  });
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  // Cache-busting: "/assets/css/site.css" | v  ->  "/assets/css/site.css?v=<hash of the file>"
  eleventyConfig.addFilter("v", (url) => {
    const hash = crypto.createHash("sha256").update(fs.readFileSync(path.join("src", url))).digest("hex").slice(0, 10);
    return `${url}?v=${hash}`;
  });

  eleventyConfig.addFilter("lastModified", (posts) =>
    (posts || []).reduce((m, p) => { const d = toDate(p.data.updated || p.date); return d > m ? d : m; }, new Date(0)));
  eleventyConfig.addFilter("featuredOnly", (posts) => (posts || []).filter((p) => p.data.featured));
  eleventyConfig.addFilter("withTag", (posts, slug) => (posts || []).filter((p) => (p.data.tags || []).includes(slug)));
  // Posts sharing a tag first, then the posts published closest in time.
  eleventyConfig.addFilter("relatedTo", (posts, url, tags, n = 3) => {
    const others = (posts || []).filter((p) => p.url !== url);
    const me = (posts || []).find((p) => p.url === url);
    const t = tags || [];
    const same = others.filter((p) => (p.data.tags || []).some((x) => t.includes(x)));
    const near = me ? [...others].sort((a, b) => Math.abs(a.date - me.date) - Math.abs(b.date - me.date)) : [];
    return [...new Set([...same, ...near])].slice(0, n);
  });
  eleventyConfig.addFilter("jsonFeed", (posts, S, prefix) => JSON.stringify({
    version: "https://jsonfeed.org/version/1.1",
    title: S.title,
    home_page_url: new URL(prefix, S.url).href,
    feed_url: new URL(prefix + "feed.json", S.url).href,
    icon: new URL(S.logo, S.url).href,
    authors: [{ name: S.author.name }],
    items: (posts || []).slice(0, 20).map((p) => ({
      id: new URL(p.url, S.url).href,
      url: new URL(p.url, S.url).href,
      title: p.data.title,
      content_html: p.content,
      ...(p.data.image ? { image: new URL(p.data.image, S.url).href } : {}),
      date_published: toDate(p.date).toISOString(),
      date_modified: toDate(p.data.updated || p.date).toISOString(),
      tags: p.data.tags || [],
    })),
  }, null, 2));

  // ---------- collections ----------
  const isLive = (p) => !p.data.draft;
  const byDate = (a, b) => b.date - a.date;

  for (const [key, sec] of Object.entries(SECTIONS)) {
    // every published post of the section, newest first
    eleventyConfig.addCollection(`${key}All`, (api) => api.getFilteredByGlob(sec.glob).filter(isLive).sort(byDate));
    // posts shown in listings (hidden posts still get their own page)
    eleventyConfig.addCollection(`${key}Listed`, (api) =>
      api.getFilteredByGlob(sec.glob).filter((p) => isLive(p) && !p.data.hidden).sort(byDate));
  }

  // Every listing page (home pages, tag pages, author pages) as one collection,
  // so a single template renders them all.
  eleventyConfig.addCollection("listingPages", (api) => {
    const pages = [];
    for (const [key, sec] of Object.entries(SECTIONS)) {
      const settings = readSettings(key);
      const per = settings.postsPerPage || 10;
      const listed = api.getFilteredByGlob(sec.glob).filter((p) => isLive(p) && !p.data.hidden).sort(byDate);

      const paginate = (posts, base, extra) => {
        const total = Math.max(1, Math.ceil(posts.length / per));
        const urlFor = (n) => (n === 1 ? base : `${base}page/${n}/`);
        for (let n = 1; n <= total; n++) {
          pages.push({
            section: key, ...extra, posts: posts.slice((n - 1) * per, n * per), count: posts.length,
            pageNumber: n, url: urlFor(n),
            newerUrl: n > 1 ? urlFor(n - 1) : null, olderUrl: n < total ? urlFor(n + 1) : null,
          });
        }
      };

      paginate(listed, sec.prefix, { kind: "home" });
      for (const tag of settings.tags || []) {
        paginate(listed.filter((p) => (p.data.tags || []).includes(tag.slug)), `${sec.prefix}${tag.slug}/`, { kind: "tag", tag });
      }
      const author = settings.author;
      paginate(listed, `${sec.prefix}authors/${author.slug}/`, { kind: "author", author });
    }
    return pages;
  });

  return {
    dir: { input: SRC, includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: false, // post bodies are plain Markdown/HTML, never templates
    htmlTemplateEngine: "njk",
    templateFormats: ["md", "njk", "html"],
  };
}
