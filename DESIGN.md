---
name: hylander.dev
description: Proof-first dark portfolio for a senior engineer. Plum and lavender, one lilac accent, the work shown working.
colors:
  plum: "oklch(0.17 0.035 290)"
  plum-2: "oklch(0.21 0.04 292)"
  plum-3: "oklch(0.27 0.045 295)"
  ink: "oklch(0.93 0.035 306)"
  muted: "oklch(0.72 0.04 302)"
  lilac: "oklch(0.83 0.107 306.71)"
  line: "oklch(0.34 0.05 298)"
typography:
  display:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.1rem + 3.2vw, 3.75rem)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  claim:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.625rem, 1.15rem + 1.5vw, 2.375rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  hero:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.4
  section:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.5
  body:
    fontFamily: "Familjen Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  meta:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "10px"
  lg: "12px"
  full: "9999px"
spacing:
  row: "14px"
  block: "32px"
  section: "96px"
  page-x: "48px"
  page: "72.5rem"
  measure: "44rem"
components:
  mark:
    backgroundColor: "{colors.lilac}"
    textColor: "{colors.plum}"
    rounded: "{rounded.full}"
    size: "32px"
  button-ghost:
    backgroundColor: "{colors.plum}"
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    padding: "4px 4px 4px 10px"
  button-ghost-hover:
    backgroundColor: "oklch(0.93 0.035 306 / 0.1)"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  kbd:
    backgroundColor: "{colors.plum-3}"
    textColor: "{colors.ink}"
    typography: "{typography.meta}"
    rounded: "{rounded.sm}"
    padding: "0 6px"
  chip:
    backgroundColor: "{colors.plum-2}"
    textColor: "{colors.ink}"
    typography: "{typography.meta}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  palette:
    backgroundColor: "oklch(0.27 0.045 295 / 0.72)"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    width: "34rem"
  palette-option-active:
    backgroundColor: "oklch(0.93 0.035 306 / 0.1)"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  toast:
    backgroundColor: "oklch(0.27 0.045 295 / 0.72)"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  glass:
    backgroundColor: "oklch(0.27 0.045 295 / 0.44)"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  glass-control:
    backgroundColor: "oklch(0.27 0.045 295 / 0.44)"
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    size: "36px"
  glass-control-hover:
    backgroundColor: "oklch(0.27 0.045 295 / 0.72)"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  glass-well:
    backgroundColor: "oklch(0.17 0.035 290 / 0.64)"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
---

# Design System: hylander.dev

## Overview

**North star: the proof is on the page.** A hiring manager sees what Simon has built before scrolling, and the work running as they scroll: one section per positioning pillar, each with its claim, its case studies and a live artifact beside them. It keeps the precision of rauno.me, paco.me and emilkowal.ski, at a larger scale. Every interactive piece enhances text that already reads on its own.

The scene: a hiring manager opens the link from LinkedIn in the evening, on a laptop, and gives it two minutes. Dark plum is calm at that hour and makes the single lilac accent carry the eye to what matters.

**Key characteristics:**

- The home page uses the full 72.5rem width in two columns from `md`. Articles (case studies, posts, `/cv`, 404) keep a centered 44rem column through the `reading` class.
- Full-width hairlines separate sections. Rows inside a section are hairline-separated too. The case study deck is the one place that uses cards.
- Two large sizes carry the hierarchy: Display for the hero and the contact prompt, Claim for section headings. Everything else stays at body size.
- Mono only for dates, metadata, keys and code.
- Motion is short and purposeful, and none of it gates content.

**Layout rhythm.** Sticky 64px top bar. Hero 64px (mobile) to 96px (desktop) below it, then 64px to the Shipping heatmap, and 64px (mobile) to 96px (desktop) from the heatmap to the first hairline. Sections 64px (mobile) to 96px (desktop) of padding on each side of their hairline. Page gutter 20px mobile, 32px from `sm`, 48px from `lg`.

**Home order.** Hero, then the case study deck, How I work with AI, Tools I build with, Ask when its key is set, Work, and the contact footer.

