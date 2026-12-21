# Nord & Clay

A production-grade commerce platform for a fictional ceramics and linen studio: a storefront plus a full back office
(orders, inventory, CRM, analytics). Built as a portfolio piece.

![The Nord & Clay storefront home page](docs/screenshots/home.webp)

## The case

**The problem.** A small studio sells a few dozen handmade pieces in limited batches. Off-the-shelf storefronts
handle the shop window, but the work behind it (which glaze is running out, who the regulars are, whether a sale
actually moved anything) ends up in spreadsheets. Stock is small, so overselling one bowl is a real problem, and
every price, discount and refund has to add up.

**The solution.** One Next.js app with two faces:

- **A storefront** that feels like the studio: editorial typography, quiet motion, filters that live in the URL,
  typo-tolerant search, and a Stripe-hosted checkout. Prices are always computed on the server from the database.
- **A back office** for the people running it: orders with an enforced lifecycle, a product editor with image
  uploads, an inventory ledger where every unit is accounted for, customers with computed segments and notes, and
  analytics compared against the previous period. Every change is permission-checked on the server and written to
  an audit log.

| Storefront                                                       | Back office                                               |
| ---------------------------------------------------------------- | --------------------------------------------------------- |
| ![Shop with filters](docs/screenshots/shop.webp)                 | ![Admin dashboard](docs/screenshots/admin-dashboard.webp) |
| ![Product page](docs/screenshots/product.webp)                   | ![Order detail](docs/screenshots/admin-order.webp)        |
| ![Product page on a phone](docs/screenshots/product-mobile.webp) | ![Analytics](docs/screenshots/admin-analytics.webp)       |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    S[Storefront<br/>Server Components + islands]
    A[Admin<br/>tables, forms, charts]
  end
  subgraph Vercel
    P[proxy.ts<br/>auth gate, rate limits]
    RSC[App Router<br/>Server Components<br/>Server Actions]
    API[Route handlers<br/>/api/webhooks/stripe<br/>/api/cron/daily<br/>/api/search]
    C[(Cache Components<br/>'use cache' + tags)]
  end
  DB[(Neon Postgres<br/>Drizzle)]
  ST[Stripe Checkout]
  R[Resend]
  U[(Upstash Redis)]
  B[(Vercel Blob)]

  S & A --> P --> RSC
  RSC <--> C
  RSC --> DB
  API --> DB
  RSC -- Checkout Session --> ST
  ST -- signed webhook --> API
  RSC & API -- emails --> R
  P & RSC --> U
  A -- uploads --> B
  Cron[Vercel Cron] --> API
