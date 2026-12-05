# Paul J’s website — Engineering review

4 December 2026 · Repository revision `fb88938`

## Assessment

The portfolio has a suitable technical foundation. It uses static HTML, CSS and JavaScript, so it can run on GitHub Pages without a framework, database or build step. The main visitor path worked in a local Firefox check. The biggest gaps are public-domain reachability, unfinished case studies and an enquiry form that relies on an installed email client.

## Findings and priorities

| Priority | Finding | Recommended action |
| --- | --- | --- |
| P0 | **Public availability.** The browser returned `ERR_NAME_NOT_RESOLVED` for `nsubugajp.com` during this review. The repository includes a GitHub Pages deployment workflow, but I could not confirm its public deployment. | Check the latest Pages deployment and the domain’s DNS setup. Verify that the intended public URL loads over HTTPS from an independent connection. If GitHub Pages is serving the site, verify the custom domain is configured there too. |
| P1 | **Incomplete portfolio content.** Fourteen of the sixteen Work cards lead to pages explicitly marked “Case study in progress.” Several repeat the same names and cover art. Body & Soil and 27 Guns Pop Beer have dedicated project content. | Feature the two developed case studies and any other finished work. Give new case studies a unique title and cover, then explain the brief, your role, design decisions and outcomes where documented. |
| P1 | **Enquiry reliability.** The Contact page has a “Send it.” button, but its form uses a `mailto:` action. It delegates the draft to the visitor’s email app, and the website has no delivery confirmation. | Keep the postcard design. Connect the form to a hosted endpoint with validation, spam controls and clear success and error states. If keeping email-only contact, label the action “Open email draft” and keep the address easy to copy. |
| P2 | **Media and rendering cost.** The assets directory occupies about 29 MB on disk. That is the whole asset library, not a single-page download. Work has 19 image elements with no lazy-loading hints, and the shared glyph script is about 89 KB before compression and creates 8,000 base spans plus edge-fill nodes. These are performance risks identified in source. | Measure real transfers and rendering on Work and Idea Box with mobile throttling. Keep the first visible project images eager and defer the rest. Test rendering the glyph field as a static background with a smaller interactive layer. |
| P2 | **Accessibility and browser coverage.** The code includes named controls, keyboard navigation for the gallery and cube, and reduced-motion handling. Idea Box has no top-level heading in its markup. The existing browser test is tied to a Windows Chrome path, and the deployment workflow does not run it. | Give Idea Box a descriptive main heading. Verify keyboard focus, dialog dismissal and focus return, contrast in both themes, and touch navigation. Run the core journey in Firefox and Chromium in CI, and check Safari on mobile. |
| P2 | **Search and link previews.** All 22 top-level HTML pages have page titles, but none has a meta description. The checkout has no Open Graph tags, canonical links or sitemap. | Once the public URL is confirmed, add distinct titles and descriptions, social preview images and canonical URLs for finished pages. Generate a sitemap for the pages intended for indexing. |
| P3 | **Maintenance.** Navigation markup is repeated across pages, while the README describes Mozilla fonts and several active pages request Geist. The Pages workflow packages the repository root. | Update the README to reflect the current site. Use shared build-time templates if header or project changes become frequent. Publish a directory containing only the public pages and assets, and run local-path checks before deployment. |

## Verification and limits

- Reviewed all 22 top-level HTML pages. Checked 413 local HTML references in `href`, `src` and `poster` attributes, including internal anchors. Each resolved in the checkout. This check did not cover external URLs or references constructed at runtime.
- All seven top-level JavaScript files passed `node --check`. This verifies syntax.
- In desktop Firefox, verified that the local homepage rendered the Kampala clock, that the menu opened, and that the Home → Work → Body & Soil navigation reached the case study. This was a local file preview. The environment blocked the local HTTP server from binding.
- Chrome and Safari parity, physical mobile layouts, live HTTPS, email delivery and measured page-speed metrics remain unverified. No site files were modified.

## Recommended release order

1. Confirm the public URL and HTTPS.
2. Limit Work to ready projects and make the enquiry action reliable.
3. Measure and improve gallery and background performance, then test keyboard and touch use across browsers.
4. Add search and social metadata and run the smoke checks before deployment.

## Source locations

- Gallery and project content — `work.html`, `work-gallery.js`, `body-and-soil.html`, `27-guns-pop-beer.html` and the numbered project pages.
- Contact and decorative effects — `contact.html`, `contact-music.js`, `about-background.js`, `about-interaction.js` and `idea-box.html`.
- Deployment and testing — `.github/workflows/pages.yml`, `verify-site.ps1` and `README.md`.
