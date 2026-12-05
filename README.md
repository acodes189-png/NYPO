# FindBack — Virtual Lost & Found Board

A static, login-free community Lost & Found web application built for schools and residential colonies using plain **HTML**, **CSS**, and **vanilla JavaScript** — no build tools, frameworks, or backend server required.

## Project Structure

- `index.html` — Semantic board layout, brand logo & favicon SVG, controls toolbar, 5 modals (Post, Compare Match, Claim Thread, Mark Returned, Printable Poster), and the slide-over Claims & Messages drawer.
- `style.css` — Responsive dark-first & light-mode stylesheet (`375px` mobile to desktop) harmonized with the FindBack logo (Emerald `#0FA971` / `#0A6B5C`, Warm Amber `#F59E0B`, Dark Surfaces `#050608` / `#111622`, White Light Header `#FFFFFF`, Alert Red `#DC2626`) plus dedicated `@media print` flyer isolation.
- `script.js` — Client-side state store, `localStorage` persistence, `<canvas>` photo compression, Smart Auto-Match engine, privacy-first claim threads, ISO/IEC 18004 QR code SVG generator, and demo seed data.

## Getting Started

1. Clone or download this repository.
2. Open `index.html` directly in any modern web browser (or serve statically over HTTP).

No `npm install`, build step, or backend server is needed.

---

## System Architecture

FindBack is architected as a **zero-backend, single-page client application** with unidirectional state rendering, deterministic browser-local persistence, and self-contained media/QR processing. By design, all runtime assets reside directly in the root folder with no bundler or server directories.

### Folder & File Layout

```text
NYPO/                        # Root workspace (flat static deployment; no nested build/server folders)
├── index.html               # App shell, header, board controls, 5 modals, Claims drawer, brand SVGs
├── style.css                # Dark/Light CSS tokens, responsive layouts (375px–desktop), @media print rules
├── script.js                # State store, localStorage sync, auto-match, photo compressor, QR SVG, threads
├── README.md                # Project documentation & system architecture
└── .git/                    # Git version-control metadata
```

```mermaid
flowchart TD
    subgraph RootFolder["Root Folder (NYPO/)"]
        HTML["index.html (DOM Shell & Modals)"]
        CSS["style.css (Dark/Light Tokens & Print CSS)"]
        JS["script.js (App Logic & Engines)"]
    end

    UI["Presentation Layer (HTML + CSS)"]
    Events["Event Router & Modal/Drawer Controller (bindEvents)"]
    State["In-Memory State Store (state & dom refs)"]
    Render["Reactive DOM Renderer (renderAll)"]

    subgraph Engines["Client-Side Processing Engines (script.js)"]
        Match["Smart Auto-Match Engine (computeAutoMatches / scorePair)"]
        ImageProc["Canvas Image Compressor (compressImageFile)"]
        QRGen["ISO 18004 QR SVG Generator (generateQrMatrix)"]
        Auth["Device & 4-Digit PIN Verification (isOwnerOf)"]
    end

    subgraph Storage["Browser localStorage Persistence"]
        ItemsDB["findback_items_v1 (Lost, Found & Returned Items)"]
        ThreadsDB["findback_threads_v1 (Private Claim Messages)"]
        DeviceDB["findback_device_id_v1 (Anonymous Browser ID)"]
        ThemeDB["findback_theme_v1 (dark / light Preference)"]
    end

    HTML --> UI
    CSS --> UI
    JS --> Events
    UI -->|User Actions| Events
    Events -->|Mutate State| State
    Events --> ImageProc
    Events --> Auth
    Events --> QRGen
    State --> Match
    Match --> Render
    State --> Render
    Render -->|Escaped HTML + SVG| UI
    State <-->|JSON Sync| ItemsDB
    State <-->|JSON Sync| ThreadsDB
    Auth <--> DeviceDB
    UI <-->|data-theme| ThemeDB
```

### 1. Data Model (`localStorage`)