```

- **Server first.** Pages are Server Components, read through cached functions tagged by entity (`catalog`,
  `product:{id}`, `settings`). Server Actions update the database and then the tags they touch. Client components
  are islands: the cart drawer, filters, forms and charts.
- **The database is the source of truth for money.** The cart cookie holds only IDs and quantities, and Checkout
  Sessions are built from database prices. Orders are written by the signed webhook, in one transaction that locks
  stock rows and writes the ledger.
- **Authorization lives on the server, three times over.** `proxy.ts` turns signed-out visitors away early. Each
  layout checks the role again, and so does every Server Action and route handler, along with its Zod schema.
  The proxy is a convenience; the other two are what count.
- **Features are folders.** `features/<area>` holds an area's queries, actions, rules and components; `components/ui`
  is the design system; `lib` is shared infrastructure (auth, db, env, email, rate limits).

## Trade-offs

- **Hosted checkout over Stripe Elements.** Stripe Checkout gives up some visual control. In return Stripe handles
  card data, 3-D Secure, wallets and receipts, and the app never touches a card number.
- **A static Content-Security-Policy, not a nonce.** A per-request nonce would make every page render on each
  request and switch off prerendering and partial prerendering, which carry most of the storefront's speed. The
  policy allows scripts only from this site (inline included, which the React stream needs), with images, forms
  and connections limited to known hosts, plus `frame-ancestors 'none'` and `object-src 'none'`.
- **Filtering in memory, not SQL.** The published catalog is one cached snapshot, and filters and facet counts are
  pure functions over it. Fast and easy to test at a few dozen products; past a few thousand it would move into SQL
  under the same rules.
- **First-party analytics.** The funnel counts anonymous page views with a random first-party cookie. No
  third-party tracker, at the cost of no cross-device attribution. Vercel Analytics and Speed Insights handle traffic
  and Web Vitals in production.
- **Segments computed, not stored.** VIP, at-risk and new are worked out on every read from store settings, so
  changing a threshold applies at once and nothing drifts. Fine at this scale; a large store would materialize them.
- **Postgres everywhere.** The same driver (`pg`) runs locally in Docker and on Neon, so tests and production share
  one SQL dialect, full-text search and trigram matching included.

## Quality

- **Accessibility.** WCAG 2.2 AA: every token pairing is contrast-checked (`pnpm contrast`). Focus is always
  visible, there is a skip link, every control is keyboard-reachable, and toasts, cart updates and drag-and-drop are
  announced. Motion respects `prefers-reduced-motion`. axe runs in the E2E suite on storefront, account and admin
  pages.
- **Responsive.** The E2E suite checks 360, 768, 1280 and 1920 px for horizontal scrolling and console errors. Admin tables turn into cards on
  phones.
- **Performance.** Storefront pages are prerendered with partial prerendering, and dynamic parts stream in. Images
  go through `next/image` with tiny WebP blur placeholders. Charts, the ⌘K palette and the validation forms load only
  when needed, so Zod and Recharts stay out of the storefront's first load. The hero animates with CSS, so the
  headline (the LCP element) paints before hydration.
- **Errors and empty states.** Every route group has a loading skeleton, an error boundary that shows a reference
  code, and a not-found page. Lists have empty states that say what to do next.

## Testing

| Layer      | Tool                    | What it covers                                                                                                                                                                                                                                                                                                                  |
| ---------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit       | Vitest, Testing Library | Pricing, VAT, shipping, discount rules, cart merging, order state machine, catalog filters and facets, segments, analytics buckets, variant matrix, upload rules, env parsing, components                                                                                                                                       |
| End-to-end | Playwright, axe-core    | Guest browsing, search and cart; sign-in and role protection; full checkout through a fake Stripe with a signed webhook, then the order in the account and the admin; product create and edit with an upload; axe; no sideways scroll or console errors at 360, 768, 1280 and 1920 px; reduced motion; skip link and focus trap |
| CI         | GitHub Actions          | Typecheck, lint, format, unit tests, production build, then the E2E suite against that build with its own Postgres                                                                                                                                                                                                              |

The E2E suite needs no secrets. It seeds its own database (`nordclay_e2e`) and runs a production build on port 3200
next to a small local fake of the Stripe API ([`e2e/support/fake-stripe.ts`](e2e/support/fake-stripe.ts)). The
checkout test sends one webhook with a bad signature (expects 400) and one signed with the test secret (expects the
order to appear). The app only talks to the fake when `STRIPE_API_BASE` is set with an `sk_test_` key, and never on
a Vercel production deploy.

```bash
pnpm test        # unit tests
pnpm build       # the E2E suite runs against a production build
pnpm test:e2e    # needs the Docker Postgres running (pnpm db:up)
```

## Run locally

Requires Node 24+, pnpm and Docker (for the local Postgres).

```bash
pnpm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
pnpm db:up                   # Postgres 18 in Docker
pnpm db:setup                # run migrations, then seed the demo store
pnpm dev
```

- Storefront: http://localhost:3000
- Sign in: http://localhost:3000/login (one-click demo accounts on the page)
- Admin: http://localhost:3000/admin
- Styleguide: http://localhost:3000/styleguide (anyone in development; staff and admins in production)

### Demo accounts

All use the password `demo1234`. Demo passwords can't be reset, and reseeding restores everything. On the live site
the demo staff and admin are read-only: they can open every admin page, but saving anything is refused on the server
(`DEMO_READ_ONLY`, on by default for Vercel production). The demo customer can shop and check out with Stripe test
cards.

| Email               | Role     | Can                                                         |
| ------------------- | -------- | ----------------------------------------------------------- |
| `admin@demo.com`    | Admin    | Everything, including refunds, settings, team and audit log |
| `staff@demo.com`    | Staff    | Orders, products, inventory, customers, reviews, discounts  |
| `customer@demo.com` | Customer | Their own account, with orders in every stage               |

The seed is deterministic: 24 products, 60 customers and about 300 orders over the past year, with December and May
peaks, plus reviews, discounts, an inventory ledger and CRM notes. Generated customers use reserved
`example.com/.net/.org` addresses, so nothing can email a real person. Without Resend configured, password reset links
print to the dev server console.

### Database

Drizzle ORM over `pg` (node-postgres), the same driver locally and on Neon. Schema in [`db/schema`](db/schema), SQL
migrations in [`db/migrations`](db/migrations). After changing the schema, run `pnpm db:generate` and commit the new
migration.

### Catalog

- **Listing and filters.** `getCatalog()` caches one snapshot of the published catalog (`"use cache"`, tagged
  `catalog`, hourly). Filtering, sorting and facet counts are pure functions over it in
  [`features/catalog/listing.ts`](features/catalog/listing.ts). At a few dozen products this serves every filter
  combination from one cache entry; past a few thousand it would move into SQL with the same rules.
- **Filter rules.** A product matches when one variant satisfies color, price and stock together. Values within a
  filter are OR, filters are AND. Counts are disjunctive, so picking one color never zeroes the others.
- **Filters live in the URL** (`?color=ash,moss&price=500-2000&stock=1&sort=newest&page=2`), so filtered views can be
  shared and the back button works. "Load more" increases `page`; pages are cumulative.
- **Search** is Postgres full-text search plus trigram similarity on product names and variant options, so typos
  ("ribed vse") and glazes ("mosss") both match. `/api/search` is rate limited and feeds the overlay (`/` or ⌘K);
  `/search` works without JavaScript.
- **Photos** are hotlinked from Unsplash with credits on `/credits` and in [CREDITS.md](CREDITS.md). Small blur
  placeholders were fetched once and are stored in the seed data.
- **SEO:** canonical URLs, Open Graph images, `Product`, `BreadcrumbList`, `Article` and `Organization` JSON-LD,
  `/sitemap.xml` and `/robots.txt`.

### Cart and checkout

- **The server owns the cart.** Guests' carts live in a signed, httpOnly cookie (`nc_cart`, HMAC with
  `BETTER_AUTH_SECRET`); signed-in carts live in the `carts` tables. On sign-in the guest cart is merged in (quantities
  add up, capped at stock). Every read re-prices from the database, so the browser never supplies a price. Zustand only
  holds UI state: the drawer, the badge bump and the optimistic quantity, which rolls back if the server refuses.
- **Pricing rules** are pure functions in [`features/cart/pricing.ts`](features/cart/pricing.ts): flat ₱150 shipping,
  free from ₱3,500 after discounts, 12% VAT included in every price. Shipping rules come from `store_settings`.
- **Discount codes** are checked on the server and rate limited, with a specific message for each failure (unknown,
  inactive, not started, expired, used up, already used by you, below the minimum, nothing eligible).
- **Checkout** re-prices and rechecks stock and the code, then creates a Stripe Checkout Session from database prices
  (the discount becomes a one-time Stripe coupon; idempotency keys stop double clicks making two sessions).
- **Orders** are created by the webhook (`/api/webhooks/stripe`, signature checked on the raw body) and, as a fallback,
  by the success page. Both are idempotent on the session id. One transaction writes the order with item snapshots,
  takes stock with the rows locked, writes inventory ledger rows, records the discount redemption, adds order events
  and clears the cart. An oversold order is still created (the customer has paid) with an internal "needs review" note.
- **Emails** are React Email templates in [`lib/email/templates`](lib/email/templates): order confirmation, shipping
  update (sent from the admin in Phase 6), password reset and contact messages. Without Resend they print to the dev
  server console.

#### Back in stock

Customers can ask to be told when a sold-out variant returns. When stock goes from 0 to above 0 (an admin
adjustment, a restocked refund or cancellation), the emails go out right after the response. A daily cron
(`/api/cron/daily`, 03:00 Manila, Bearer `CRON_SECRET`) retries any that failed, up to three tries. It also clears
expired sessions and verification tokens, invitations that expired or were revoked over 30 days ago, and old
notification rows.

#### Try checkout locally

1. Put a Stripe **test** secret key (`sk_test_...`) in `STRIPE_SECRET_KEY` in `.env.local`.
2. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe`. Copy the `whsec_...` it prints into
   `STRIPE_WEBHOOK_SECRET` and restart `pnpm dev`.
