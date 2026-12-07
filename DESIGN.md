# Design System: ShelfStack E-Commerce Platform

## 1. Visual Theme & Atmosphere

ShelfStack blends Shop-inspired tactile minimalism (generous soft-elevated cards, pill surfaces, layered shadows instead of boxy borders, crisp optical tracking, generous breathing room) with ShelfStack's signature monochrome-first palette energized by Electric Blue (`#0066ff`).

Product photography and interactive commerce clarity lead every viewport. Chrome steps back into soft neutral steps (`#ffffff`, `#f8f8f9`, `#f2f3f5`) in light mode and obsidian charcoal surfaces in dark mode.

- **Design Dials**: `ENERGY 2 / RHYTHM 3 / MOTION 2`
- **Core Geometry**: `28px` banner/hero radius, `24px` spotlight/product card radius, `18px-20px` concentric inner media radius (`outerRadius - padding`), `9999px` stadium pills for inputs, filter chips, badges, and buttons.
- **Elevation Model**: Dual-layer soft shadows (`shadow-shop-card`, `shadow-shop-sm`) establish surface hierarchy on cards without noisy borders; crisp 1px hairlines (`border-brand-hair`) are reserved for structural dividers, dense form fields, and tables.

---

## 2. Color Palette & Roles (Strict ShelfStack Tokens)

