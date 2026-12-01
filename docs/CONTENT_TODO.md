# Afreqa Website — Content Audit & Placeholder Tracker (`CONTENT_TODO.md`)

> **Purpose:** In accordance with project requirements, the website never invents factual claims about Afreqa (dates, artists, attendance, prices, policies). All initial demo data uses strictly fictional sample artists, license-free/generated placeholder media, and clearly marked sample events. This document tracks every placeholder entity, policy detail, copy block, and external link that needs real confirmation from the Afreqa team before production deployment.

---

## 1. Brand Identity & Social Links (All Placeholders Pending Confirmation)

| Item | Current Value / Placeholder | Source / Needed Input | Status |
|---|---|---|---|
| **Official Logo** | `assets/brand/logo.jpg` (chrome 3D lettering with African continent frequency bars) | Verified in repo | Awaiting transparent PNG/SVG |
| **Color Palette Swatches** | Sampled from `assets/brand/logo.jpg` (see Section 6 below) | Direct pixel sampling | Awaiting Owner Swatch Approval |
| **Official Instagram** | `https://instagram.com/afreqa_` | Unconfirmed placeholder | **Pending Owner Confirmation** |
| **Official TikTok** | `https://tiktok.com/@afreqa_` | Unconfirmed placeholder | **Pending Owner Confirmation** |
| **Official YouTube** | `https://youtube.com/@afreqanairobi` | Unconfirmed placeholder | **Pending Owner Confirmation** |
| **WhatsApp Community Link** | `https://chat.whatsapp.com/sample-afreqa-community` | Unconfirmed placeholder | **Pending Owner Confirmation** |
| **Official WhatsApp Number** | `+254 700 000 000` (for click-to-chat & vCard) | Unconfirmed placeholder | **Pending Owner Confirmation** |
| **HustleSasa Store URL** | `https://afreqamusicfestival.hustlesasa.shop/` | PRD §12, Admin configurable | Verified Official |
| **Hero Video Loop** | License-free dark ambient festival laser loop (Unsplash/Pexels license) | Placeholder media | Sample placeholder |

---

## 2. Event, Artist & Seed Dataset Audit (`packages/core/prisma/seed.ts`)

Every real person, real phone number, and third-party brand currently in `packages/core/prisma/seed.ts` must be confirmed with Afreqa before live launch. When `DEMO_CONTENT_UNVERIFIED=true`, the demo site displays an unverified-content notice.

| Category | Value in `seed.ts` / `.env.example` | Location | Status |
|---|---|---|---|
| **Third-party Brand** | `"Tomorrowland"` (`tomorrowland-nye` slug, `"Nairobi's Ultimate Tomorrowland New Year's Eve Festival"`, `"Afreqa Nairobi: A Tomorrowland Halloween XP"`, Footer/About copy) | `seed.ts`, `Footer.tsx`, `about/page.tsx` | **Confirm with Afreqa that the Tomorrowland name may be used** |
| **Venue Name** | `"Alloy Bar & Lounge"` | `seed.ts` lines 161–185 | **Confirm with Afreqa** |
| **Venue Address** | `"Parklands Road, Westlands"` | `seed.ts` lines 251–269 | **Confirm with Afreqa** |
| **Venue / Partner** | `"Carnivore Grounds"` | `seed.ts` line 353 | **Confirm with Afreqa** |
| **Ticketing Partner** | `"HustleSasa"` (`https://afreqamusicfestival.hustlesasa.shop/`) | `seed.ts` lines 51–53, 351 | **Confirm with Afreqa** |
| **Rideshare Brands** | `"Uber / Bolt"` | `seed.ts` lines 186, 338 | **Confirm with Afreqa** |
| **Named DJs (`isFictional: false`)** | `"Coco Kahi"`, `"Mike Muema"`, `"Nayäkaze"`, `"Shock"`, `"Ryte"`, `"Z4V3"`, `"Alex Gvng Gvng"`, `"The Arkitekt"`, `"DJ Myth"` | `seed.ts` lines 78–141 | **Confirm with Afreqa** |
| **Reservations Phone** | `"0702 665 665"` (removed from `seed:operational` Halloween XP description) | `seed.ts` / Halloween XP | **Needs confirmation from Afreqa** |
| **Table Booking Email** | `"tables@afreqa.com"` (removed from `seed:operational` / `SiteSetting`) | `EventForm` placeholder | **Needs confirmation from Afreqa** |
| **Support WhatsApp** | `"+254 700 000 000"` (`whatsapp.number` omitted from `seed:operational`) | `seed.ts` line 62 | **Needs confirmation from Afreqa** |
| **Env WhatsApp Phone** | `"+254743836164"` (`WHATSAPP_PHONE`) | `.env.example` | **Confirm with Afreqa** |

---

## 3. Critical Festival Policies (Must Confirm with Afreqa — Never Invented)

