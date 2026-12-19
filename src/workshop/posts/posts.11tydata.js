export default {
  section: "workshop",
  layout: "post.njk",
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/workshop/${data.page.fileSlug}.html`),
  },
};