All colors resolve through semantic `brand-*` Tailwind tokens bound to CSS custom properties in [main.css](file:///d:/MAGANG/TALENAVI/FRONTEND/shelfstack/app/assets/css/main.css). Never hardcode raw hex or Tailwind palette utilities (`bg-blue-50`, `bg-red-50`, `#5433eb`) in storefront components.

| Token Name                      | Light Mode                        | Dark Mode                     | Role & Context                                       |
| :------------------------------ | :-------------------------------- | :---------------------------- | :--------------------------------------------------- |
| `--brand-canvas`                | `#ffffff`                         | `#0c0d0e`                     | Primary page canvas, main resting surface            |
| `--brand-canvas-soft`           | `#f8f8f9`                         | `#17181a`                     | Soft elevated stage, media backdrop, spotlight tint  |
| `--brand-field`                 | `#f2f3f5`                         | `#1e2022`                     | Search pill track, form field fills, neutral pills   |
| `--brand-hair`                  | `#e4e5e7`                         | `#23252a`                     | Structural 1px dividers, form field outlines         |
| `--brand-hairsoft`              | `#f0f1f3`                         | `#1b1d21`                     | Subtle inner card separators                         |
| `--brand-ink`                   | `#141414`                         | `#fcfcfc`                     | Primary headings, high-contrast ink buttons, footer  |
| `--brand-ink-soft`              | `#262626`                         | `#e2e2e2`                     | Secondary lockups, active filter text                |
| `--brand-muted`                 | `#5c5f64`                         | `#9e9e9e`                     | Descriptions, metadata, helper copy                  |
| `--brand-faint`                 | `#6f7279`                         | `#8a8d94`                     | Placeholders, legal captions                         |
| `--brand-accent`                | `#0066ff`                         | `#0066ff`                     | Primary commercial CTAs, flash focus, active markers |
| `--brand-accent-hover`          | `#0052cc`                         | `#3385ff`                     | Primary CTA hover & focus states                     |
| `--brand-obsidian`              | `#12131a`                         | `#12131a`                     | High-impact promo/CTA banners & utility strip        |
| `--brand-success` / tint / text | `#00875a` / `#e6f4ee` / `#006b47` | `#00a86b` / `16%` / `#4ade9f` | Verified order, ready-to-ship stock, free shipping   |
| `--brand-warning` / tint / text | `#f59e0b` / `#fff6e5` / `#92400e` | `#fbbf24` / `16%` / `#ffc65c` | Low-stock reminders, pending payment alerts          |
| `--brand-danger` / tint / text  | `#e41e3f` / `#fdecef` / `#b3152f` | `#ff5c78` / `16%` / `#ff8fa3` | Validation errors, expired payment, stock out        |

---

## 3. Typography Rules

ShelfStack uses **DM Sans** (`Saans` display progressive fallback where configured) across all consumer surfaces.

- **Display Tracking**: Hero headlines (`-0.05em` to `-0.04em`), section headings (`-0.031em` to `-0.025em`), card headings (`-0.015em`).
- **Wrap Balance**: All headings (`h1`-`h4`) use `text-wrap: balance`; paragraphs and list items use `text-wrap: pretty`.
- **Prices & Counters**: Always apply `.tabular` (`font-variant-numeric: tabular-nums`) so rupiah figures, countdown timers, and order numbers align cleanly without monospace typefaces.
- **Bans**: Never use monospace fonts (`font-mono`, JetBrains Mono, Fira Code) for storefront prices, badges, or SKUs.

---

## 4. Component-First Governance (Mandatory Zero Manual Elements Rule)

Do NOT build raw/manual HTML UI elements inline inside pages or feature blocks. Every interactive control, status display, container, and feedback surface MUST reuse existing `Ui*` primitives in `app/components/ui/` or extract a focused reusable component:

| UI Need                                    | Mandatory Primitive / Component                      | Forbidden Pattern                                                |
| :----------------------------------------- | :--------------------------------------------------- | :--------------------------------------------------------------- |
| Primary, secondary, outline, ghost buttons | `UiButton` / `UiIconButton`                          | Raw `<button class="px-4 py-2 rounded-full...">`                 |
| Text inputs, search inputs                 | `UiInput`                                            | Raw `<input class="border rounded...">`                          |
| Select dropdowns / custom menus            | `UiSelect` / `UiSelectMenu`                          | Raw `<select>` controls                                          |
| Multi-line inputs, checkboxes              | `UiTextarea` / `UiCheckbox`                          | Raw unstyled `<textarea>` / `<input type="checkbox">`            |
| Content cards & elevated tiles             | `UiCard` (`surface="shop"` / `"soft"` / `"default"`) | Ad-hoc manual `<div class="rounded-card border ...">` everywhere |
| Status tags, promo chips                   | `UiBadge`                                            | Raw `<span>` pill chips with manual color classes                |
| Inline feedback banners                    | `UiAlert`                                            | Manual `bg-red-50` / `bg-emerald-50` banner divs                 |
| Tabs & segmented filters                   | `UiTabs`                                             | Hand-rolled tablists without ARIA/keyboard support               |
| Modals & confirmation dialogs              | `UiModal` / `UiConfirmHost`                          | Ad-hoc fixed overlay divs without scroll lock                    |
| Loading placeholders                       | `UiSkeleton`                                         | Raw `animate-pulse bg-gray-200` divs or spinners on page load    |
| Empty, no-result, & error views            | `UiEmptyState` (with `mascot` prop on public pages)  | Generic raw icon boxes                                           |

Exceptions apply strictly to semantic native `<NuxtLink>` inline text navigation or bespoke hero/navigation wrappers where documented (`AppNavbar`, `HomeHeroCarousel`).

---

## 5. Layout, Viewport Fit & Responsive Architecture

1. **Above-the-Fold Discipline**: Desktop (`1280x720`, `1440x900`) homepage hero + search bar + top category pills sit comfortably inside the initial viewport (`clamp(360px, 52dvh, 460px)`). Secondary pages (`katalog`, `product/[id]`, `cart`, `checkout`, `tracking`) render primary headings and primary actions cleanly without oversized header padding.
2. **Dynamic Viewport Units**: Use `100dvh` (`min-h-[calc(100dvh-...)]`, `max-h-[90dvh]`) instead of `100vh`, and `w-full` instead of `100vw` to prevent mobile address-bar jumps and horizontal scrollbars.
3. **Concentric Nesting**: Nested elements subtract padding from container radius (`rounded-[28px]` outer card with `p-2` -> `rounded-[20px]` inner media; `rounded-[24px]` product card with `p-1.5` -> `rounded-[18px]` media stage).
4. **Touch & Hit Targets**: Interactive mobile targets maintain at least `44px x 44px` click/tap area; dense desktop controls maintain at least `36px-40px` height.
5. **Scroll Stability**: Sticky header offset uses `scroll-padding-top: 5.5rem` globally (`html.modal-open` uses `scrollbar-gutter: stable`). Grids use `minmax(0, 1fr)` and `min-w-0` to avoid horizontal blowout.

---

## 6. Motion & Micro-Interactions

- **Easing Tokens**:
  - `--ease-out`: `cubic-bezier(0.23, 1, 0.32, 1)` for enters, exits, dropdowns, and state changes. **Never use `ease-in` on exits.**
  - `--ease-drawer`: `cubic-bezier(0.32, 0.72, 0, 1)` for mobile drawers, filter sheets, and modals (250-400ms).
  - `--ease-in-out`: `cubic-bezier(0.77, 0, 0.175, 1)` for stage transitions.
  - `--ease-icon`: `cubic-bezier(0.2, 0, 0, 1)` for contextual icon morphs (`scale 0.25 -> 1`, `blur(4px) -> 0`, `opacity`).
- **Tactile Press**: Active press uses `scale(0.96)` (never smaller than `0.95`).
- **Compositor Only**: Animate strictly `transform`, `opacity`, and subtle `filter`. Never use `transition: all` or `transition-all`.
- **Pointer Gating**: Image zoom and card elevation hover effects wrap inside `@media (hover: hover) and (pointer: fine)` to eliminate sticky hover states on touchscreens.
- **Triggered Motion**: Anchor dropdown menus with `origin-top-right` or `origin-top`.
- **No Endless Loops**: Decorative infinite loops (`animate-ping` on icons, `animate-pulse-slow` blur orbs, floating decorative bobbing) are banned outside explicit `UiSkeleton` loading states.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` collapses movement to clean opacity crossfades.

---

## 7. Mascots, Skeletons, Copywriting & Safe Errors

- **Custom Mascots (`public/images/mascots/`)**: Public empty states and fallback error views render cohesive minimalist ShelfStack mascots (`empty-bag`, `empty-search`, `not-found`, `error-offline`) inside framed soft-surface containers compatible with both Light and Dark mode.
- **Geometry-Matched Skeletons**: Async sections (`HomeCategoryShelf`, `HomeReviews`, `product/[id]`, `tracking`, `notifications`, `orders/[id]/invoice`, `waybill`) render `<UiSkeleton>` blocks matching exact final layout dimensions to eliminate layout shift (CLS < 0.1).
- **Human Copywriting**: Clear, concrete Bahasa Indonesia copy with real facts and verified numbers only. Zero AI-template phrasing, zero hype claims, zero em dashes (`—`).
- **Zero Technical Error Leaks**: All API, auth, `$fetch`, and route errors pass through `sanitizeUserErrorMessage()` (`app/utils/error-message.ts`). Technical traces (`error.message`, HTTP `[GET] ... 500`, PostgREST codes, `ECONNREFUSED`, stack/HTML payloads) are never printed in the UI or `error.vue`.