**Slots.** `src/components/slots.tsx` places the interactive pieces: the activity heatmap (between the hero and the work, off while `SHOW_HEATMAP` is false) and a per-case-study artifact (above the case study prose).

## Colors

Restrained strategy: tinted plum neutrals and one accent. The accent covers well under 10% of any screen.

### Primary

- **Plum** (`--plum`): page background.
- **Lilac** (`--lilac`): the only accent. The SH mark, the hero's accent phrase and primary button, the "Now" dot, the Treddy API node, the dot on the current job in Work, artifact fills, the metric on a case study, focus outlines, link hover, text selection.

### Neutral

- **Plum 2** (`--plum-2`): raised surfaces: the palette, the toast, stack chips, ghost button hover.
- **Plum 3** (`--plum-3`): pressed and track surfaces: the active palette option, `kbd`, inline code.
- **Ink** (`--ink`): primary text. 15.5:1 on plum.
- **Muted** (`--muted`): secondary text, section headings, metadata. 7.6:1 on plum, 6.1:1 on plum 3.
- **Line** (`--line`): hairlines and borders only. Never text.

### Named Rules

**The One Accent Rule.** Lilac marks one idea per view. In the hero that idea is the accent phrase and the button that acts on it. If two lilac ideas compete, one of them becomes ink.

**The Token-Only Rule.** `globals.css` resets Tailwind's palette (`--color-*: initial`), so only the seven tokens exist as color utilities. The Grok bot colors in `src/content/ai-workflow.ts`, the heatmap ramp and the ice blue and pink fringe on a lit glass edge are the only off-token colors.

**Print.** `@media print` remaps the tokens to white, black and grays, so `/cv` prints as a plain document.

## Typography

**Sans:** Familjen Grotesk (400 to 700), body and headings. A grotesk with some ink-trap character: precise without being cold.
**Mono:** Geist Mono (400, 500), only for dates, years, metadata, `kbd` and code.

Both load through `next/font/google` as `--font-familjen` and `--font-geist-mono`.

### Hierarchy

- **Display** (600, 36px to 60px fluid, line-height 1.04, -0.03em, `text-wrap: balance`): the hero headline and the contact prompt.
- **Claim** (600, 26px to 38px fluid, line-height 1.12, -0.025em): the case study deck heading, Tools I build with, the career heading and Ask.
- **Hero** (700, 26px mobile, 30px from `sm`, line-height 1.2, -0.02em, `text-wrap: balance`): page titles on articles.
- **Title** (600, 18px): `h2` inside case study prose, job headings on `/cv`.
- **Section** (500, 15px, muted, sentence case): "Stack". Never uppercase, never tracked.
- **Body** (400, 16px, 1.6; prose 1.7): paragraphs. Prose caps at 65ch.
- **Meta** (Geist Mono 400, 13px, tabular numbers): years, dates, chips, `kbd`.

### Named Rules

**The No-Eyebrow Rule.** Sections do not get kicker labels above their headings. A pillar heading carries its label inline: the pillar name in ink, then the claim in muted, in one `h2`.

## Elevation

Two materials: flat and glass. A flat surface sits on the page. Its depth comes from three plum steps (plum, plum 2, plum 3) and 1px `line` borders, with no drop shadows, gradients or blur. A glass surface floats above the page: it tints and blurs what is behind it, carries a soft shadow and has a lit edge (see Glass). The palette's backdrop is plum at 75% opacity, with no blur. The home page sky is painted in the same three plum steps.

### Named Rules

**The Flat Rule.** If a flat surface needs to stand out, raise it one plum step or give it a hairline. Never a shadow.

**The Glass Rule.** Use glass for a surface that floats: a card, a panel, a popover, or a control that sits over the sky or over other content. Keep flat what the reader reads at length: prose and article pages. Build glass from the `.glass` primitives, never from one-off blur, gradient or shadow utilities.

**The One Pane Rule.** No glass on glass. Inside a pane, use a well for a darker ground and ink at 10% to 15% for hairlines and outline buttons.

