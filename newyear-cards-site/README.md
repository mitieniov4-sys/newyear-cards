# New Year Cards

## Pages
- Editor: `editor.html?id=artem`
- Published card: `card.html?id=artem`

Use a unique lowercase ID for each participant (letters, numbers, hyphens; 2–30 characters).

## Publish
Upload all files to the root of the `main` branch of the GitHub repository and enable GitHub Pages from `main` / root.

The Apps Script web app URL is configured in `editor.js` and `card.js`.

The editor runs Python in the browser with Pyodide. It extracts a limited set of drawing settings and stores that JSON in the existing Apps Script `Code` column. The separate card page reads the settings and draws the animated card.

## Student Python variables
- `message`
- `tree_color`
- `star_color`
- `snow_count`
- `ornament_colors`

Do not put personal information in public URLs. This is a classroom prototype, not a hardened public service.
