# Afreqa Website — Content Editability Matrix (`CONTENT_MAP.md`)

This document maps every piece of public content on the Afreqa website to its data source and admin editor.

| Content Area | Page / Location | Data Source | Admin Screen |
|---|---|---|---|
| **Upcoming & Past Events (Titles, Dates, Venues, Lineups, Ticket Phases)** | `/`, `/events`, `/events/[slug]`, `/ics/[slug]` | `Event`, `TicketPhase`, `Artist`, `LineupSlot` (DB) | `/admin/events`, `/admin/artists` |
| **EDM Events This Week (Community Listings)** | `/`, `/events`, `/this-week` | `CommunityEvent` (DB) + `SiteSetting` (`community.*`) | `/admin/community`, `/admin/settings` (Events tab) |
| **Past Chronicles Cap** | `/`, `/events`, `/events/[slug]` | `SiteSetting` (`chronicles.maxPast`) | `/admin/settings` (Events tab) |
| **Track of the Week & Past Picks** | `/music` | `TrackOfTheWeek` (DB) + `SiteSetting` (`music.pastPicksVisible`) | `/admin/track-of-the-week`, `/admin/settings` (Music tab) |
| **Curated Spotify Playlists** | `/`, `/music` | `SiteSetting` (`spotify.playlists` JSON) | `/admin/playlists` |
| **Photo Albums & Photos** | `/gallery`, `/gallery/[slug]` | `PhotoAlbum`, `Photo` (DB) | `/admin/gallery` |
| **Featured Gallery Video** | `/gallery` | `SiteSetting` (`gallery.featuredVideoEnabled`, `gallery.featuredVideoUrl`, `gallery.featuredVideoTitle`) | `/admin/settings` (Gallery tab) |
| **FAQ Items & Categories** | `/faq` | `FaqItem` (DB) | `/admin/faq` |
| **Social Links, WhatsApp Channel, Contact Email/Phone, Footer Tagline** | Footer, `/about`, `/contact`, `/api/whatsapp/vcard` | `SiteSetting` (`site.*`) + `WHATSAPP_PHONE` env fallback | `/admin/settings` (General tab) |
| **HustleSasa Store URL** | Ticket CTAs & `/go/tickets/[slug]` | `Event.externalTicketUrl` (DB) + `HUSTLESASA_STORE_URL` env fallback | `/admin/events` / Env Var |
| **Homepage Hero & Experience Pillars** | `/` | Hardcoded editorial copy in `HeroSection` / `page.tsx` | None (code) |
| **About Page Story & Sonic Pillars** | `/about` | Hardcoded editorial copy (social links are DB-driven) | `/admin/settings` (links only) |
| **Partners / Vendors / Contact Intro Copy** | `/partners`, `/vendors`, `/contact` | Hardcoded intro copy (contact details DB-driven) | `/admin/settings` (contact details only) |
| **Legal Pages (Privacy / Terms)** | `/privacy`, `/terms` | Hardcoded legal copy | None (code) |
| **Transactional & Broadcast Email Templates** | Verification, Welcome, Admin Alerts, Campaigns | Code templates (`packages/core/src/mailer/templates.ts`) + Campaign body (DB) | `/admin/campaigns` (campaign content only) |
| **Site Name, Meta Descriptions, ICS Calendar Metadata** | `layout.tsx`, page metadata, `/api/events/[slug]/ics` | Hardcoded metadata + DB event fields | `/admin/events` (event fields only) |
