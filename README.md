# Islamic Community Center of Orange County

The website for [iccoc.net](https://iccoc.net). It is a static site built with
[Eleventy](https://www.11ty.dev/) and hosted on GitHub Pages.

## Working on the site

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install     # once, to install Eleventy
npm start       # preview at http://localhost:8080, rebuilds as you edit
npm run build   # build the finished site into _site/
```

Pushing to `master` builds and publishes the site automatically
(`.github/workflows/deploy.yml`). `_site/` is generated; never edit or commit it.

## Where things live

| Path | What it is |
| --- | --- |
| `src/*.html` | One file per page. Only that page's own content. |
| `src/_includes/base.html` | The shared page shell: `<head>`, fonts, Tailwind. |
| `src/_includes/header.html`, `footer.html` | The header/navigation and footer shown on every page. Edit these once and every page updates. |
| `assets/` | Shared `site.css` and `site.js` (Tailwind theme, mobile menu, donation funds, prayer-times API). Copied as-is. |
| `media/` | Images. Copied as-is. |
| `eleventy.config.js` | Build settings. |

Each page is written to a flat file (`src/school.html` becomes `_site/school.html`),
which GitHub Pages serves at `/school`. Link to pages without the `.html`.

## Adding a page

Create `src/my-page.html`; it will be published at `/my-page`:

```html
---
title: "My Page - ICCOC"
---
{% extends "base.html" %}

{% block content %}
<main class="flex-1">
    <!-- page content -->
</main>
{% endblock %}
```

Then add a link to it in `src/_includes/header.html` and/or `footer.html` if it should be in the navigation.

Optional extras:

- **Page-specific CSS or JavaScript** goes in the `head` and `scripts` blocks. Wrap them in
  `{% raw %}` so the template engine leaves the code alone (see `src/index.html`):

  ```html
  {% block head %}{% raw %}
  <style> /* ... */ </style>
  {% endraw %}{% endblock %}

  {% block scripts %}{% raw %}
  <script> // ... </script>
  {% endraw %}{% endblock %}
  ```

- **Different classes on `<body>` or the page wrapper**: set `bodyClass`, `wrapperClass` or
  `innerWrapperClass` in the front matter (see `src/donate.html`).

In page content, `{{`, `{%` and `{#` are template syntax. If you ever need them literally,
wrap that part in `{% raw %}...{% endraw %}`.
