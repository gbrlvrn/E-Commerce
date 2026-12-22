# Ecommerce design system

The rules behind every screen in the storefront and the back office. A live, interactive version of everything
here is at `/styleguide` (development only until Phase 2, then behind admin sign-in).

## Principles

1. **Content first.** Photography and typography do the work, not decoration.
2. **One accent, used sparingly.** Fired-clay orange marks the one key action per view and active states.
3. **Generous, consistent whitespace** on a strict 4px scale.
4. **Clear hierarchy.** One readable sans-serif family, with size and weight distinguishing headings, body copy and controls.
5. **Motion explains.** Every animation confirms an action, shows a relationship or guides attention.

## Where tokens live

| What                                            | Where                                                  |
| ----------------------------------------------- | ------------------------------------------------------ |
| Color values (TypeScript source of truth)       | `lib/design/tokens.ts`                                 |
| CSS variables and the Tailwind theme            | `app/globals.css`                                      |
| Motion presets for Motion components            | `lib/motion.ts`                                        |
| Drift test (CSS must equal TS) and AA contrast  | `lib/design/tokens.test.ts` (runs in `pnpm test`)      |
| Contrast table (regenerates the one below)      | `pnpm contrast`                                        |
| Source guard: off-scale spacing, banned classes | `scripts/check-design-tokens.ts` (runs in `pnpm lint`) |

Tailwind's default palettes, spacing multiplier, radii, shadows and font sizes are **reset** in `@theme`. Only
system values exist, so `p-5`, `bg-slate-500` or `rounded-2xl` produce nothing, and the token check fails the
build if they appear in source.

## Color

| Token           | Value     | Use                                                           |
| --------------- | --------- | ------------------------------------------------------------- |
| `bg`            | `#F7F5F0` | Page background (warm paper)                                  |
| `surface`       | `#FFFFFF` | Cards, drawers, inputs                                        |
| `surface-muted` | `#EFECE5` | Subtle sections, hover fills                                  |
| `border`        | `#E2DED5` | Dividers and card edges                                       |
| `border-strong` | `#CFC9BD` | Secondary button edges, chart comparison series               |
| `control`       | `#8A857B` | Outlines of inputs, checkboxes, radios, steppers (3:1 for UI) |
| `ink`           | `#161513` | Primary text, primary buttons                                 |
| `ink-muted`     | `#5E5A52` | Secondary text                                                |
| `ink-subtle`    | `#6E6A62` | Placeholders, meta text                                       |
| `accent`        | `#B5532E` | The one key action per view, focus ring, active and selected  |
| `accent-hover`  | `#9C4626` | Accent hover                                                  |
| `accent-soft`   | `#F4E4DC` | Selected chips, Shipped status                                |
| `success`       | `#2F6B4F` | Delivered status, success messages (with `success-soft`)      |
| `warning`       | `#8A5F10` | Pending status, low stock (with `warning-soft`)               |
| `danger`        | `#B42318` | Errors, Cancelled/Refunded status (with `danger-soft`)        |
| `info`          | `#2B5B84` | Paid status, informational notes (with `info-soft`)           |

### Deviations from the original brief

| Token        | Brief     | Now       | Why                                                                                                                                                                         |
| ------------ | --------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ink-subtle` | `#8A857B` | `#6E6A62` | 3.37:1 on `bg` fails AA for text, and placeholders are text. The new value is 4.94:1.                                                                                       |
| `warning`    | `#9A6B12` | `#8A5F10` | 4.05:1 on `warning-soft` fails AA for badge text. The new value is 4.88:1.                                                                                                  |
| `control`    | (new)     | `#8A857B` | WCAG 1.4.11 needs form control outlines at 3:1. `border-strong` is about 1.6:1 on white, so inputs would be hard to see. The brief's old `ink-subtle` value reaches 3.67:1. |

### Usage rules

- Primary buttons are **ink** on the storefront. **Accent** is reserved for the single key action on a view (Add to
  cart, Checkout, Save) and for active or selected states.
- Color never carries meaning alone: errors pair color with an icon and text; order statuses are always spelled out.
- Order status badges: Pending → warning, Paid → info, Fulfilled → neutral, Shipped → accent-soft, Delivered →
  success, Cancelled/Refunded → danger.
- Charts: primary series in `ink`, comparison in `border-strong`, highlight in `accent`. No rainbow palettes.

### Contrast (WCAG 2.2 AA)

Generated by `pnpm contrast` from `lib/design/tokens.ts`. Text needs 4.5:1; large text and UI components need 3:1.

<!-- CONTRAST:START -->

