# Monis Workspace Studio

[Live demo](https://monis-workspace-studio-live.vercel.app/)

![Monis Workspace Studio — an illustrated workspace with a desk, chair, monitors and accessories](src/app/opengraph-image.png)

An interactive workspace builder for [monis.rent](https://monis.rent), which rents office equipment in Bali. Pick a desk, a chair and accessories, see them together in one room, then review the exact setup before renting.

Prepared for the reviewers at Desent. The sections below explain the approach, technology choices and priorities for further development.

## Approach

I started with the core interaction: choosing an item should show that exact item in the room immediately. I built the room around a shared perspective, scale and daylight direction so that furniture and accessories form a consistent scene.

The catalog defines placement, accessory options, dependencies and compatibility rules. A single configuration object drives the scene, product cards and setup summary. This keeps selection and rendering consistent, and lets new products reuse the existing placement and fit logic. Multiple monitors, monitor arms and desk sizes build on that foundation; day and night views add lighting layers to the same scene. The setup is saved in the browser so users can return to their selection. Browser verification covered the main interaction flow at desktop and mobile widths, as described below.

## Why these technologies

- **Next.js, Tailwind CSS and Vercel** were required by the brief. Next.js supports a standard Vercel deployment, and Tailwind keeps responsive styles close to the components, which suits this project's small component set.
- **TypeScript** was my choice: it checks catalog structures and placement definitions during development and builds. React keeps the interface in sync with the configuration.
- **Hand-drawn SVG assets** let me create a complete scene with consistent perspective and lighting. They stay sharp at different sizes and support changes to desk length, colour and night lighting without a 3D rendering pipeline.
- **React's built-in state tools** are sufficient for this scope. A reducer handles configuration changes, while `localStorage` preserves the setup, active category and day/night preference between visits.
- **Playwright** was used for browser verification across desktop and mobile viewports. These checks cover interactions and visual behaviour; a committed browser test suite and CI automation remain future work. A focused regression test for PC placement runs with `npm test`.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
npm test         # compatibility regression test
```

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4 and React 19. No environment variables. It deploys to Vercel as a standard Next.js project, with no extra configuration.

Vercel Web Analytics is integrated through `@vercel/analytics/next`. Enable Web Analytics in the Vercel project dashboard to collect production page views.

<details>
<summary>How it works — technical details</summary>

### The scene

The room is a layered 2D illustration. Every asset is a hand-drawn SVG in `public/scene/` and uses **the room's own coordinate system** (1200 × 800 units, where 1 asset unit = 1 scene unit). This keeps one camera, one scale and one light source (the window on the left) across every item. Furniture is seen from behind the chair, so the chair naturally overlaps the front edge of the desk.

- **Desks** store their box in the scene plus a `surface` anchor: the tabletop height and the x position of three slots (`left`, `center`, `right`). The three desks have different heights and widths.
- **Accessories** define placement for each drawing layer and an `anchor` point. `buildScene()` positions those layers on the current desk, on the floor or on another accessory's mount. When you change desks, tabletop accessories move to the new surface.
- **Chairs** are drawn so their feet sit on the same floor line, which keeps the floor consistent when you swap chairs.
- **Framing.** The room drawing is larger than the furnished area (2400 × 1400 units). The stage is a CSS size container. The room scales so a framing box (`SCENE.framing`) always fits, and the rest of the room fills the space like a cropped photo. A wide box is used on large stages, and a tighter one on phones and in the summary, so the furniture appears about 1.5× larger there. This is pure CSS with container units: no measuring and no resize listeners.
- Layer order lives in the data (`LAYER_Z` plus a per-accessory `z`).
- A card thumbnail is the same SVG file that appears in the room, so the preview always matches the card.

Materials are procedural SVG filters, so each item reads like a soft product render rather than a flat drawing:

- **Wood and textiles.** Wood grain, bouclé loops lit from the window, plaster and the woven rug are all `feTurbulence` textures.
- **Shadows.** Soft blurred shadows fall to the right, away from the window, with contact shadows where objects touch a surface.
- **Mesh and cane.** The mesh back and the cane webbing are see-through, so the desk shows behind them.
- **Light.** A warm light pool comes from the lamp, and a faint glow comes from the screen.
- **Finish.** A light film grain and a vignette over the stage bind the layers into one picture.

SVG was chosen over photos or 3D because I could actually produce a complete, consistent set of assets. Every item shares a perspective and palette, the files are tiny, and they stay sharp at any size.

### State

`useWorkspaceConfig` (`src/lib/workspace-config.ts`) holds the configuration: `{ deskId, deskSize, chairId, accessoryIds, accessoryOptions }`. A reducer handles desk and chair selection (including "None"), desk size, accessory toggles and option choices, while keeping accessory dependencies consistent. `resolveConfig()` turns the stored choices into catalog items and selects compatible options for the current setup. The scene, cards and summary all read from this configuration. The summary is a modal over the builder, so closing it preserves the selection. The configuration is also saved to `localStorage` and restored on the next visit.

### Accessory options

Some accessories have options, defined in the catalog:

- **Monitors:** 1, 2 or 3 screens.
- **PC:** under, beside or on the desk.
- **Monitor light bar:** all, left, middle or right screen.

Each option lists one or more layers, and each layer is placed in one of three ways:

- **`surface`.** A named tabletop slot plus an offset. The layer can `yieldTo` another slot: the plant steps aside when a PC stands on the desk.
- **`floor`.** A named spot around the desk, under it or beside it. Each desk defines where these spots are.
- **`mount`.** Clipped onto another accessory's layer at that layer's `mount` point. This is how a light bar sits on a specific screen.

Options that share a layer id move that layer instead of swapping it. For example, going from 2 to 3 screens slides the side screens outwards.

An accessory can `require` another. Adding a light bar also adds monitors, and removing the monitors removes the light bar.

An option that no longer fits falls back to the first one that does. For example, "Middle" needs three screens. Scene placement is a pure function, `buildScene()` in `src/lib/scene.ts`.

### Monitor arms and fit rules

Each desk declares the mounts it supports, in `mounts`:

| Desk | Mounts |
|---|---|
| Oak | clamp |
| Graphite | clamp, grommet |
| Teak | none (an apron and drawer run all round) |

The arm's options are every combination of mount and layout:

- **Mount:** clamp, grommet or stand.
- **Layout:** all, each, 2 + 1 or 1 + 2.

The options are grouped in a custom dropdown. Each layout lists its arm pieces per screen count, and each piece carries `holds` screens. An option fits when the desk has its mount and no piece exceeds the mount's `maxPerArm`: 2 for a clamp or a stand, 3 for a grommet.

Options that don't fit stay visible but disabled, with the reason. Availability is judged on the setup you would get by adding the item, so adding an arm also brings monitors.

While an arm is in the setup, screens switch to their stand-less drawings (`srcWhen`).

### Desk sizes and peripherals

Each desk lists the lengths it is actually made in (`Desk.sizes`):

| Desk | Lengths |
|---|---|
| Linden Oak | 155 or 175 cm |
| Graphite Lift | 165, 185 or 205 cm |
| Teak Drawer | 145 cm only |

Cards show each desk's range. On desktop the size picker sits inside the selected desk's card; on phones it sits under the list.

The wished-for size is remembered across desks. A desk not made in that size gets its longest size that is not longer (`fitDeskSize`): for example, XXL becomes XL on the oak desk.

The longer drawings are produced from the originals by lengthening, not stretching: the right half moves out, and only parts that cross the middle grow. `sizedDesk()` moves the desk's slots and floor spots out with its ends, so the lamp, the plant and a PC beside the desk follow the edges.

The Input and Audio sections add three accessories:

- a keyboard, full-size or compact;
- a mouse or a trackpad;
- a pair of bookshelf speakers or a soundbar.

Front-row items sit nearer the desk edge through the `dy` placement field.

The chair stands pulled out to the right, like in a room photo, so the front of the desk stays visible.

### Day and night

A Day / Night switch on the stage shows what the light sources do after dark. The choice is remembered and the summary uses it too.

At night:

- every drawing is dimmed neutrally with a CSS filter. A hue shift would turn plants purple, so the cool night tone comes from `room-night.svg` instead, which also swaps the sunlit window for a night sky;
- each light source has a glow drawing on its own canvas (`AccessoryLayer.glow`): lamp, screens, light bar, PC and RGB orb. The glow sits right on top of its item with a `screen` blend, so a chair in front still covers it;
- the moon and moonlight come from `room-night-glow.svg`.
- the desk and chair get a soft, cool rim on the window side (`rim` layers), so their silhouettes stay readable against the dark wall.

### Lamps

The architect lamp has one natural pose with its shade aimed at the keyboard. With two or three screens it simply stands in front of the left one, as it would on a real desk. Layers can still be limited by screen count (`screensAtLeast` / `screensAtMost`) if a future item needs it.

The RGB Orb Lamp comes in five colours, chosen with swatches. It takes the back-left corner, and steps aside (`yieldTo`) when the desk lamp stands there.

The RGB Floor Light is a slim light tube that stands on the floor at the left or right end of the desk. Each desk defines `leftEnd` / `rightEnd` spots, which move with its length.

- Side and colour are two independent facets, shown as two chip rows (`facetPicker: "chips"`), not the grouped dropdown that monitor arms use.
- On the right, the light tucks in behind a PC standing beside the desk: `yieldTo` also works for floor spots, with an offset towards the back.

### Room for a PC on the desk

A PC standing on the desk takes its right edge. With two screens, the pair steps left (`yieldTo` on the screen and arm layers), so the PC covers neither of them.

With three screens, the desk's length decides. Three screens take about 158 cm and a tower about 28 cm more, so "On desk" needs a desk of 185 cm or longer (`fits.deskForScreens`):

- **Graphite Lift XL or XXL:** the three screens step left and the PC stands at the right edge.
- **Shorter desks:** the option is disabled with that reason, and the PC falls back to under the desk. The choice is remembered, so lengthening the desk puts the PC back on top.

### Navigating the panel

Each category has a "None" choice: no desk, no chair, or no accessories. Without a desk, accessories show that they need one, and an empty setup can't be rented.

Long categories are split into sections (the catalog `group` field). A sticky jump bar highlights the section you are in, and its chips scroll to a section when clicked.

### Remembering the setup

The configuration and the open tab are saved to `localStorage`. When saved data is loaded, anything not in the catalog is dropped. A tiny inline script in `<head>` hides the builder until the saved setup has been restored in a layout effect, so the default setup never flashes. "Start over" resets to the default setup.

### Components

| Component | Responsibility |
| --- | --- |
| `WorkspaceStudio` | Owns the config, the active tab and whether the summary is open. Wires everything together. |
| `WorkspacePreview` | Renders a config as the room. Used by both the builder (`variant="stage"`) and the summary (`variant="summary"`). |
| `CategoryTabs` | Desk / Chair / Accessories tabs (WAI-ARIA tabs, arrow keys). |
| `ProductPicker` | Cards for the active category, generated from the catalog. |
| `ProductCard` | One main button, one action: select an item, or add / remove it (`aria-pressed`). |
| `OptionChips` | Segmented option choice under an added accessory; options that don't fit are disabled, with the reason shown. |
| `OptionSelect` | Grouped dropdown (listbox pattern) for two-facet options like monitor arms, portalled above the panel. |
| `SetupSummary` | Native `<dialog>` showing the same preview plus the exact item names, with an "Edit setup" action. |

### Adding a product

Add one entry to `DESKS`, `CHAIRS` or `ACCESSORIES` in `src/lib/catalog.ts` and drop its SVG into `public/scene/`. You don't need to change any markup or add conditionals.

- A new desk needs its box and `surface` anchor.
- A second plant needs a `slot` and an `anchor`. If two accessories should share a slot, add a slot (or an x offset) to the data.

### Motion and accessibility

- Layers are always rendered in catalog order. This means a removed accessory never makes React move the others' DOM nodes, which would replay their entrance animation and cause a blink.
- When the tab changes, a single pill indicator slides between tabs, and the cards ease in from the direction you moved.
- Only the swapped item animates, with a fade and a small lift of about 280 ms. Layers are keyed by product id, and for the desk and chair `usePresence` keeps only the most recently replaced item, so rapid clicks always show the latest choice and never queue old animations.
- `prefers-reduced-motion` turns off transitions. Exit animations still end immediately, so layers are cleaned up.
- A selected card shows a green frame, a check badge and the label "Selected" / "Added", so selection doesn't rely on colour alone. Buttons carry `aria-pressed`, focus rings are visible, and a polite live region announces each change.
- On phones the scene is sticky and the cards fit in a single row, so every tap is visible above without scrolling.

</details>

## Verified

`npm test` checks that a PC selected for the tabletop with three monitors falls back under a short desk, remembers the selected placement and returns to the tabletop when the desk is long enough again. It also checks that the original scene placement is restored.

I drove the main path with Playwright in Edge at 1440×900, 375×667, 360×640 and in reduced-motion mode:

1. Select the second desk.
2. Select the second chair.
3. Add three accessories.
4. Change the desk.
5. Remove the lamp.
6. Open the summary.
7. Choose "Edit setup".

At every step I checked the scene layers, the card states, the exact names in the summary and that state was preserved. I also checked:

- that the scene stays in view after each tap on mobile;
- that rapid switching settles on the last choice;
- that Escape closes the summary;
- that there are no console errors.

All 9 desk × chair combinations with every accessory were reviewed visually. `npm run build` and `npm run lint` pass.

## With more time

- **Real product imagery.** Replace the illustrative assets with photos or 3D renders of monis.rent's furniture, produced with matching perspective, scale and lighting. The existing anchor system provides a basis for positioning them.
- **Shareable setups.** Browser persistence already restores a setup on the same device. Next, encode the configuration in a URL so users can share it, and give the summary its own page.
- **Rental data and booking.** Connect item dimensions, pricing, availability and rental periods to real inventory, then pass the selected setup into the booking flow.
- **Automated tests in CI.** Extend the compatibility regression test to cover more fit rules, configuration restoration and scene placement. Commit repeatable Playwright scenarios and run the test suite on every push.
- **Broader compatibility rules.** Extend the existing monitor-arm and desk-length checks to cover equipment weight, cable reach and power requirements, using verified product specifications.