3. Pay with the test card `4242 4242 4242 4242`, any future expiry and any CVC.

Without the CLI the success page still confirms the order by asking Stripe directly; the webhook is what makes it
arrive even if the customer closes the tab.

### Customer account

Signed-in customers get `/account`: an overview, orders, addresses and settings. `/wishlist` is open to everyone.

- **Orders.** Ten per page, with a detail page per order number showing a progress bar and the timeline events
  marked as customer-visible. A guest order counts as yours when it was placed with your email and that email is
  verified. "Buy again" adds what is still for sale to the cart, capped at stock, and says what changed.
- **Addresses.** Up to ten, Philippines only. Phone numbers are checked with `libphonenumber-js` and stored in
  E.164. The default address pre-fills the shipping address in Stripe Checkout through a Stripe customer.
- **Settings.** Change your name or password. Deleting the account asks for your email and password; orders are
  kept for the books without the link to you, and reviews, addresses, wishlist and sessions are deleted. Staff
  can't delete their own account here, and the demo accounts can't change credentials or be deleted.
- **Wishlist.** The heart on product cards and pages saves a piece. Guests' saves stay in the browser and merge
  into the account on sign-in.
- **Reviews.** Customers with a delivered order for a product can review it from the product page or the order
  page. Every new or edited review waits for moderation and is visible only to its author until approved.

