// Privacy: no third-party content loads until the visitor asks for it.
//
// Every page is passed through privacyEmbeds() at build time. It replaces
//   - YouTube iframes (youtube.com or youtube-nocookie.com),
//   - the Ambient Weather station iframe, and
//   - the weatherwidget.io forecast widget (link + loader script)
// with a click-to-load placeholder. Nothing is requested from YouTube,
// Ambient Weather or weatherwidget.io until the visitor presses the button
// (see src/assets/js/site.js). Videos then play from youtube-nocookie.com.
// Without JavaScript the placeholder is just a link to the original.
//
// This runs on everything Eleventy writes, so posts added later in /admin/
// are covered too.

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
  return m ? (m[2] ?? m[3]) : null;
};

const ICON_PLAY = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
const ICON_CLOUD = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 1 0-1.1-8.9A6 6 0 0 0 4.6 12 3.5 3.5 0 0 0 6 19z"/><path d="M12 3v1.5M4.2 5.2l1 1M19.8 5.2l-1 1"/></svg>';

function placeholder({ kind, src, script, template, title, service, button, alt, altText, w, h, icon }) {
  const ratio = w > 0 && h > 0 ? ` style="aspect-ratio: ${w} / ${h}"` : "";
  const data = src ? ` data-embed-src="${esc(src)}" data-embed-w="${w || ""}" data-embed-h="${h || ""}" data-embed-title="${esc(title)}"` : ` data-embed-script="${esc(script)}"`;
  return `<div class="embed embed--${kind}"${data}${ratio}>` +
    (template ? `<template>${template}</template>` : "") +
    `<div class="embed__inner">` +
      `<span class="embed__icon">${icon}</span>` +
      `<p class="embed__title">${esc(title)}</p>` +
      `<p class="embed__note">This loads from ${esc(service)}. Nothing is sent to ${esc(service)} until you press the button, and then it may set its own cookies.</p>` +
      `<button class="btn btn--primary btn--sm embed__load" type="button">${esc(button)}</button>` +
      `<a class="embed__alt" href="${esc(alt)}" rel="noopener">${esc(altText)}</a>` +
    `</div></div>`;
}

function youtube(tag) {
  const src = attr(tag, "src") || "";
  const u = new URL(src, "https://www.youtube.com");
  const w = parseFloat(attr(tag, "width")) || 560, h = parseFloat(attr(tag, "height")) || 315;
  const list = u.searchParams.get("list");
  const id = u.pathname.split("/").pop();
  let play, alt, title;
  if (id === "videoseries" && list) {
    play = `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1`;
    alt = `https://www.youtube.com/playlist?list=${encodeURIComponent(list)}`;
    title = attr(tag, "title") || "YouTube playlist";
  } else {
    play = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`;
    alt = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
    title = attr(tag, "title") || "YouTube video";
  }
  return placeholder({ kind: "video", src: play, title, service: "YouTube", button: "Play video", alt, altText: "Watch on YouTube", w, h, icon: ICON_PLAY });
}

function ambient(tag) {
  const src = attr(tag, "src");
  const w = parseFloat(attr(tag, "width")) || 1000, h = parseFloat(attr(tag, "height")) || 1000;
  const alt = src.replace(/[?&]embed=true/, "");
  return placeholder({ kind: "weather", src, title: "Live weather station", service: "Ambient Weather", button: "Show live weather", alt, altText: "Open on ambientweather.net", w, h, icon: ICON_CLOUD });
}

export function privacyEmbeds(html) {
  let out = html.replace(/<iframe\b[^>]*>\s*<\/iframe>/gi, (tag) => {
    const src = attr(tag, "src") || "";
    if (/^https?:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//i.test(src)) return youtube(tag);
    if (/^https?:\/\/(www\.)?ambientweather\.net\//i.test(src)) return ambient(tag);
    return tag;
  });
  // weatherwidget.io: <a class="weatherwidget-io" …>…</a><script>…weatherwidget.io/js/widget.min.js…</script>
  out = out.replace(/(<a\b[^>]*class="weatherwidget-io"[^>]*>[\s\S]*?<\/a>)\s*<script>[^<]*weatherwidget\.io[^<]*<\/script>/gi, (m, link) =>
    placeholder({ kind: "widget", script: "https://weatherwidget.io/js/widget.min.js", template: link, title: "Forecast widget", service: "weatherwidget.io", button: "Show forecast", alt: attr(link, "href"), altText: "Open the forecast", icon: ICON_CLOUD }));
  return out;
}
