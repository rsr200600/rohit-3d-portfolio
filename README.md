# Rohit Singh Rawat - Design Tells Stories

This is a standalone, buildless portfolio website. No ChatGPT Sites hosting,
package manager, framework or external JavaScript dependency is required.

## Run locally
1. Extract the ZIP.
2. Open index.html in a browser, or open the extracted folder in VS Code and
   use a local static server (for example, the Live Server extension).
3. To use Python's local server instead, run:
   python -m http.server 8000
   and open http://localhost:8000

## Deploy independently
Upload the extracted folder contents to any static host. Make sure index.html
is in the hosting root and retain the assets folder structure. No build
command is necessary.

## Customize
- index.html: biography, education, achievements, services, links, and SEO.
  Add your own domain to the canonical and social sharing URL tags when live.
- style.css: colours, spacing, responsive breakpoints and animations.
- projects.js: change gallery titles, images and descriptions; replace the
  illustrative concepts with your real design work.
- script.js: navigation, reveal animations, gallery, stars, cursor, audio,
  and contact form.
- terrain.js: interactive 3D mountain mesh (WebGL with Canvas fallback).
- assets/: original concept artwork and portfolio CV; replace with your own
  avatar, project images and CV as desired.

The contact form validates information and prepares a mailto email draft.
It does not send email automatically. Integrate a secure form service or
backend if you want automatic delivery. Ambient music is opt-in.