### Admin

Staff and admins sign in to `/admin`. Every mutation checks the role on the server and writes an audit log row with
the before and after values.

- **Dashboard.** Revenue, orders, average order value and conversion for the chosen range, each against the
  previous period, plus a revenue chart, recent orders, low stock and top products. Conversion is paid orders
  divided by visitor-days, counted from the store's own anonymous page-view events (a random first-party cookie, no
  third-party analytics).
- **Tables.** Orders, products, inventory and stock history share one table: server-side paging, sorting, search
  and filters kept in the URL, column visibility, row selection with bulk actions, CSV export of the current view,
  and saved views per person.
- **Orders.** Paid → fulfilled → shipped → delivered, with invalid moves refused on the server. Shipping asks for a
  carrier and tracking number and emails the customer. Internal notes sit in the timeline next to customer-visible
  events. Each order has a printable packing slip. Admins can refund through Stripe (test mode) and choose whether
  to restock; staff can't refund.
- **Products.** One form for create and edit: options generate the variant matrix, SKUs are suggested from the
  name, prices are stored in cents, slugs must be unique, and the search listing previews as you type. Images are
  dropped or chosen, reordered by drag or keyboard, and each needs alt text. Uploads must be JPEG, PNG or WebP,
  4 MB or less and at least 800 px on each side; the server re-checks the real file, strips metadata and makes a
  blur placeholder. With `BLOB_READ_WRITE_TOKEN` set they go to Vercel Blob, otherwise to a local, gitignored
  `.uploads` folder (never on Vercel). Leaving with unsaved changes asks first.
- **Inventory.** Every variant's stock, lowest first. Click a number to set, add or remove stock with a reason, or
  select rows to adjust many at once (all or nothing). Low-stock alert levels are edited in place. Every change,
  including orders and cancellations, lands in the stock history ledger.
- **Customers.** Lifetime value, order count, average order, first and last order, and last seen (from sign-ins).
  Segments are worked out from store settings on every read, never stored: VIP above a lifetime spend, at risk with
  no order for a set number of days, new if they joined in the last 30 days. Tags are added by hand, one at a time or
  in bulk. Each customer has notes (an `@` mention of a teammate emails them), an activity timeline of orders,
  reviews and sign-ins, and their addresses. Guest orders count once the account's email is verified.
