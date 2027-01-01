# Islamic Community Center of Orange County

The website for [iccoc.net](https://iccoc.net). It is a static site built with
[Eleventy](https://www.11ty.dev/) and hosted on GitHub Pages.

## Working on the site

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install     # once, to install Eleventy
npm start       # preview at http://localhost:8080, rebuilds as you edit
npm test        # check Pacific dates, time display, and calendar validation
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
| `assets/` | Shared styles, navigation, donation funds, and the prayer schedule and display scripts. Copied as-is. |
| `src/_data/` | Eleventy data for Nisab prices and the 99 Names of Allah. |
| `media/` | Images. Copied as-is. |
| `eleventy.config.js` | Build settings. |

Each page is written to a flat file (`src/school.html` becomes `_site/school.html`),
which GitHub Pages serves at `/school`. Link to pages without the `.html`.

## Prayer times and Islamic information

The Pages workflow runs at 10:17 UTC daily, on pushes to `master`, and on manual
runs. It runs `npm run refresh` before building. The refresh step alone receives
the `ISLAMIC_API_KEY` repository secret. After replacing the key in GitHub Actions,
run **Deploy to GitHub Pages** manually to verify the new key.

The refresh requests the current and next Pacific calendar months from IslamicAPI
using ICCOC's coordinates and the ISNA and Shafi settings in `scripts/refresh-data.js`.
It validates both months before writing `assets/prayer-times.json`. A failed calendar
refresh stops deployment, leaving the previous site and schedule online. The workflow
publishes the generated files directly and makes no daily commits.

On the Pacific clock change dates, the refresh checks for a one-day delay in the
provider's daylight saving adjustment. It shifts that day's schedule only when
all five prayers show the expected hour change the following day. Inconsistent
shifts stop the refresh for review.

Both pages select the date in `America/Los_Angeles`, including daylight saving
changes. Browsers keep a local copy for outages and only show times matching
the current Pacific date. With no matching entry, the page retries each minute.

Eleventy renders Nisab prices with their source date and the 99 Names from
IslamicAPI snapshots. The refresh updates Nisab daily, falling back to the dated
snapshot if pricing is unavailable. The names are static.

Local builds use the checked-in snapshots. To update them, set `ISLAMIC_API_KEY`
in your shell environment and run `npm run refresh` before building. Keep keys
out of `assets/`, templates, and source control.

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