| Storage Key | Purpose | Shape |
| :--- | :--- | :--- |
| `findback_items_v1` | Active & returned board listings | Array of `{ id, type, name, category, location, when, description, photoDataUrl, pin, deviceId, status, createdAt, returnedAt }` |
| `findback_threads_v1` | Private verification & chat threads | Array of `{ id, itemId, claimantDeviceId, verificationDetail, updatedAt, messages: [{ id, senderRole, text, timestamp }] }` |
| `findback_device_id_v1` | Anonymous browser identity | String (`dev_<random><timestamp>`) |
| `findback_theme_v1` | UI theme preference | `'dark'` (default) or `'light'` |

### 2. Core Subsystems

- **Smart Auto-Match Engine (`tokenize`, `locationZoneMatch`, `scorePair`, `computeAutoMatches`):**
  - Compares every active `lost` item against every active `found` item.
  - Normalizes tokens (synonyms such as `insulated`/`stainless` → `steel`, `thermos` → `bottle`, `laboratory` → `lab`, simple plural stripping, and stop-word filtering).
  - Weights non-color title keyword overlap, description keyword overlap, matching category (`+25`), title/description color consistency (`+14` match, `-25` conflict), and location/zone similarity (`locationZoneMatch` comparing only `location` fields while excluding generic words like `floor` and `table`).
  - Blocks cross-category false positives unless titles share a core non-color noun and enforces minimum confidence thresholds (`48` same-category, `60` cross-category).
- **Privacy-First Verification & Claim Threads (`isOwnerOf`, `openThreadModal`, `openReturnModal`):**
  - Never collects or exposes email addresses or phone numbers.
  - Each newly posted item generates a random 4-digit **Poster Secret PIN** and binds the poster's `device_id`.
  - Returning an item auto-verifies via `device_id` on the original browser or via 4-digit PIN entry on any other device. Pre-loaded demo items (`seed-*`) surface test PIN hints inside verification prompts for evaluation.
  - All user-supplied strings pass through `escapeHtml()` before DOM insertion to prevent XSS.
- **Client-Side Media & Printable Poster Pipeline (`compressImageFile`, `generateQrMatrix`, `openPosterModal`):**
  - Uploaded photos are read via `FileReader`, scaled proportionally to a maximum dimension of `480px` on an offscreen `<canvas>`, and stored as compact JPEG Data URLs (`quality = 0.72`).
  - Active Lost cards expose **Print / Share Poster**, rendering a high-contrast white flyer (`.poster-sheet`) with an embedded, dependency-free **ISO/IEC 18004 Byte-mode QR Code SVG** (Versions 1–9, Reed-Solomon EC Level L, 8-mask penalty optimization) linking back to the board URL. `@media print` isolates `.poster-sheet` so only the flyer prints.
- **Theming & Responsive Layout (`applyTheme`, `style.css`):**
  - CSS custom properties under `:root` (dark mode default) and `:root[data-theme="light"]` (white header, light surfaces) share one semantic palette, scaling from 3-column desktop grids (`1260px` max container) down to 1-column `375px` mobile layouts.

---

## Core Features

- **Header & Live Stats:** Live counters for **Active Lost**, **Active Found**, and **Items Returned**, plus **Report Lost / Found Item**, **My Claims & Messages** (with active thread count badge), **Light / Dark** theme toggle, and **Reset Demo Data**.
- **Report Lost / Found Items:** Toggle between **Lost** and **Found**, upload an optional compressed photo (or use category SVG fallbacks), and receive a **4-digit Poster Secret PIN**.
- **Browse, Filter & Search:** Filter by **All Active**, **Lost Only**, **Found Only**, or **Returned Archive**, narrow by category, and search in real time across names, locations, descriptions, and categories.
- **Smart Auto-Suggest Matches:** Displays matched Lost & Found pairs below the board, marks matching cards with **Possible Match Found!**, and opens a side-by-side **Compare Match** modal.
- **Printable Lost Item Poster:** Generates a clean print-ready flyer with item photo/icon, details, and a scannable QR code on Lost cards.
- **Pre-Loaded Demo Data:** Seeds 6 realistic school and colony items on first load, including a matching Lost/Found water bottle pair (`Blue Insulated Water Bottle` and `Blue Steel Bottle with Space Sticker`).