## Components

### Buttons

- **Primary** ("See the work"): lilac fill, plum text, 500, `rounded-md`, 10px by 16px. Hover brightens. One per page.
- **Glass control** ("Get in touch", "Full CV", the deck's ← →, the Ask suggestions): `.glass .glass-control`, `rounded-md`, or `rounded-sm` for a chip. Hover lifts the fill. The secondary button over the sky or over content.
- **Outline** (inside a pane): a 1px border of ink at 15%, ink 500, `rounded-md`. Hover fills ink at 10%.
- **Ghost** (top bar links, "Jump to ⌘K"): muted text, no border, `rounded-md`. Hover fills ink at 10% and turns the text ink.
- **Small outline** ("Copy" in the footer): 1px line border, mono 13px, `rounded-sm`. Hover turns border and text lilac.
- Controls that need JavaScript carry `data-requires-js` and are hidden by a `<noscript>` rule.

### Chips

- **Stack chip:** plum 2 fill, 1px line border, Geist Mono 13px, `rounded-sm`. Static list items.

### Cards / Containers

Lists are rows divided by hairlines. A card is a pane of glass (see Glass). The case study deck has the only cards today. The other glass surfaces on the home page are the top bar, the Shipping heatmap, the How I work with AI panel, the tools mosaic, the Work mosaic, the palette, the case study dialog and the toast. The flat bounded surface is the artifact panel on a case study page (plum 2, no border, `rounded-lg`, 20px to 24px padding).

### Inputs / Fields

- **Palette input:** transparent, no border, a hairline below, 16px, muted placeholder. The open dialog carries focus, so the input has no outline of its own.

### Navigation

- **Top bar:** sticky, 64px, a glass bar (`.glass .glass-bar`): plum at 72% over the blur, with no rim or shadow, so the page blurs as it scrolls under it. The SH mark (32px lilac circle, plum 11px semibold text, brightens on hover) links home on the left. On the right: Work, CV and Contact as ghost links, then "Jump to ⌘K", which opens the palette. Work and CV hide below `sm`; the key hint hides below `sm` and reads "Ctrl K" off Apple platforms.
- **Contact footer** (every page, `#contact`): the contact prompt in Display, the email as a `mailto:` link with a Copy button (toast confirms), then the location and GitHub, LinkedIn and X in muted.
- **Focus:** every focusable element shows a 2px lilac outline, offset 2px.

### Command palette (signature)

A native modal `<dialog>` (focus trap, Escape, focus restore), drawn as a pane of glass over the plum 75% backdrop. A combobox input over a grouped listbox: Actions, Pages, Projects, Elsewhere. Arrow keys move, Enter runs, a click outside closes. Commands come from `src/lib/commands.ts`, which reads the content modules.

### Partner graph (signature)

The Treddy artifact. A 16:10 box with the lilac "Treddy API" pill in the center and the partners from `src/content/partners.ts` on an ellipse around it (plum 3 rounded rects, Geist Mono 12px muted labels), joined by 1px line edges. Labels are HTML over an SVG of edges, so they keep their size at any width. Hovering or focusing a partner turns its border and edge lilac and names its role in the caption below. While on screen, a lilac dot travels a random edge every 700ms (`cubic-bezier(.45, 0, .2, 1)`, 1.1s), out as a request or back as a webhook, paused when the tab is hidden and absent under reduced motion. Each partner's role is also in visually hidden text.

### Work

The home page's career section, `src/components/career-timeline.tsx` and `career-mosaic.tsx`, with layouts in `careerMosaic` in `src/content/career.ts`. A "Work" Claim heading with a "Full CV" glass control, above a mosaic: one rectangle, the full width of the page, cut into one glass shard per job, oldest first. Each shard links to the job's entry on `/cv` and holds the years (mono, with the lilac dot on the current job), the company (500) and the role (muted 14px), placed where the shard is widest near its top.

- **Cut.** `grow()` in `src/lib/mosaic.ts` cuts the rectangle around one seed per job: a shard holds the points closer to its seed than to any other, and a seed's weight pushes its seams out. Skoglit's six years give it the most weight. There are three layouts: a column with slanted seams below `sm`, a diamond of five from `sm`, and two rows that zigzag from the top left to the top right from `lg`.
- **Open.** Hovering or focusing a shard opens it. Its seed gains weight, its seams slide out and its neighbours give way, and the job's first CV highlight (the summary for the current job) fades in when the shard has room for it. The shard lifts its fill to plum 3 at 64% and leans up to 4° toward the pointer. `growMosaic()` in `src/lib/grow-mosaic.ts` runs this without React. Under reduced motion the shard opens at once.
- **Focus.** A 3px lilac band round the shard, in the gap.
- **Without JavaScript** the server's layouts show, and the links still go to `/cv`.

### Artifacts

A `rounded-lg` panel with a small header (title in ink 500, hint in mono muted), one per case study: the Treddy partner graph, the route-level canary split (range input and a caption on what moves the traffic), before and after review-time bars with an "AI pre-review" switch, and the RAG pipeline chips with Replay. On a case study page the panel is plum 2. In the case study dialog it is a glass well. Controls carry `data-requires-js`; the server-rendered state reads without them.

### Case study deck (signature)

The first section under `#work`, from `src/components/work-deck.tsx`. A "Projects" Claim heading with ← → buttons, then one card per case study. The ← → buttons are glass controls. A card is a `rounded-lg` pane of glass: position ("01 / 04") and pillar in mono, a zoomed, inert preview of the artifact in a glass well, then title, tagline, company and years.

- **From `md`: helix.** The cards sit on a spiral (`.helix-card` in `globals.css`): 34° apart around a vertical axis 32rem behind the front card, 4rem lower per step, fading with distance. One `--progress` value picks the front card. The wheel (over the deck), a drag, the arrow buttons and keyboard focus move it, eased per frame and snapped to a whole card. At the first and last card the wheel scrolls the page again. Clicking a card brings it forward and never opens the dialog. The helix is centered at 40% of the width, with the front card 4rem below the top of a 36rem track. A card fades out as it rises through the top 4rem of the track, by a mask on the card, because a mask on the track would stop the glass from blurring the sky. A card leans up to 3.5° toward the pointer. On the right, a side panel (glass, `rounded-lg`, 19rem) summarises the front card: position and years, pillar and company in mono, title, tagline, the metric in ink, and an outline "Open" button, the only way to open the dialog from the helix.
- **Below `md`: row.** A full-bleed scroll-snapped row. Where scroll-driven animations exist, cards turn up to 32° and fade toward the edges. A click opens the dialog.
- **Dialog.** Each card links to its case study, so without JavaScript it navigates. With JavaScript a modal `<dialog>` opens and a view transition morphs the card into it (420ms, `--ease`). The dialog is a `rounded-lg` pane of glass with a light over the plum 75% backdrop, and its content scrolls inside the pane. It shows the live artifact beside the position, title, summary, meta row, stack chips and a primary "Read the case study" button, with the other case studies below. Arrow keys and the ← → buttons move between them, and closing morphs back into the card.
- **Reduced motion.** The helix jumps instead of easing, the row stays flat, the morph is skipped, and the cards neither lean nor follow the pointer with their light.

### Tools I build with

`src/components/tools-section.tsx`, data and layouts in `src/content/tools.ts`. The Claim heading above a mosaic: one rectangle, the full width of the page, cut into nine glass shards, one per tool. Each shard is a convex polygon with rounded corners and a light, and holds the mark (32px, 40px from `lg`, muted) above the name (500, 16px, 18px from `lg`), centred on the middle of the shard. Marks are single-path SVGs in `currentColor`, so no brand colors enter the palette.

- **Cut.** `cut()` in `src/lib/mosaic.ts` cuts a rectangle into rows of shards with slanted cuts and seams that zigzag between rows, then takes half the gap off each side of a cut. `toolsMosaic` holds three layouts: four rows below `sm`, three from `sm`, two from `lg`. Lengths are in cqw, so the mosaic scales with its width.
- **Pointer.** A shard turns up to 7° to face the pointer, and its neighbours turn less. The shard under the pointer lifts its fill to plum 3 at 78%, grows 3% and turns its mark ink. The shards are not links.
- **Without JavaScript or WebGL** each shard is its tint with a wash of ink from the upper left. Under reduced motion nothing turns or grows.

### How I work with AI

`src/components/ai-workflow-section.tsx`, script in `src/content/ai-workflow.ts`. The Claim heading and one paragraph beside a glass panel with a light, stacked above it below 1024px so the panel gets the full width. Above two panes, a step counter and a one-line caption say what happens in each of ten steps, about 3 seconds each. The left pane lists Simon's Grok bots, and the bot at work has a row highlight of ink at 10%. The loop follows one sample change, a dark mode toggle for a settings page, from spec to merge. The right pane has three views. First, T3 Code's thread list, where each bot starts its own thread as it starts work, with its badge, branch and status: Working (lilac, dashed spinner), Done, Pull request, Changes requested, Approved, Merge gate passed or Merged. Next, the T3 Code browser, where the QA engineer tests the settings page at 1280px and then at phone width, with the new row outlined in dashed lilac. Last, the merged pull request on GitHub, with the QA engineer's before and after screenshots. The sample settings page uses only palette tokens, light before (ink) and dark after (plum), and is sized in em so the preview and the screenshots share one component. The bots are open-bot-avatar avatars, 40px, with blob bodies after Simon's Grok app and colors matched to the plum lightness. The engineering manager, who hands out the work, takes lilac. A bot waiting for work is dimmed and idles, a working bot runs the library's working state, a bot waiting on another uses the waiting state, and a finished bot idles happy. The server renders a flat still of each bot, which the live avatar replaces. The loop runs only on screen, with the tab in front and motion allowed, and a "Pause the loop" button sits below the panel. The server, no-JS and reduced-motion state is the last step, the merged pull request.

### Glass

The second material. The classes are in `globals.css`, the light is in `src/lib/glass-light.ts`, which does not use React, and `<GlassLight />` in `src/components/glass.tsx` is its React adapter.

| Primitive | Class | Use it for |
| --- | --- | --- |
| Pane | `.glass` | A card, a panel, a popover. |
| Control | `.glass .glass-control` | A button or a chip that sits over the sky or over content. |
| Bar | `.glass .glass-bar` | A bar across the page, such as the top bar. |
| Shard | `.glass .glass-shard` | A pane cut to a convex polygon, such as a tool in the mosaic. |
| Well | `.glass-well` | A darker recess inside a pane, such as an artifact preview. |
| Light | `<canvas class="glass-light">` | The lit edge of a pane, drawn by a shader. |

```html
<article class="glass rounded-lg p-3">
  <canvas class="glass-light" aria-hidden></canvas>
  <div class="glass-well rounded-md p-3">…</div>
</article>

<button class="glass glass-control rounded-md">→</button>
```

- **Pane** (`.glass`): the fill over an 18px backdrop blur, with a soft shadow below and a 1px rim inside the edge: ink at 10% all the way round, lit from the upper left, like the sky. The pane has no border, so `overflow: hidden` does not cut the rim. On a link or button the rim brightens on hover. This is the whole surface without JavaScript or WebGL. The pane takes its radius from a `rounded-*` utility and sets `position: relative`, which a position utility overrides.
- **Control** (`.glass-control`, with `.glass`): a 10px blur, a 4px edge and no shadow. A link or button lifts to plum 3 at 72% on hover and sinks to plum 2 at 60% when pressed. Text is muted, ink on hover. A control has no light of its own.
- **Bar** (`.glass-bar`, with `.glass`): plum at 72% in place of the plum 3 tint, so text that scrolls under it stays quiet, with no rim and no shadow.
- **Shard** (`.glass-shard`, with `.glass`): a pane cut to a convex polygon of at most 8 corners. Set `clip-path` to the cut and `--glass-outline` to the corners before rounding, clockwise, as x and y shares of the pane's box. The light then follows the polygon, with corners rounded by `border-radius`. `round()` in `src/lib/polygon.ts` makes the cut from the same corners. Every edge must be long enough to round both its corners, or the light folds back on itself: `cut()` and `grow()` in `src/lib/mosaic.ts` drop corners until it is. A shard has no shadow, because the cut would clip it, and its still state is a wash of ink at 12% from the upper left in place of the rim.
- **Well** (`.glass-well`): plum at 64% with a hairline of ink at 7%, for content that needs a dark ground.
- **Light** (`.glass-light`, a direct child of a pane): a canvas over the pane, drawn by one fragment shader shared by every pane. It replaces the CSS rim with a bright line along the outline and a rounded edge inside it. Two lights fixed to the screen set how bright each part is: the moon of the sky, to the upper left, and the pointer. The line splits from ice blue outside to pink inside, and the split shifts round the outline and as the pane moves. A soft pool of light follows the pointer across the face. Touch does not move the light. In React, render `<GlassLight />`. Anywhere else, call `lightGlass(canvas)` and keep the function it returns to stop it.
- **Lean.** The light writes `--glass-x` and `--glass-y` on its pane, from -1 to 1, for where the pointer is over it. The helix cards use them to lean toward the pointer. A pane leans only if its CSS reads them.

**Tokens.** Set one on a pane to change that pane and what is inside it.

| Token | Default | Sets |
| --- | --- | --- |
| `--glass-fill` | plum 3 at 44% | The tint. |
| `--glass-well` | plum at 64% | The fill of a well. |
| `--glass-rim` | ink at 30% | The CSS rim. Ink at 55% on hover. |
| `--glass-shadow` | 28px down, 56px blur, pulled in 28px | The shadow. |
| `--glass-blur` | 18px | The backdrop blur. |
| `--glass-edge` | 10px | The width of the rounded edge the light draws. |
| `--glass-outline` | none | The corners of a shard. Without it the light follows the pane's box. |

**Where it is used.** The top bar (bar). The case study cards, their side panel, the How I work with AI panel and the Shipping heatmap (panes with a light). The nine tools and the five jobs in Work (shards with a light). The palette and the toast (panes without a light, filled to plum 3 at 72% because they sit over content). "Get in touch", "Full CV", the deck's ← → and the Ask suggestions (controls).

**Using glass.**

- **Light the large panes only.** Each light is a canvas the size of its pane, repainted when the pane or the pointer moves. Give it to cards and panels, a handful on screen at once, and not to controls or chips.
- **Text on a pane.** The light lies over the content and blurred clouds show through the fill, so keep text at muted or brighter.
- **Fading a pane.** Put `opacity` and `mask` on the pane itself. On an ancestor they cut the pane off from the sky behind it and the blur stops.
- **Focus.** A pane keeps the 2px lilac outline. Where the pane has a mask, as on the helix, set the outline inside it with a negative offset.
- **Without a sky.** Glass needs something behind it to blur. On a page with a flat plum background a pane still reads by its tint and rim. Prefer flat there.
- **Reduced motion.** The light holds still and ignores the pointer, and nothing leans.

### Sky (signature)

`src/components/sky.tsx`, on the home page only. A bank of night cumulus drifts behind the content: a fixed WebGL canvas below the top bar, drawn by one fragment shader. Each cloud is built from round puffs in two sizes, blended into one surface, with small scallops carved into every edge. The silhouette is crisp, antialiased over one pixel. The puffs are lit as domes by moonlight from the upper left: plum 3 where they face it, between plum and plum 2 on the far side and in the creases. Plum 3 is the brightest value, so muted text keeps 6:1 over the clouds and hairlines stay visible. The sky is clear at the top and the bank builds toward the bottom right. It is at full strength behind the hero and the contact footer and at 60% behind the sections between, and it rises a tenth as fast as the page scrolls. The clouds drift left at about 4px a second. Puffs grow and shrink as they cross the bank, so clouds form and dissolve as whole puffs. The shader runs at 30 frames a second at the device's pixel density, on at most 1.4 million pixels, and stops with the tab. Under reduced motion the clouds hold still. Without JavaScript or WebGL the page is flat plum. Articles, `/cv` and print have no sky.

### Activity heatmap

Off while `SHOW_HEATMAP` is false: the calendar is nearly empty before Oct 2026. "Shipping": a lit pane of glass, as wide as the hero's actions, holding a 7-row table of the calendar year, January to December, one 8px `rounded-[2px]` cell per day and one column per week, 2px gaps. Days after today are hollow, a 1px ring of ink at 8%. Five levels: ink at 8%, `oklch(0.42 0.07 304)`, `oklch(0.55 0.09 305)`, `oklch(0.7 0.1 306)`, lilac. These three in-between steps exist only for this ramp. The grid is one tab stop with arrow-key movement; hovering or focusing a day writes its count into the muted note below. On narrow screens the scroller opens on the latest week (a right-to-left scroller, so no JavaScript is needed).

### Case study meta row

A `dl` between two hairlines: Role, Years (mono), Pillar, Result. The Result value is the case study's one lilac element.

### Motion

- Ease: `cubic-bezier(.22, 1, .36, 1)` everywhere (`--ease`, Tailwind `ease-out`).
- Hero: one CSS-only entrance of about 2.5s. The headline's words rise out of their line through a clip mask (900ms, 90ms apart), and "Hylander" warms from ink to lilac. The name and "Now" lines rise 6px in a 90ms stagger, and the "Now" dot sends out one lilac ring. The two action shards slide 12cqw along their seam from opposite ends and meet (1000ms), then their arrows drop in. The Shipping pane rises, and a wave paints its days in, January first (from 900ms, 20ms per week, 12ms per weekday): each day flashes lilac and settles on its level.
- Partner graph pulses: 1.1s on `cubic-bezier(.45, 0, .2, 1)`, one every 700ms. Canary split 450ms, review bars 700ms, pipeline chips 280ms apart.
- Palette 200ms, toast 240ms, hover shifts 300ms.
- Below the hero, entrances follow scroll (`animation-timeline: view()`) and end as their block comes fully on screen, so the bottom of the page always shows them settled. The tools shards start pushed out from the middle of their mosaic and turned away from it, and fit together, lower shards later. The jobs arrive oldest first, sliding in from the left, and the current job's lilac dot lands last. The footer's words rise out of their line like the headline's. Browsers without scroll-driven animations show everything still.
- Helix entrance: the first time the track scrolls into view, the helix turns in from 2.2 cards back once a third of the track is on screen (900ms, on the site ease). It is skipped when the track is on screen at load or the visitor turns it first.
- Case study morph: "Read the case study" in the dialog morphs the title and artifact onto the page (`CaseMorph`, 420ms), and the rest of the old page fades in 160ms.
- Sky: the only ambient loop. It fades in over 1.2s once the shader is ready.
- `prefers-reduced-motion: reduce` collapses every animation and transition.

## Do's and Don'ts

### Do:

- **Do** use the seven tokens through Tailwind (`bg-plum-2`, `text-muted`, `border-line`).
- **Do** separate list items with 1px `line` hairlines.
- **Do** keep mono to dates, metadata, keys and code.
- **Do** make every interactive piece optional: the text must read without JavaScript.
- **Do** give every case study a single lilac highlight: its metric.
- **Do** build a floating card, panel or control from the glass primitives.

### Don't:

- **Don't** add drop shadows, gradients, gradient text or blur outside the glass primitives.
- **Don't** put glass under long text or on a surface that sits on the page. It is for what floats.
- **Don't** nest glass in glass.
- **Don't** use side-stripe borders, or flat cards. A card is a pane of glass.
- **Don't** put uppercase eyebrow labels above sections.
- **Don't** introduce a second accent color or Tailwind's default palette.
- **Don't** animate content into visibility with JavaScript.
- **Don't** use `#000` or `#fff` on screen. Print is the exception.