- **Analytics.** Any range up to two years (presets or custom dates, Manila time) against the previous period of
  the same length: revenue by day, week or month, the storefront funnel, sales by collection, and new against
  returning customers, each with a table view and CSV. The two-series chart uses `--chart-1` (blue, new) and
  `--chart-2` (clay, returning), checked for colour-blind separation and contrast on white.
- **Discounts.** Percentage or fixed, for the whole store, a collection or a product, with a minimum spend, dates,
  total and per-customer limits, and an on/off switch. Codes are unique; once used they can't be renamed, and they
  can be switched off but not deleted. Each code lists the orders that used it.
- **Reviews.** A queue with waiting reviews first, filters by status and rating, and approve or reject per row or in
  bulk. Approving or withdrawing an approved review refreshes the product's rating in the store.
- **Settings (admins only).** Store: the contact-form inbox, shipping fee and free-shipping amount (applied to carts
  at once), and the VIP and at-risk thresholds. Team: invite by email (a one-time link, valid 7 days, stored only as
  a hash, accepted only when signed in with the invited address), resend, revoke, change roles, remove. Nobody can
  change their own role, and the last admin can't be demoted or removed. Audit log: every admin change with before
  and after values, filters and CSV. Roles are read from the database on each request, so a change applies at once.
- **Command palette.** ⌘K or Ctrl+K (or the search button) opens search across orders, customers and products,
  plus pages and quick actions, filtered by role and fully keyboard-driven. Searches are rate limited.

## Environment variables

Every variable is validated by [`lib/env.ts`](lib/env.ts). On a Vercel production deploy every service is required,
so a missing key fails the build instead of a checkout.

