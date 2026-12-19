export default {
  section: "main",
  layout: "post.njk",
  eleventyComputed: {
    // keep the old Publii addresses: /<file-name>.html ; drafts are not published
    permalink: (data) => (data.draft ? false : `/${data.page.fileSlug}.html`),
  },
};
