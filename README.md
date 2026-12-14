# Portfolio

Static site + one serverless function (`api/chat.js`). No build step.
**Everything you edit lives in `content.json`.**

## Preview locally
    node dev.js        ->  http://localhost:3000

## Deploy
    npx vercel --prod
or push to GitHub and import the repo at vercel.com/new.

## Edit your content (content.json)

Top-level fields: `name`, `role`, `badge`, `tagline`, `location`, `email`, `availability`,
`links`, `education`, `highlights` (the 4 tiles under the hero), `heroChips` (the 2 floating
cards), `marquee` (the scrolling skills strip).

### Sections = the `sections` list
The page, the top menu, the side index (00, 01, 02...), the section numbers and the chatbot's
knowledge are all built from this one list, in order.

| Action | How |
|---|---|
| Hide a section | set `"enabled": false` |
| Remove a section | delete its block |
| Reorder | move its block up or down |
| Add a section | copy a block of the same `type`, give it a new unique `id`, edit the content |
| Keep it out of the top menu | add `"nav": false` |
| Shorter menu label | add `"navLabel": "Work"` |

Section `type` decides the layout and which fields it reads:

| type | layout | fields |
|---|---|---|
| `projects` | big featured first card + grid | `items: [{title, desc, tags[], link, tint}]` |
| `cards` | grid of small cards (achievements, certificates, awards) | `items: [{title, detail, meta, tint}]` |
| `text` | large paragraphs | `paragraphs: [..]` |
| `skills` | grouped chips | `groups: [{group, items[]}]` |
| `timeline` | vertical timeline (experience, education, clubs) | `items: [{role, company, period, points[]}]` |
| `roadmap` | winding road with detailed stop cards | `intro`, `items: [{when, kind, title, text, stats[], points[], tags[], stories[], link, tint, current, upcoming}]` (`stories` buttons open a card's detail view: `{label, section, index}`) |
| `stats` | big count-up numbers | `items: [{value (number), label, sub, suffix}]` |
| `resume` | resume card + PDF viewer | **Off by default on purpose** (the resume is not published). PDFs are blocked from deploys by `.gitignore` / `.vercelignore` |
| `contact` | closing call to action | none (uses `email`, `links`, `location`) |

Every section also takes `id`, `kicker` (small label), `title` and `enabled`.
`tint` can be `lavender`, `peach`, `mint`, `sky` or `rose` (optional, auto-cycled if omitted).

Example: a second projects-style list, e.g. open source work
    {
      "id": "opensource", "type": "cards", "enabled": true,
      "kicker": "Community", "title": "Open source",
      "items": [{ "title": "GSSoC 2025", "detail": "Contributor", "meta": "2025", "tint": "mint" }]
    }

### Detail view for `cards` (the "View journey" sheet)
Give any card item a `details` block and it becomes clickable, opening a full-screen sheet.
Every field is optional. Cards without `details` stay plain.

    "details": {
      "role": "Team Lead",
      "result": "Top 5 among 1000+ teams",
      "stats":   [{ "value": "Top 5", "label": "Among 1000+ teams" }],
      "summary": ["Paragraph one.", "Paragraph two."],
      "journey": [{ "when": "Feb 2026", "text": "What happened at this step." }],
      "highlights": ["Key contribution"],
      "tags": ["React", "WebRTC"],
      "link": { "label": "View on GitHub", "url": "https://..." }
    }

The chatbot reads `details` too, so adding more here makes its answers richer.
Share a direct link to a story with `yoursite.com/#story=achievements-0` (section id + card number from 0).

### Files
- Resume: not published. To share it later, set the `resume` section to `"enabled": true`, add `resume.pdf`, and remove `*.pdf` from `.gitignore` / `.vercelignore`
- `photo.jpg` – optional profile photo for the hero card (also .png/.jpeg/.webp)

## AI bot (Groq)
The bot answers only from content.json (resume + projects) and blocks abusive or sexual language.
- Local: put `GROQ_API_KEY=...` in `.env.local` (git-ignored). dev.js loads it.
- Vercel: Project > Settings > Environment Variables > add `GROQ_API_KEY`, then redeploy.
- Optional: `GROQ_MODEL` (default `openai/gpt-oss-120b`). Free tier is ~8000 tokens/min, so a few questions per minute.
- Fallbacks: `ANTHROPIC_API_KEY` (Claude), or keyword matching if no key is set or the API is rate-limited.

### Project links
Each project in the projects section accepts: `link` (code repo), `demo` (live site), `video` (demo video) and `image` (screenshot path, e.g. `shots/nagarvaani.png`). Only the fields you add are shown. With no resume section, the hero Resume button becomes a **Request resume** email link.
