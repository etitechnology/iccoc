export default function (eleventyConfig) {
    // Copied to _site/ unchanged
    eleventyConfig.addPassthroughCopy("assets");
    eleventyConfig.addPassthroughCopy("media");
    eleventyConfig.addPassthroughCopy("CNAME");

    // src/school.html -> _site/school.html (not school/index.html), so the
    // extensionless URLs GitHub Pages serves (/school) stay exactly as they are.
    eleventyConfig.addGlobalData("permalink", () => data => `${data.page.filePathStem}.html`);

    // Copyright year in the footer
    eleventyConfig.addGlobalData("year", () => new Date().getFullYear());

    return {
        // Pages are .html files that use Nunjucks tags ({% extends %}, {% block %})
        htmlTemplateEngine: "njk",
        dir: {
            input: "src",
            output: "_site"
        }
    };
}
