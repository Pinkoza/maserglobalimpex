# Maser Global Impex

Static website for Maser Global Impex: food, cable, chemicals and commodities trade. Vancouver, BC, Canada.

No build step. Netlify serves the folder as it is.

| Path | What it is |
|---|---|
| `index.html` | Home |
| `food/`, `cables/`, `products/` | Product pages |
| `about/`, `services/`, `markets/`, `faq/`, `contact/`, `privacy/` | Company pages |
| `thanks/`, `404.html` | Shown after a form is sent without JavaScript, and for missing pages |
| `style.css`, `app.js`, `globe.js` | Shared styles, forms and tracking, home page globe |
| `sitemap.xml`, `robots.txt` | For search engines. Add new pages to the sitemap |

The header and footer are repeated in every page, so change them in each file.

## Forms

The three forms (`quote-request`, `jaggery-inquiry`, `cable-inquiry`) use Netlify Forms.

1. In Netlify, open Forms and enable form detection **before** deploying.
2. Add a form notification to the inbox that should receive inquiries, and confirm the address if asked.
3. After each deploy that changes a form, send a test and check that it arrives.

They work only on Netlify, not on GitHub Pages.

## Settings

- WhatsApp number used by the scripts: `WA_NUMBER` at the top of `app.js`. The phone number and WhatsApp links are also written in each page.
- Google Analytics: put the ID in `GA_ID` at the top of `app.js`. Tracking is off while it is empty.
