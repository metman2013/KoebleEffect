// Values every page's layout needs, worked out from the page's own data.
const plain = (s) => String(s || "")
  .replace(/^---[\s\S]*?---/, "")          // front matter
  .replace(/<script[\s\S]*?<\/script>/gi, "")
  .replace(/<[^>]+>/g, " ")                 // HTML tags
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // Markdown links/images
  .replace(/[#>*_`~-]+/g, " ")
  .replace(/\s+/g, " ").trim();
const clip = (t, n = 160) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t);

export default {
  section: (d) => d.listing?.section ?? d.section,
  sectionPrefix: (d) => ((d.listing?.section ?? d.section) === "workshop" ? "/workshop/" : "/"),
  isPost: (d) => d.layout === "post.njk",
  hasGallery: (d) => Boolean(d.gallery && d.gallery.length),
  ogImage: (d) => d.image || null,
  pageTitle: (d) => {
    const L = d.listing;
    const S = d.settings?.[L?.section ?? d.section];
    if (!S) return d.title || "";
    if (L) {
      const page = L.pageNumber > 1 ? ` - Page ${L.pageNumber}` : "";
      if (L.kind === "tag") return `Tag: ${L.tag.name} - ${S.title}${page}`;
      if (L.kind === "author") return `Author: ${L.author.name} - ${S.title}${page}`;
      return `${S.homeTitle}${page}`;
    }
    return d.title ? `${d.title} - ${S.title}` : S.title;
  },
  metaDescription: (d) => {
    const S = d.settings?.[d.listing?.section ?? d.section];
    if (d.listing || !d.title) return S?.description || "";
    return d.description || clip(plain(d.page?.rawInput));
  },
};