| Foreground           | Background              |   Ratio | Needs | Result | Used for                       |
| -------------------- | ----------------------- | ------: | ----: | ------ | ------------------------------ |
| `ink` #161513        | `bg` #F7F5F0            | 16.75:1 | 4.5:1 | Pass   | Body text on page              |
| `ink` #161513        | `surface` #FFFFFF       | 18.25:1 | 4.5:1 | Pass   | Body text on cards             |
| `ink` #161513        | `surface-muted` #EFECE5 | 15.47:1 | 4.5:1 | Pass   | Text on muted sections         |
| `ink-muted` #5E5A52  | `bg` #F7F5F0            |  6.30:1 | 4.5:1 | Pass   | Secondary text on page         |
| `ink-muted` #5E5A52  | `surface` #FFFFFF       |  6.86:1 | 4.5:1 | Pass   | Secondary text on cards        |
| `ink-muted` #5E5A52  | `surface-muted` #EFECE5 |  5.82:1 | 4.5:1 | Pass   | Secondary text on muted        |
| `ink-subtle` #6E6A62 | `bg` #F7F5F0            |  4.94:1 | 4.5:1 | Pass   | Placeholders, meta on page     |
| `ink-subtle` #6E6A62 | `surface` #FFFFFF       |  5.38:1 | 4.5:1 | Pass   | Placeholders in inputs         |
| `surface` #FFFFFF    | `ink` #161513           | 18.25:1 | 4.5:1 | Pass   | Primary button label           |
| `accent-fg` #FFFFFF  | `accent` #B5532E        |  4.95:1 | 4.5:1 | Pass   | Accent button label            |
| `accent-fg` #FFFFFF  | `accent-hover` #9C4626  |  6.33:1 | 4.5:1 | Pass   | Accent button hover            |
| `accent` #B5532E     | `bg` #F7F5F0            |  4.54:1 | 4.5:1 | Pass   | Accent links on page           |
| `accent` #B5532E     | `surface` #FFFFFF       |  4.95:1 | 4.5:1 | Pass   | Accent links on cards          |
| `accent` #B5532E     | `bg` #F7F5F0            |  4.54:1 |   3:1 | Pass   | Focus ring on page             |
| `ink` #161513        | `accent-soft` #F4E4DC   | 14.75:1 | 4.5:1 | Pass   | Selected chip, Shipped badge   |
| `success` #2F6B4F    | `success-soft` #E3F0E8  |  5.36:1 | 4.5:1 | Pass   | Delivered badge                |
| `warning` #8A5F10    | `warning-soft` #F7EED8  |  4.88:1 | 4.5:1 | Pass   | Pending badge                  |
| `danger` #B42318     | `danger-soft` #FBE7E5   |  5.53:1 | 4.5:1 | Pass   | Cancelled badge, error alert   |
| `info` #2B5B84       | `info-soft` #E2ECF5     |  5.99:1 | 4.5:1 | Pass   | Paid badge, info alert         |
| `danger` #B42318     | `surface` #FFFFFF       |  6.57:1 | 4.5:1 | Pass   | Field error text               |
| `danger` #B42318     | `bg` #F7F5F0            |  6.03:1 | 4.5:1 | Pass   | Field error text on page       |
| `success` #2F6B4F    | `surface` #FFFFFF       |  6.29:1 | 4.5:1 | Pass   | Success message                |
| `control` #8A857B    | `surface` #FFFFFF       |  3.67:1 |   3:1 | Pass   | Input, checkbox, radio outline |
| `control` #8A857B    | `bg` #F7F5F0            |  3.37:1 |   3:1 | Pass   | Control outline on page        |

<!-- CONTRAST:END -->

## Typography

| Role        | Family         | Where                                               |
| ----------- | -------------- | --------------------------------------------------- |
| Display     | Inter Semibold | Headings. Tracking −0.045em, line-height 1.06–1.15. |
| UI and body | Inter          | Regular and medium weights throughout both apps     |
| Data        | Geist Mono     | SKUs, order numbers, prices and figures in tables   |

Inter and Geist Mono load through `next/font` (self-hosted, no layout shift). There are no cursive or decorative
serif fonts. The type scale uses rem units so browser text-size preferences are respected.

Scale (fluid above 24px with `clamp()`):

| Class       | Size    | Line height |
| ----------- | ------- | ----------- |
| `text-xs`   | 12      | 1.5         |
| `text-sm`   | 14      | 1.5         |
| `text-base` | 16      | 1.6         |
| `text-md`   | 18      | 1.55        |
| `text-lg`   | 20      | 1.45        |
| `text-xl`   | 24      | 1.3         |
| `text-2xl`  | 26 → 32 | 1.2         |
| `text-3xl`  | 32 → 44 | 1.15        |
| `text-4xl`  | 36 → 56 | 1.1         |
| `text-5xl`  | 44 → 80 | 1.06        |

Body copy is at least 16px with a 60–75ch measure (`max-w-prose` = 68ch). Prices use `tabular-nums` (the `tabular`
utility).

## Spacing, layout and shape

- **Spacing scale (px):** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Class keys follow Tailwind numbering: `p-1` = 4,
  `p-4` = 16, `p-6` = 24, `p-12` = 48, `p-32` = 128.
- **`touch` (44px)** is a minimum _size_ for hit targets (`size-touch`, `h-touch`, `min-h-touch`), not a spacing
  value. Small visual controls such as checkboxes extend their hit area with a pseudo-element.
- Component sizes that aren't spacing (a 20px checkbox, a 240px sidebar) use explicit pixel values, e.g.
  `size-[20px]`. The token check allows arbitrary values for sizing, never for padding, margin or gap.