| Variable                                             | Needed         | What for                                                                           |
| ---------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                               | Always         | Canonical URLs, OG images, Stripe redirects                                        |
| `NEXT_PUBLIC_CURRENCY`                               | Always (`PHP`) | Display and Stripe currency                                                        |
| `DATABASE_URL`                                       | Always         | Postgres (Docker locally, Neon pooled URL in production)                           |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`              | Always         | Session signing and auth callbacks; also signs the cart cookie                     |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`           | Optional       | "Continue with Google"; the button hides without them                              |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`         | Checkout       | Test-mode Checkout Sessions, refunds and webhook signatures                        |
| `RESEND_API_KEY`, `EMAIL_FROM`                       | Optional       | Emails; disabled on Vercel production and logged locally without them              |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Production     | Shared rate limits; in-memory locally                                              |
| `BLOB_READ_WRITE_TOKEN`                              | Production     | Product image uploads; a local `.uploads` folder otherwise                         |
| `DEMO_READ_ONLY`                                     | Optional       | `true`/`false`; demo staff and admin are read-only on Vercel production by default |
| `CRON_SECRET`                                        | Production     | Authenticates Vercel Cron on `/api/cron/daily`                                     |

## Deploy

Vercel, with the build command in [`vercel.json`](vercel.json) (`pnpm db:migrate && pnpm build`, so migrations run
before each deploy) and the daily cron.

1. Import the GitHub repository in Vercel.
2. Add Neon (Marketplace integration; use the pooled URL as `DATABASE_URL`), Upstash Redis and Vercel Blob. Each
   sets its own variables.
3. Set `NEXT_PUBLIC_SITE_URL` and `BETTER_AUTH_URL` to the production URL, plus `BETTER_AUTH_SECRET`, `CRON_SECRET`,
   and the Stripe test keys. Optionally set `RESEND_API_KEY` and `EMAIL_FROM` to enable email delivery.
4. Deploy, then seed once: `DATABASE_URL=<neon url> pnpm db:seed`.
5. In Stripe (test mode), add a webhook endpoint at `/api/webhooks/stripe` for `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` and `checkout.session.async_payment_failed`.
   Put its signing secret in `STRIPE_WEBHOOK_SECRET` and redeploy.

Without Resend, the app can deploy, but password reset emails, contact form delivery, staff invitations
and email notifications are unavailable. Production email attempts fail without logging message contents.

## Scripts

| Command            | What it does                                                  |
| ------------------ | ------------------------------------------------------------- |
| `pnpm dev`         | Start the dev server                                          |
| `pnpm build`       | Production build                                              |
| `pnpm typecheck`   | Generate route types, then `tsc --noEmit`                     |
| `pnpm lint`        | ESLint (zero warnings) plus the design token check            |
| `pnpm test`        | Vitest unit tests                                             |
| `pnpm test:e2e`    | Playwright end-to-end and axe tests (after `pnpm build`)      |
| `pnpm format`      | Prettier with Tailwind class sorting                          |
| `pnpm contrast`    | WCAG contrast table for every token pairing; updates the docs |
| `pnpm credits`     | Rewrite the photo credits in CREDITS.md from the photo data   |
| `pnpm db:up`       | Start Postgres in Docker and wait until it is healthy         |
| `pnpm db:generate` | Generate a SQL migration from schema changes                  |
| `pnpm db:migrate`  | Apply migrations                                              |
| `pnpm db:seed`     | Empty every table and reseed the demo store                   |
| `pnpm db:setup`    | Migrate, then seed                                            |
| `pnpm db:studio`   | Drizzle Studio, a browser UI for the database                 |

## Dependencies and why

| Package                                              | Why                                                                              |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| `next`, `react`                                      | App Router, Server Components, Server Actions, Cache Components                  |
| `tailwindcss` v4                                     | Utility CSS with the design tokens as the only theme                             |
| `radix-ui`                                           | Accessible primitives (focus traps, ARIA) behind the shadcn-style components     |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Typed component variants and safe class merging                                  |
| `motion`                                             | Layout and presence animations (`LazyMotion`, async features)                    |
| `lenis`                                              | Smooth scrolling on the storefront only                                          |
| `lucide-react`                                       | The only icon set                                                                |
| `sonner`                                             | Toasts, restyled to the tokens                                                   |
| `zod`                                                | Shared validation for forms, Server Actions and env vars                         |
| `react-hook-form`, `@hookform/resolvers`             | Forms with blur-then-change validation                                           |
| `server-only`                                        | Build error if server code is imported into a client component                   |
| `drizzle-orm`, `drizzle-kit`                         | Typed SQL queries, schema as code, generated SQL migrations                      |
| `pg`, `@types/pg`                                    | One Postgres driver for local Docker and Neon                                    |
| `better-auth`                                        | Email/password and Google sign-in, sessions, reset tokens, typed roles           |
| `@upstash/ratelimit`, `@upstash/redis`               | Rate limits shared across serverless instances (memory fallback in dev)          |
| `stripe`                                             | Checkout Sessions, coupons and webhook signature checks (pinned API version)     |
| `zustand`                                            | Cart and wishlist UI state (drawer, optimistic updates) without a provider       |
| `libphonenumber-js`                                  | Philippine phone validation and E.164 formatting (the small `min` metadata)      |
| `react-email`                                        | Email templates as React components, rendered to HTML and plain text             |
| `@tanstack/react-table`                              | Headless table state (sorting, visibility, selection) behind the admin table     |
| `recharts`                                           | Dashboard and analytics charts (SVG, with table fallbacks)                       |
| `cmdk`                                               | The ⌘K palette's list, keyboard selection and ARIA combobox wiring               |
| `@dnd-kit/core`, `/sortable`, `/utilities`           | Image reordering with pointer and keyboard, with screen reader announcements     |
| `@vercel/blob`                                       | Product image storage in production                                              |
| `sharp`                                              | Checks real image type and size, strips EXIF, makes blur placeholders, OG photos |
| `@vercel/analytics`, `@vercel/speed-insights`        | Privacy-friendly traffic and real-user Web Vitals, only on Vercel                |
| `@playwright/test`, `@axe-core/playwright`           | End-to-end tests in a real browser, with axe accessibility checks                |
| `vitest`, `@testing-library/*`, `jsdom`              | Unit and component tests                                                         |
| `eslint`, `prettier`, `husky`, `lint-staged`         | Code quality, enforced before every commit and in CI                             |

## Docs

- [Design system](docs/design-system.md): tokens, type, spacing, motion, contrast table
- [Credits](CREDITS.md): fonts, icons and photography
- [`.env.example`](.env.example): every environment variable, documented
