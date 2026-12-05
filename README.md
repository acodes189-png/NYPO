# FindBack — Virtual Lost & Found Board

A static, login-free community Lost & Found web application built for schools and residential colonies using plain **HTML**, **CSS**, and **vanilla JavaScript** — no build tools, frameworks, or backend server required.

## Project Structure

- `index.html` — Semantic page structure, board layout, modals, and slide-over messages drawer.
- `style.css` — High-contrast dark-mode responsive styles (mobile `375px` to desktop) using a green, blue, red, yellow, and black palette (Lost `#FACC15`, Found `#22C55E`, Reunited `#15803D`, Smart Match & Brand `#2563EB`, Alerts/Reset `#DC2626`, Dark Surfaces `#050608`/`#0D1117`).
- `script.js` — Client-side state, `localStorage` persistence, compressed photo thumbnails, smart auto-match scoring, private claim threads, and demo seed data.

## Getting Started

1. Clone or download this repository.
2. Open `index.html` directly in any modern web browser.

No `npm install` or server setup is needed.

## Core Features

- **Header & Live Stats:** Displays live counts for **Active Lost**, **Active Found**, and **Items Returned**, along with **+ Report Lost / Found Item**, **My Claims & Messages** (with active thread badge), and **Reset Demo Data**.
- **Report Lost / Found Items:** Toggle between **Lost** and **Found**, enter item details, optionally upload an image (auto-resized and compressed via `FileReader` + `<canvas>`), or fall back to category SVG icons. Posting generates a **4-digit Poster Secret PIN** and remembers your browser via `device_id` in `localStorage`.
- **Browse, Filter & Search:** Filter by **All Active**, **Lost Only**, **Found Only**, or toggle the **Returned Archive**, filter by category, and search in real time across item names, locations, descriptions, and categories.
- **Smart Auto-Suggest Matches:** Automatically pairs active Lost and Found items using keyword/token overlap, color consistency, matching category, and location/zone similarity. Matching items show a **Possible Match Found!** badge and a side-by-side **Compare Match** modal.
- **Privacy-First Claim Threads:** Never collects or displays phone numbers or emails. Click **This is Mine** (on Found items) or **I Found This** (on Lost items) to submit a verification detail and chat in real time within `localStorage`-persisted threads accessible from **My Claims & Messages**.
- **Mark as Returned & Archive:** Posters (auto-verified via `device_id` or by entering the 4-digit Poster PIN) can mark an item as returned, moving it to the **Returned Archive** with a **Reunited** badge.
- **Pre-Loaded Demo Data:** First load seeds 6 realistic school and colony items, including a matching Lost/Found water bottle pair (`Blue Insulated Water Bottle` and `Blue Steel Bottle with Space Sticker`). Pre-loaded demo items display their test PINs inside the PIN prompts so all flows can be tested immediately.
