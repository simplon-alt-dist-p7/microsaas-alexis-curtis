```markdown
# Design System Strategy: The Analog Modernist

## 1. Overview & Creative North Star
**Creative North Star: "The Precision Archive"**

This design system is a dialogue between the industrial restraint of Dieter Rams and the provocative, structural editorialism of Peter Saville. We are moving beyond a simple "web app" aesthetic to create a digital artifact that feels as tactile and intentional as a physical J-card. 

To break the "template" look, we leverage **Intentional Asymmetry**. In this system, whitespace is not "empty"—it is a structural element. We favor oversized margins, left-aligned typography that "hangs" off a rigid 8px baseline, and technical metadata that grounds the high-contrast aesthetic. This is a system of quiet authority: every pixel must feel like it was placed by a Swiss watchmaker who moonlights as a record label art director.

---

## 2. Colors: Tonal Architecture
Our palette mimics the materiality of high-grade paper stock and industrial plastics.

*   **Surface Hierarchy:** 
    *   `background` (#f9f9f6): The "Paper" base. 
    *   `surface-container-low` (#f4f4f1): Subtle separation for secondary functional zones.
    *   `surface-container-high` (#e8e8e5): For active utility areas.
*   **The Mustard & Vermilion Rule:** Use `primary` (#686000) and `secondary` (#b81211) sparingly. They are "functional alerts" and brand markers, not decorative elements. A mustard yellow period or a vermilion red record button should be the only high-chroma objects on the screen.
*   **The "No-Line" Rule:** While the brand allows for 1px borders, we prohibit them for general sectioning. Define boundaries through background shifts (e.g., a `surface-container-low` sidebar against a `background` workspace).
*   **Signature Textures:** For a premium editorial feel, use a 2% grain overlay on large `surface` areas to mimic the tactile quality of a matte-printed J-card.

---

## 3. Typography: Editorial Authority
Typography is the primary visual driver of the system. We treat text as architecture.

*   **Display & Headlines (Inter Tight, 700):** Use `display-lg` (3.5rem) for hero titles. Tight kerning is essential. It should feel massive, echoing Saville’s bold typography for Factory Records.
*   **Body (Inter, 400/500):** Optimized for legibility. 500 weight is used for instructional text; 400 for long-form tracklists or liner notes.
*   **Technical/Mono (JetBrains Mono):** This is our "Data Layer." Use it for timestamps, catalog numbers, and technical specs. It provides the "Ramsian" functional feel.
*   **Visual Hierarchy:** Pair a `display-sm` title with a `label-sm` technical string in mono. The contrast between the heavy sans-serif and the light monospace creates a bespoke, archival aesthetic.

---

## 4. Elevation & Depth: Tonal Layering
We reject "Material" shadows. Depth is achieved through the physical stacking of tones.

*   **The Layering Principle:** To lift a card, do not use a shadow. Instead, place a `surface-container-lowest` (#ffffff) card onto a `surface-container-low` (#f4f4f1) background. The contrast provides all the elevation required.
*   **The Ghost Border:** If a container requires definition against a similar tone, use the `outline-variant` token at 20% opacity. It should be barely perceptible—a "whisper" of a boundary.
*   **Glassmorphism:** For floating menus (like an "Add Track" overlay), use `surface` with an 85% opacity and a `backdrop-blur` of 12px. This maintains the "clean room" feel of the UI while allowing the underlying J-card colors to bleed through.

---

## 5. Components
### Buttons
*   **Primary:** Solid `primary-container` (#ffed00) with `on-primary-fixed` (#1f1c00) text. 0px radius.
*   **Secondary:** 1px border using `outline`. No fill. High-contrast hover state (background fills with `surface-dim`).
*   **Tertiary:** All-caps `label-md` using JetBrains Mono with a `secondary` (#b81211) underline.

### Inputs & Fields
*   **Text Inputs:** No boxes. Use a bottom-border only (1px `outline-variant`). On focus, the border transitions to `primary` (#686000). Labels are always `label-sm` and positioned above the input, never as placeholders.

### Lists & Tracklists
*   **The "Anti-Divider" Rule:** Never use horizontal lines to separate tracks. Use 16px of vertical whitespace. If separation is needed, use alternating background tints between `surface` and `surface-container-low`.

### J-Card Preview Card
*   A specialized component. It must utilize `surface-container-highest` as a frame. The "spine" of the card should be visually separated using a subtle shift to `surface-dim`.

---

## 6. Do’s and Don’ts

### Do:
*   **Embrace the Grid:** Everything must align to the 8px baseline. If a label is 2px off, the "Precision Archive" illusion is broken.
*   **Use Mono for Data:** Any number (track lengths, dates, BPM) must be in JetBrains Mono.
*   **Lowercase Wordmark:** The brand "curtis." is always lowercase. The yellow period is mandatory.

### Don't:
*   **No Rounded Corners:** `radius: 0px` across the entire system. Circles are for icons and radio buttons only; all containers are strictly rectangular.
*   **No Gradients:** Colors must be flat and architectural. The only exception is the aforementioned grain texture.
*   **No Standard Shadows:** If it looks like it’s "glowing" or "floating" via a drop-shadow, it is wrong. Use Tonal Layering.
*   **Avoid Symmetry:** Experiment with placing tracklists on the far right while the album title sits at the bottom left. Use the whitespace to create tension.

---

## 7. Iconography
Use **Lucide** icons. 
*   **Stroke Weight:** 1px (Thin).
*   **Corner Style:** Squared/Mitered where possible.
*   **Scaling:** Icons should never exceed 20px in a standard UI context; they should feel like delicate technical markings.```