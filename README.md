# Ariel Tabak — Portfolio

Personal engineering portfolio at https://arieltabak.ca, served with GitHub Pages.

Plain HTML + CSS, no build step.

| Page | Contents |
|---|---|
| `index.html` | Home: intro, featured work, about, contact |
| `projects.html` | All projects: Personal projects, Academic research, Student teams & coursework |
| `notes.html` | Freeform posts: thoughts, reviews, experiments |
| `work.html`, `research.html`, `clubs-coursework.html` | Redirects to `projects.html` (kept so old links work) |

- `projects/*.html` — one page per project
- `notes/_template.html` — copy this to start a new post
- CO2 monitor series: `notes/co2-monitor-with-ai.html` is the main post and `notes/ai-*.html` are its sub-posts. Each page ends with the series list, so a new sub-post must be added to that list on every page in the series
- `assets/style.css` — all styling; `assets/lightbox.js` — tap-to-enlarge viewer
- `images/projects/` — project photos, figures and clips
- `Ariel_Tabak_Resume.pdf` — public résumé (no phone number)

After changing CSS/JS, bump the `?v=` number in the HTML links so browsers fetch the new copy.

## Search and tags

- The search button in the header (or the `/` key) searches the cards on `projects.html` and the rows on `notes.html`: titles, summaries and tags. Anything listed on those two pages is searchable automatically.
- Every tag is clickable and opens `projects.html?tag=<tag>`, which shows only matching projects. "FEA" also matches "FEA (ABAQUS)", "Structural FEA" and so on.
- Each card on `projects.html` has a `data-tags="A|B|C"` attribute with the project's full tag list. When you change a project page's tags, update its card's `data-tags` to match.