- **Grid:** 12 columns, max content width 1440px (`container-page`), gutters 24px mobile / 48px from 1024px.
- **Breakpoints:** 640 / 768 / 1024 / 1280 / 1536. Mobile-first; tested from 360px.
- **Radius:** `xs` 4 (product images, small marks), `sm` 6 (inputs, chips), `md` 10 (cards, buttons), `lg` 16
  (drawers, modals), `full` (pills, avatars).
- **Elevation:** 1px borders separate surfaces. `shadow-float` is the only shadow, for drawers, popovers, menus and
  toasts.

## Components

All primitives live in `components/ui` and wrap Radix (via the `radix-ui` package) with the tokens above.

| Component                            | Notes                                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `Button`                             | primary, accent, secondary, ghost, danger, link × sm/md/lg/icon. `loading` keeps width, sets `aria-busy`. `asChild` for links. |
| `Input`, `Textarea`                  | 44px tall, 16px text on mobile (no iOS zoom), `aria-invalid` styling                                                           |
| `Field`                              | Label + control + help + error, wired with ids, `aria-describedby`, `aria-invalid`                                             |
| `FormErrorSummary`                   | Error list for long forms; focused after a failed submit                                                                       |
| `PasswordInput`                      | Show/hide toggle, plus `PasswordStrengthMeter` (segments + text label)                                                         |
| `Select`                             | Radix Select, styled like inputs                                                                                               |
| `Checkbox`, `RadioGroup`, `Switch`   | 44px hit areas around smaller visuals                                                                                          |
| `QuantityStepper`                    | ARIA spinbutton; clamps to stock; arrow keys, Home and End; number slides with the change                                      |
| `Badge`, `OrderStatusBadge`          | Semantic tones; status always written out                                                                                      |
| `Dialog`, `Sheet`                    | Focus trap, Esc closes, focus returns to the trigger; sheets slide from right/left/bottom                                      |
| `Popover`, `Tooltip`, `DropdownMenu` | Scale 0.98 → 1 with fade from the trigger origin                                                                               |
| `Tabs`, `Accordion`                  | Underline tabs; accordion animates height once per toggle                                                                      |
| `Skeleton`                           | Shimmer off under reduced motion; size it with the real content's classes                                                      |
| `EmptyState`                         | Icon, title, description and always a next action                                                                              |
| `Toaster`                            | Sonner, restyled; bottom-center on mobile, bottom-right on desktop                                                             |

## Motion

| Token           | Value                            | Use                                     |
| --------------- | -------------------------------- | --------------------------------------- |
| `--ease-out`    | `cubic-bezier(0.22, 1, 0.36, 1)` | Entrances                               |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Movement                                |
| `--dur-fast`    | 150ms                            | Hovers, presses, toggles                |
| `--dur-base`    | 250ms                            | Dropdowns, tabs, toasts                 |
| `--dur-slow`    | 450ms                            | Drawers, page transitions, hero reveals |

- Animate `transform` and `opacity` only (plus `clip-path` for reveals). Two deliberate exceptions: the admin sidebar
  width transition (asked for in the brief) and accordion height (one-shot, never looped).
- **Page transitions** use React's `<ViewTransition>` (View Transitions API) on the storefront: content fades and rises
  8px; the header has its own `view-transition-name` and never animates. Unsupported browsers swap instantly, which
  costs nothing. The admin has no page transitions: staff move between screens all day.
- **Motion components** use `LazyMotion` with `strict` (only the small `m.*` components) and load animation features
  asynchronously.
- **Reduced motion:** CSS caps every animation and transition at 150ms; drawers and popovers switch to opacity-only
  keyframes; skeleton shimmer stops; spinners keep turning (they carry status) but slower; Motion uses
  `reducedMotion="user"`; Lenis is not mounted.
- **Lenis** runs on the storefront only with a fine pointer and full motion enabled. Touch devices use native scrolling.
- **Product cards** rise 4px on mouse hover, with a small image zoom and a "View piece" cue also revealed by
  keyboard focus. Touch devices always show the cue. Reduced motion removes the movement.
- **Collection tabs** use Radix keyboard navigation and visible selected states. Panels enter with a brief fade
  and 8px rise, reduced to a fade when requested. All panels are rendered on the server.
- **Product rails** support touch swiping, keyboard scrolling and labeled arrow buttons. A progress indicator
  shows the scroll position; motion never changes which controls are available.

## Human Interface Guidelines

The storefront applies Apple's HIG principles to the web: familiar navigation, clear content hierarchy, immediate
feedback, legible type and restrained motion. Shared buttons have a minimum 44px hit target and can grow with text.
Controls keep visible keyboard focus, active states use more than color, and dialogs retain focus trapping and Escape.
The existing warm palette keeps its WCAG AA contrast. These are web adaptations, not a claim of native iOS conformance.

## Voice

Calm, specific, human. Buttons say what happens ("Add to cart", "Save changes"). Errors say what went wrong and how to
fix it ("Philippine postal codes have 4 digits, like 1634"). Every empty state offers a next step.