| Policy / Rule | Current Placeholder Assumption | Real Policy Requirement from Afreqa | Action Item |
|---|---|---|---|
| **Refund Policy** | HustleSasa standard policy: "All ticket sales are final and non-refundable unless the event is cancelled." | Official Afreqa / HustleSasa refund and postponement policy | **Confirm with Afreqa Team** |
| **Age Policy** | Strict 18+ policy with mandatory government ID / passport check at gate | Official age limit and acceptable identification forms | **Confirm with Afreqa Team** |
| **Door & Gate Policy** | Doors open 18:00, last entry 02:00, no pass-outs | Confirmed entry times and re-entry / pass-out rules | **Confirm with Afreqa Team** |
| **Prohibited Items** | Standard list: outside food/drinks, weapons, illicit substances, professional camera rigs without press pass | Afreqa venue security prohibited items list | **Confirm with Afreqa Team** |
| **Parking & Transport** | Dedicated on-site parking + designated Uber / Bolt drop-off & pick-up zone | Venue-specific parking fees, designated rideshare location | **Confirm with Afreqa Team** |
| **Health & Safety** | On-site medics, emergency medical tent, earplugs available at merchandise booth | Medical partner name, security protocols, accessibility accommodations | **Confirm with Afreqa Team** |

---

## 4. Copy & Editorial Text

| Page / Section | Current Placeholder Text | Notes / Action Item |
|---|---|---|
| **About Page** | Festival fantasy origin story and mission statement for electronic music in East Africa | Afreqa team to review and provide authentic founder story |
| **Homepage Hero & Experience Pillars (`DRAFT`)** | `"Kenya's Hub for Electronic Dance Music"`, `"The Afreqa Experience"`, `"Monumental Scale. Uncompromising Sound."`, `"Progressive EDM & Festival Anthems"`, `"Community & Connection"`, `"Kenya's Electronic Music Hub"` | **DRAFT** — replaced event-specific / third-party Tomorrowland copy; needs Afreqa approval |
| **FAQ Page (DB-seeded `FaqItem` rows)** | Searchable policy answers (refunds, 18+ ID, gate hours, prohibited items, dress code, parking, WhatsApp, tickets, VIP tables, artists, privacy) | **Confirm with Afreqa** |
| **Track of the Week Unconfirmed Copy** | Removed unconfirmed `"WEEK 44"`, `"Original Club Edit"`, `"F# Minor"` labels from `/music` | **Confirm with Afreqa** before adding to `TrackOfTheWeek.note` |
| **Tomorrowland Mentions Outside Event Titles/Slugs** | `apps/web/src/app/layout.tsx` (lines 18, 22, 26, 27, 37), `apps/web/src/app/(public)/about/page.tsx` (lines 20, 22, 36, 72, 78, 164, 172, 360, 366, 387, 451), `apps/web/src/app/(public)/partners/page.tsx` (line 153), `apps/web/src/app/go/tickets/[slug]/route.ts` (line 137), `apps/web/src/components/festival/Footer.tsx` (fallback when `site.footerTagline` unset), `apps/web/src/components/admin/EventForm.tsx` (line 276 placeholder), `apps/web/src/components/admin/PlaylistsManager.tsx` (line 288 placeholder), `packages/core/src/mailer/templates.ts` (line 3 comment) | **Confirm with Afreqa** |
| **Contact Form Topics** | General Enquiries, Sponsorship & Partnerships, Artist Bookings, Media & Press | Recipient email addresses configured in site settings |
| **Privacy Policy & Terms** | KDPA 2019-aligned privacy terms & cookie notice | Afreqa legal review prior to production launch |

---

## 5. Merch Shop (Feature-Flagged OFF — DEMO_MODE for Showcase)

| Item | Placeholder Value | Notes |
|---|---|---|
| **Products** | "Afreqa Signature Oversized Rave Hoodie", "Afreqa Chrome Acid Tee", "Afreqa Bucket Hat" | License-free 3D apparel mockups; enabled in `DEMO_MODE=true` |
| **Pricing & Stock** | Sample KES pricing with variant matrix (S, M, L, XL, XXL) | Managed in Admin |
| **Delivery Fees** | Nairobi Courier (KES 300), Rest of Kenya (KES 600), Event Booth Pickup (Free) | Admin configurable |

---

## 6. Sampled Palette Swatches from `assets/brand/logo.jpg`

The following exact color values were sampled directly from `assets/brand/logo.jpg` via pixel analysis:

| Swatch Name | Sampled Hex | RGB Values | Role in Design System |
|---|---|---|---|
| **Canvas Deep Sky** | `#162229` | `22, 34, 41` | Deep slate/midnight canvas with subtle cool undertone |
| **Crowd Night Shadow** | `#0B0504` | `11, 5, 4` | Deepest background base & card backgrounds |
| **Stage Dark Foliage** | `#24201D` | `36, 32, 29` | Warm dark neutral for borders and card surfaces |
| **Africa Frequency Bars**| `#B6B5B5` | `182, 181, 181` | Metallic silver for icons, secondary text, and divider lines |
| **Chrome High Reflection**| `#EDECEC` | `237, 236, 236` | Specular chrome highlight for primary headings & hero typography |
| **Chrome Metallic Mid** | `#ADADAC` | `173, 173, 172` | Brushed silver for buttons, badges, and active states |
| **Dark 3D Bevel Edge** | `#261E1D` | `38, 30, 29` | Drop shadow and border bevel for metallic card effects |
| **Warm Amber Stage Light**| `#372308` | `55, 35, 8` | Warm gold/amber accent for VIP ticket phases and countdown |
| **Festival Crimson Light** | `#370609` | `55, 6, 9` | Neon laser crimson for alerts and urgent "Sold Out" badges |

---

*Last Updated: 2026-10-28 by Antigravity*
