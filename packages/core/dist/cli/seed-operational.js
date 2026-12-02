"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeFaqQuestion = normalizeFaqQuestion;
exports.runOperationalSeed = runOperationalSeed;
const index_js_1 = require("../../generated/prisma/index.js");
function normalizeFaqQuestion(q) {
    return q.trim().toLowerCase().replace(/\s+/g, " ");
}
async function runOperationalSeed(prisma, options) {
    const hustleSasaUrl = options.hustleSasaUrl ||
        process.env.HUSTLESASA_STORE_URL ||
        "https://afreqamusicfestival.hustlesasa.shop/";
    if (!options.dryRun && !options.confirm) {
        throw new Error("Refusing to write without --confirm. Run with --dry-run to preview or --confirm to execute.");
    }
    const existingEventCount = typeof prisma.event?.count === "function" ? await prisma.event.count() : 0;
    const existingFaqCount = typeof prisma.faqItem?.count === "function" ? await prisma.faqItem.count() : 0;
    const hasExistingData = existingEventCount > 0 || existingFaqCount > 0;
    if (hasExistingData && !options.allowExistingData && !options.dryRun) {
        throw new Error(`Refusing to seed: target database already contains existing content (${existingEventCount} Event rows, ${existingFaqCount} FaqItem rows). Pass --allow-existing-data together with --confirm to proceed.`);
    }
    const settings = [
        {
            key: "shop.enabled",
            value: "false",
            description: "Controls visibility of the merchandise shop routes and navigation",
        },
        {
            key: "hustlesasa.url",
            value: hustleSasaUrl,
            description: "Primary external HustleSasa ticket storefront link",
        },
        {
            key: "whatsapp.community_url",
            value: "https://whatsapp.com/channel/0029VbAYtdlCcW4lOTonkS0h",
            description: "Official Afreqa WhatsApp Channel invite link",
        },
        {
            key: "chronicles.maxPast",
            value: "3",
            description: "Maximum number of past events shown in Past Chronicles (0-12)",
        },
        {
            key: "community.enabled",
            value: "true",
            description: "Controls visibility of the EDM Events This Week community section",
        },
        {
            key: "music.pastPicksVisible",
            value: "true",
            description: "Show past Track of the Week picks on /music",
        },
        {
            key: "gallery.featuredVideoEnabled",
            value: "false",
            description: "Controls visibility of the Featured After-Movie video on /gallery",
        },
        {
            key: "site.instagramUrl",
            value: "https://instagram.com/afreqa_",
            description: "Official Afreqa Instagram profile URL",
        },
        {
            key: "site.tiktokUrl",
            value: "https://tiktok.com/@afreqa_",
            description: "Official Afreqa TikTok profile URL",
        },
        {
            key: "site.xUrl",
            value: "https://x.com/afreqa_",
            description: "Official Afreqa X profile URL",
        },
        {
            key: "site.youtubeUrl",
            value: "https://youtube.com/@afreqanairobi",
            description: "Official Afreqa YouTube channel URL",
        },
        {
            key: "site.whatsappChannelUrl",
            value: "https://whatsapp.com/channel/0029VbAYtdlCcW4lOTonkS0h",
            description: "Official Afreqa WhatsApp Channel URL",
        },
        {
            key: "site.footerTagline",
            value: "Kenya's Hub for Electronic Dance Music.",
            description: "Short tagline displayed in the site footer",
        },
    ];
    const artists = [
        {
            name: "Coco Kahi",
            slug: "coco-kahi",
            bio: "High-energy selector driving heavy melodic techno and electronic rhythms.",
            genres: ["Melodic Techno", "Progressive House"],
            isFictional: false,
        },
        {
            name: "Mike Muema",
            slug: "mike-muema",
            bio: "Nairobi club maestro crafting transcendent basslines and seamless B2B energy.",
            genres: ["Techno", "Peak-Time EDM"],
            isFictional: false,
        },
        {
            name: "Nayäkaze",
            slug: "nayakaze",
            bio: "Atmospheric, emotive electronic anthems infused with deep percussive grooves.",
            genres: ["Deep Melodic", "Progressive House"],
            isFictional: false,
        },
        {
            name: "Shock",
            slug: "shock",
            bio: "Driving drops, fast-tempo rave cuts, and relentless dancefloor energy.",
            genres: ["EDM", "Club Rave"],
            isFictional: false,
        },
        {
            name: "Ryte",
            slug: "ryte",
            bio: "Precision electronic mixing and electrifying mainstage drops.",
            genres: ["Dance", "Electronic"],
            isFictional: false,
        },
        {
            name: "Z4V3",
            slug: "z4v3",
            bio: "Polyrhythmic sub-bass fused with modern dance floor anthems.",
            genres: ["Peak-Time EDM", "Electro"],
            isFictional: false,
        },
        {
            name: "Alex Gvng Gvng",
            slug: "alex-gvng-gvng",
            bio: "High-octane party starter known for explosive festival energy.",
            genres: ["Mainstage", "Electronic"],
            isFictional: false,
        },
        {
            name: "The Arkitekt",
            slug: "the-arkitekt",
            bio: "Sonic architect crafting deep opening atmospheres.",
            genres: ["Support", "Deep House"],
            isFictional: false,
        },
        {
            name: "DJ Myth",
            slug: "dj-myth",
            bio: "Warmup maestro transitioning the early evening into nocturnal rave territory.",
            genres: ["Support", "Tech House"],
            isFictional: false,
        },
    ];
    const eventsData = [
        {
            slug: "tomorrowland-nye",
            title: "Nairobi's Ultimate Tomorrowland New Year's Eve Festival",
            tagline: "Nairobi's Ultimate Tomorrowland New Year's Eve Festival • The Grand 2026 Countdown",
            description: "Afreqa presents Nairobi's Ultimate Tomorrowland New Year's Eve Festival. Step into the monumental 2026 midnight countdown with high-velocity electronic dance music, massive stage architecture, and Nairobi's finest soundsystem. Official tickets live on HustleSasa.",
            pastSummary: null,
            posterUrl: "static:/images/afreqa-nye-banner.jpg",
            heroImageUrl: "static:/images/afreqa-live-crowd.jpg",
            isFeatured: false,
            photosUrl: null,
            lineupDroppingSoon: true,
            date: new Date("2026-12-31T18:00:00+03:00"),
            doorsOpen: "18:00",
            doorsClose: "06:00",
            venueName: "Parklands Road, Westlands",
            venueAddress: "Westlands, Nairobi, Kenya",
            googleMapsUrl: "https://maps.google.com/?q=Parklands+Road+Westlands+Nairobi",
            transportInfo: "Dedicated drop-off zone on Parklands Road. Secure parking available on-site.",
            agePolicy: "Strictly 18+ with original National ID or valid passport required at gate.",
            refundPolicy: "Refer to HustleSasa ticket terms: all sales are final unless the event is cancelled.",
            ticketingMode: index_js_1.TicketingMode.EXTERNAL,
            externalTicketUrl: hustleSasaUrl,
            status: index_js_1.EventStatus.PUBLISHED,
            phases: [
                {
                    name: "Early Bird Rave Pass",
                    description: "Standard NYE Festival Admission • 6PM till 6AM",
                    priceKes: 1500,
                    status: index_js_1.TicketPhaseStatus.SOLD_OUT,
                    externalUrl: hustleSasaUrl,
                    sortOrder: 0,
                },
                {
                    name: "Advance Ticket",
                    description: "Guaranteed NYE entry • Fast-track turnstile access",
                    priceKes: 2500,
                    status: index_js_1.TicketPhaseStatus.ON_SALE,
                    externalUrl: hustleSasaUrl,
                    sortOrder: 1,
                },
                {
                    name: "VIP Festival Pass",
                    description: "Elevated stage platform • Private bar & premium amenities",
                    priceKes: 5000,
                    status: index_js_1.TicketPhaseStatus.ON_SALE,
                    externalUrl: hustleSasaUrl,
                    sortOrder: 2,
                },
            ],
            lineupSlots: [],
        },
        {
            slug: "halloween-alloy",
            title: "Afreqa Nairobi: A Tomorrowland Halloween XP",
            tagline: "A Tomorrowland Halloween Experience • Alloy Bar & Lounge",
            description: "Afreqa presents A Tomorrowland Halloween XP at Alloy Bar & Lounge. High-energy electronic dance music, mind-altering production, and monumental B2B sets. Dress Code: Halloween Creative Costumes.",
            pastSummary: "High-octane rave crowd, creative Halloween costumes, and midnight B2B sets under the Alloy lights.",
            posterUrl: "static:/images/afreqa-halloween-alloy.jpg",
            heroImageUrl: null,
            isFeatured: false,
            photosUrl: "https://drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA",
            lineupDroppingSoon: false,
            date: new Date("2026-10-24T19:00:00+03:00"),
            doorsOpen: "19:00",
            doorsClose: "05:00",
            venueName: "Alloy Bar & Lounge",
            venueAddress: "Nairobi, Kenya",
            googleMapsUrl: "https://maps.google.com/?q=Alloy+Bar+and+Lounge+Nairobi",
            transportInfo: "Ample secure parking on-site. Designated Uber/Bolt drop-off portal at main entry.",
            agePolicy: "Strictly 18+ with original National ID or valid passport required at gate.",
            refundPolicy: "Refer to HustleSasa ticket terms: all sales are final unless the event is cancelled.",
            ticketingMode: index_js_1.TicketingMode.EXTERNAL,
            externalTicketUrl: null,
            status: index_js_1.EventStatus.PUBLISHED,
            phases: [
                {
                    name: "Rave Pass",
                    description: null,
                    priceKes: 1000,
                    status: index_js_1.TicketPhaseStatus.SOLD_OUT,
                    externalUrl: null,
                    sortOrder: 0,
                },
                {
                    name: "Advance Ticket",
                    description: null,
                    priceKes: 1500,
                    status: index_js_1.TicketPhaseStatus.SOLD_OUT,
                    externalUrl: null,
                    sortOrder: 1,
                },
            ],
            lineupSlots: [
                { artistSlug: "coco-kahi", stageName: "Alloy Mainstage", setStartTime: "02:00", setEndTime: "04:00", sortOrder: 0 },
                { artistSlug: "mike-muema", stageName: "Alloy Mainstage", setStartTime: "02:00", setEndTime: "04:00", sortOrder: 1 },
                { artistSlug: "nayakaze", stageName: "Alloy Mainstage", setStartTime: "00:30", setEndTime: "02:00", sortOrder: 2 },
                { artistSlug: "shock", stageName: "Alloy Mainstage", setStartTime: "23:00", setEndTime: "00:30", sortOrder: 3 },
                { artistSlug: "ryte", stageName: "Alloy Mainstage", setStartTime: "23:00", setEndTime: "00:30", sortOrder: 4 },
                { artistSlug: "z4v3", stageName: "Alloy Mainstage", setStartTime: "21:30", setEndTime: "23:00", sortOrder: 5 },
                { artistSlug: "alex-gvng-gvng", stageName: "Alloy Mainstage", setStartTime: "21:30", setEndTime: "23:00", sortOrder: 6 },
                { artistSlug: "the-arkitekt", stageName: "Support Floor", setStartTime: "19:00", setEndTime: "21:30", sortOrder: 7 },
                { artistSlug: "dj-myth", stageName: "Support Floor", setStartTime: "19:00", setEndTime: "21:30", sortOrder: 8 },
            ],
        },
        {
            slug: "solstice-2025",
            title: "Afreqa Solstice 2025",
            tagline: "The Summer Solstice Celebration",
            description: "",
            pastSummary: null,
            posterUrl: null,
            heroImageUrl: null,
            isFeatured: false,
            photosUrl: null,
            lineupDroppingSoon: false,
            date: new Date("2025-12-20T18:00:00Z"),
            doorsOpen: null,
            doorsClose: null,
            venueName: "Alchemist / Ngong Racecourse",
            venueAddress: "Nairobi, Kenya",
            googleMapsUrl: null,
            transportInfo: null,
            agePolicy: null,
            refundPolicy: null,
            ticketingMode: index_js_1.TicketingMode.EXTERNAL,
            externalTicketUrl: null,
            status: index_js_1.EventStatus.PUBLISHED,
            phases: [],
            lineupSlots: [],
        },
    ];
    const faqs = [
        {
            question: "What is the age restriction for Afreqa?",
            answer: "Afreqa is strictly an 18+ event. Original physical National ID, Alien ID, or valid Passport is required at the gates. Photocopies or mobile photos are not accepted.",
            category: index_js_1.FaqCategory.POLICIES,
            sortOrder: 1,
        },
        {
            question: "How do tickets work?",
            answer: "Tickets are sold online through our official ticketing partner HustleSasa. After purchasing, you will receive an e-ticket with a secure QR code on email/SMS to scan at the gate.",
            category: index_js_1.FaqCategory.TICKETING,
            sortOrder: 2,
        },
        {
            question: "What is the refund policy?",
            answer: "All ticket purchases are non-refundable in accordance with HustleSasa ticket guidelines. If an event is postponed or cancelled, tickets automatically transfer to the rescheduled date or are refunded per organizer notice.",
            category: index_js_1.FaqCategory.POLICIES,
            sortOrder: 3,
        },
        {
            question: "What items are prohibited?",
            answer: "Outside alcohol/food, weapons of any nature, illegal substances, fireworks, laser pointers, and unaccredited professional video cameras are strictly forbidden.",
            category: index_js_1.FaqCategory.VENUE,
            sortOrder: 4,
        },
        {
            question: "Is there parking and rideshare pickup?",
            answer: "Yes, secure on-site parking is available. A dedicated Uber / Bolt ride-share pickup lounge operates outside Gate B throughout the night.",
            category: index_js_1.FaqCategory.TRANSPORT,
            sortOrder: 5,
        },
        {
            question: "Where can I purchase authentic Afreqa tickets?",
            answer: "All official Afreqa tickets are exclusively sold online through our verified HustleSasa partner shop (https://afreqamusicfestival.hustlesasa.shop/). Each ticket delivers a unique, tamper-evident cryptographic QR code. We do NOT issue physical paper tickets in advance and do NOT recognize third-party unofficial resellers.",
            category: index_js_1.FaqCategory.TICKETING,
            sortOrder: 6,
        },
        {
            question: "What is your refund and cancellation policy?",
            answer: "Per standard event policy, all ticket sales are strictly final and non-refundable. If an event is postponed or cancelled due to force majeure, tickets will automatically remain valid for the rescheduled date or refunds will be processed via HustleSasa according to the announced organizer timeline.",
            category: index_js_1.FaqCategory.TICKETING,
            sortOrder: 7,
        },
        {
            question: "Do ticket prices increase as the event approaches?",
            answer: "Yes. Tickets are released in strictly capped allocations: Early Bird, Phase 1 General, and Final Release. Once an allocation sells out, the next price tier opens automatically. We strongly encourage locking in Early Bird allocations to secure the best pricing.",
            category: index_js_1.FaqCategory.TICKETING,
            sortOrder: 8,
        },
        {
            question: "What is the age restriction to enter Afreqa?",
            answer: "Afreqa is strictly an 18+ event. You MUST present an original physical government-issued identification document at the gate (Kenya National ID, Valid Passport, or Valid Driver’s License). Student IDs, birth certificates, and digital smartphone screenshots are NOT accepted by gate security under any circumstances.",
            category: index_js_1.FaqCategory.POLICIES,
            sortOrder: 9,
        },
        {
            question: "What time do doors open and what time is last entry?",
            answer: "Gates open at 18:00 EAT. Security and turnstiles operate throughout the night, with strict last entry at 02:00 EAT. Once gates close at 02:00, no further admissions will be processed even with a valid ticket.",
            category: index_js_1.FaqCategory.POLICIES,
            sortOrder: 10,
        },
        {
            question: "Are pass-outs (leaving and returning) allowed?",
            answer: "No. To maintain the highest security standard and crowd perimeter integrity, pass-outs are strictly forbidden. When your QR code is scanned and you cross the turnstiles, exiting the festival terminates your entry. Re-entry requires purchasing a new ticket if capacity allows.",
            category: index_js_1.FaqCategory.POLICIES,
            sortOrder: 11,
        },
        {
            question: "Is there secure parking available at the venue?",
            answer: "Yes. Secure, illuminated on-site parking is available with 24/7 private security guards. However, parking capacity is limited. We strongly advocate taking Uber, Bolt, or carpooling to reduce traffic and ensure a stress-free departure.",
            category: index_js_1.FaqCategory.TRANSPORT,
            sortOrder: 12,
        },
        {
            question: "Where is the designated Uber / Bolt pick-up zone?",
            answer: "There is a clearly signposted rideshare drop-off and pickup portal located at the main outer gate perimeter, well-lit with dedicated traffic marshalling to ensure fast vehicle arrivals without blocking festival access.",
            category: index_js_1.FaqCategory.TRANSPORT,
            sortOrder: 13,
        },
        {
            question: "What items are prohibited from entering the festival grounds?",
            answer: "For everyone’s safety, the following are strictly banned: outside food and beverages, alcoholic drinks, illegal narcotics and substances, weapons or sharp objects of any kind, professional camera rigs with detachable lenses (unless accredited with a media press pass), drones, and laser pointers. All attendees are subject to thorough metal detection and bag screening at gate entry.",
            category: index_js_1.FaqCategory.VENUE,
            sortOrder: 14,
        },
        {
            question: "Are there medical personnel on-site?",
            answer: "Yes. Fully equipped emergency medical tents staffed by certified paramedics and ambulance services are stationed on-site throughout the entire duration of the event. If you or a friend feel unwell, dehydrated, or overwhelmed, our medical team provides confidential, non-judgmental care.",
            category: index_js_1.FaqCategory.GENERAL,
            sortOrder: 15,
        },
        {
            question: "Is free drinking water available?",
            answer: "Yes. Free hydration stations are placed across the festival perimeter. You may bring empty reusable plastic water bottles (no glass or metal flasks) to refill freely throughout the night.",
            category: index_js_1.FaqCategory.GENERAL,
            sortOrder: 16,
        },
    ];
    const partners = [
        {
            name: "HustleSasa",
            logoUrl: "/assets/partners/hustlesasa.svg",
            tier: index_js_1.PartnerTier.OFFICIAL,
            sortOrder: 1,
        },
        {
            name: "Nairobi EDM Scene",
            logoUrl: "/assets/partners/nairobi-edm.svg",
            tier: index_js_1.PartnerTier.MEDIA,
            sortOrder: 2,
        },
        {
            name: "Carnivore Grounds",
            logoUrl: "/assets/partners/carnivore.svg",
            tier: index_js_1.PartnerTier.OFFICIAL,
            sortOrder: 3,
        },
    ];
    const albums = [
        {
            slug: "halloween-alloy",
            eventSlug: "halloween-alloy",
            title: "Afreqa Nairobi: A Tomorrowland Halloween XP",
            description: "High-octane rave crowd, creative Halloween costumes, and midnight B2B sets under the Alloy lights.",
            coverUrl: "static:/images/afreqa-halloween-alloy.jpg",
            photosUrl: "https://drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA",
            visibility: index_js_1.AlbumVisibility.PUBLISHED,
            sortOrder: 0,
        },
    ];
    const tracks = [
        {
            title: "Push Up",
            artist: "Creeds",
            provider: index_js_1.TrackProvider.SPOTIFY,
            sourceUrl: "https://open.spotify.com/track/0LUpXQGq7v5r4e25wRkFz5",
            embedId: "0LUpXQGq7v5r4e25wRkFz5",
            note: "Peak-time reverse bass anthem from Rave Alert Records.",
            coverUrl: null,
            startsAt: new Date("2026-10-01T00:00:00+03:00"),
            status: index_js_1.EventStatus.PUBLISHED,
        },
    ];
    const forceUpdate = Boolean(options.forceUpdate);
    const summary = {
        dryRun: options.dryRun,
        forceUpdate,
        wouldRefuseExistingData: hasExistingData && !options.allowExistingData,
        counts: {
            siteSettings: settings.length,
            artists: artists.length,
            events: eventsData.length,
            ticketPhases: eventsData.reduce((acc, e) => acc + e.phases.length, 0),
            eventArtists: eventsData.reduce((acc, e) => acc + e.lineupSlots.length, 0),
            albums: albums.length,
            faqs: faqs.length,
            partners: partners.length,
            tracks: tracks.length,
        },
        inserted: {
            siteSettings: 0,
            artists: 0,
            events: 0,
            ticketPhases: 0,
            eventArtists: 0,
            albums: 0,
            faqs: 0,
            partners: 0,
            tracks: 0,
        },
        skippedExisting: {
            siteSettings: 0,
            artists: 0,
            events: 0,
            ticketPhases: 0,
            eventArtists: 0,
            albums: 0,
            faqs: 0,
            partners: 0,
            tracks: 0,
        },
        diffs: [],
    };
    const diffKeys = (existing, incoming) => {
        const changed = [];
        for (const [k, v] of Object.entries(incoming)) {
            const prev = existing[k];
            const prevStr = prev instanceof Date ? prev.toISOString() : JSON.stringify(prev ?? null);
            const nextStr = v instanceof Date ? v.toISOString() : JSON.stringify(v ?? null);
            if (prevStr !== nextStr) {
                changed.push(k);
            }
        }
        return changed;
    };
    for (const s of settings) {
        const existing = await prisma.siteSetting.findUnique({ where: { key: s.key } });
        if (!existing) {
            summary.inserted.siteSettings += 1;
            if (!options.dryRun) {
                await prisma.siteSetting.create({ data: s });
            }
        }
        else {
            summary.skippedExisting.siteSettings += 1;
            if (forceUpdate) {
                const changed = diffKeys(existing, s);
                if (changed.length > 0) {
                    summary.diffs.push({ model: "SiteSetting", key: s.key, changedFields: changed });
                    if (!options.dryRun) {
                        await prisma.siteSetting.update({
                            where: { key: s.key },
                            data: { value: s.value, description: s.description },
                        });
                    }
                }
            }
        }
    }
    const artistBySlug = new Map();
    for (const a of artists) {
        const existing = await prisma.artist.findUnique({ where: { slug: a.slug } });
        if (!existing) {
            summary.inserted.artists += 1;
            if (!options.dryRun) {
                const created = await prisma.artist.create({ data: a });
                artistBySlug.set(a.slug, created.id);
            }
        }
        else {
            summary.skippedExisting.artists += 1;
            artistBySlug.set(a.slug, existing.id);
            if (forceUpdate) {
                const changed = diffKeys(existing, a);
                if (changed.length > 0) {
                    summary.diffs.push({ model: "Artist", key: a.slug, changedFields: changed });
                    if (!options.dryRun) {
                        await prisma.artist.update({
                            where: { slug: a.slug },
                            data: { name: a.name, bio: a.bio, genres: a.genres, isFictional: a.isFictional },
                        });
                    }
                }
            }
        }
    }
    const eventBySlug = new Map();
    for (const evt of eventsData) {
        const { phases, lineupSlots, ...eventFields } = evt;
        const existingEvent = await prisma.event.findUnique({ where: { slug: evt.slug } });
        let savedEventId = existingEvent?.id ?? null;
        if (!existingEvent) {
            summary.inserted.events += 1;
            if (!options.dryRun) {
                const created = await prisma.event.create({ data: eventFields });
                savedEventId = created.id;
            }
        }
        else {
            summary.skippedExisting.events += 1;
            if (forceUpdate) {
                const changed = diffKeys(existingEvent, eventFields);
                if (changed.length > 0) {
                    summary.diffs.push({ model: "Event", key: evt.slug, changedFields: changed });
                    if (!options.dryRun) {
                        await prisma.event.update({
                            where: { slug: evt.slug },
                            data: eventFields,
                        });
                    }
                }
            }
        }
        if (savedEventId) {
            eventBySlug.set(evt.slug, savedEventId);
        }
        for (const tp of phases) {
            const existingPhase = savedEventId
                ? await prisma.ticketPhase.findFirst({
                    where: { eventId: savedEventId, name: tp.name },
                })
                : null;
            if (!existingPhase) {
                summary.inserted.ticketPhases += 1;
                if (!options.dryRun && savedEventId) {
                    await prisma.ticketPhase.create({
                        data: {
                            eventId: savedEventId,
                            name: tp.name,
                            description: tp.description,
                            priceKes: tp.priceKes,
                            status: tp.status,
                            externalUrl: tp.externalUrl,
                            sortOrder: tp.sortOrder,
                        },
                    });
                }
            }
            else {
                summary.skippedExisting.ticketPhases += 1;
                if (forceUpdate) {
                    const changed = diffKeys(existingPhase, tp);
                    if (changed.length > 0) {
                        summary.diffs.push({
                            model: "TicketPhase",
                            key: `${evt.slug}:${tp.name}`,
                            changedFields: changed,
                        });
                        if (!options.dryRun) {
                            await prisma.ticketPhase.update({
                                where: { id: existingPhase.id },
                                data: {
                                    description: tp.description,
                                    priceKes: tp.priceKes,
                                    status: tp.status,
                                    externalUrl: tp.externalUrl,
                                    sortOrder: tp.sortOrder,
                                },
                            });
                        }
                    }
                }
            }
        }
        for (const slot of lineupSlots) {
            const artistId = artistBySlug.get(slot.artistSlug);
            const existingSlot = savedEventId && artistId
                ? await prisma.eventArtist.findUnique({
                    where: { eventId_artistId: { eventId: savedEventId, artistId } },
                })
                : null;
            if (!existingSlot) {
                summary.inserted.eventArtists += 1;
                if (!options.dryRun && savedEventId && artistId) {
                    await prisma.eventArtist.create({
                        data: {
                            eventId: savedEventId,
                            artistId,
                            stageName: slot.stageName,
                            setStartTime: slot.setStartTime,
                            setEndTime: slot.setEndTime,
                            sortOrder: slot.sortOrder,
                        },
                    });
                }
            }
            else {
                summary.skippedExisting.eventArtists += 1;
                if (forceUpdate) {
                    const slotFields = {
                        stageName: slot.stageName,
                        setStartTime: slot.setStartTime,
                        setEndTime: slot.setEndTime,
                        sortOrder: slot.sortOrder,
                    };
                    const changed = diffKeys(existingSlot, slotFields);
                    if (changed.length > 0) {
                        summary.diffs.push({
                            model: "EventArtist",
                            key: `${evt.slug}:${slot.artistSlug}`,
                            changedFields: changed,
                        });
                        if (!options.dryRun) {
                            await prisma.eventArtist.update({
                                where: { eventId_artistId: { eventId: savedEventId, artistId: artistId } },
                                data: slotFields,
                            });
                        }
                    }
                }
            }
        }
    }
    for (const alb of albums) {
        const existingAlbum = await prisma.album.findUnique({ where: { slug: alb.slug } });
        const eventId = eventBySlug.get(alb.eventSlug) ?? null;
        const albumData = {
            slug: alb.slug,
            eventId,
            title: alb.title,
            description: alb.description,
            coverUrl: alb.coverUrl,
            photosUrl: alb.photosUrl,
            visibility: alb.visibility,
            sortOrder: alb.sortOrder,
        };
        if (!existingAlbum) {
            summary.inserted.albums += 1;
            if (!options.dryRun) {
                await prisma.album.create({ data: albumData });
            }
        }
        else {
            summary.skippedExisting.albums += 1;
            if (forceUpdate) {
                const changed = diffKeys(existingAlbum, albumData);
                if (changed.length > 0) {
                    summary.diffs.push({ model: "Album", key: alb.slug, changedFields: changed });
                    if (!options.dryRun) {
                        await prisma.album.update({ where: { slug: alb.slug }, data: albumData });
                    }
                }
            }
        }
    }
    const existingFaqRows = await prisma.faqItem.findMany({
        select: { id: true, question: true, answer: true, category: true, sortOrder: true },
    });
    const existingFaqByNorm = new Map(existingFaqRows.map((row) => [normalizeFaqQuestion(row.question), row]));
    for (const f of faqs) {
        const norm = normalizeFaqQuestion(f.question);
        const existing = existingFaqByNorm.get(norm);
        if (!existing) {
            summary.inserted.faqs += 1;
            if (!options.dryRun) {
                const created = await prisma.faqItem.create({ data: f });
                existingFaqByNorm.set(norm, created);
            }
        }
        else {
            summary.skippedExisting.faqs += 1;
            if (forceUpdate) {
                const changed = diffKeys(existing, f);
                if (changed.length > 0) {
                    summary.diffs.push({ model: "FaqItem", key: f.question, changedFields: changed });
                    if (!options.dryRun) {
                        await prisma.faqItem.update({ where: { id: existing.id }, data: f });
                    }
                }
            }
        }
    }
    for (const p of partners) {
        const existing = await prisma.partner.findFirst({ where: { name: p.name } });
        if (!existing) {
            summary.inserted.partners += 1;
            if (!options.dryRun) {
                await prisma.partner.create({ data: p });
            }
        }
        else {
            summary.skippedExisting.partners += 1;
            if (forceUpdate) {
                const changed = diffKeys(existing, p);
                if (changed.length > 0) {
                    summary.diffs.push({ model: "Partner", key: p.name, changedFields: changed });
                    if (!options.dryRun) {
                        await prisma.partner.update({ where: { id: existing.id }, data: p });
                    }
                }
            }
        }
    }
    for (const t of tracks) {
        const existing = await prisma.trackOfTheWeek.findFirst({
            where: { title: t.title, artist: t.artist },
        });
        if (!existing) {
            summary.inserted.tracks += 1;
            if (!options.dryRun) {
                await prisma.trackOfTheWeek.create({ data: t });
            }
        }
        else {
            summary.skippedExisting.tracks += 1;
            if (forceUpdate) {
                const changed = diffKeys(existing, t);
                if (changed.length > 0) {
                    summary.diffs.push({
                        model: "TrackOfTheWeek",
                        key: `${t.artist} - ${t.title}`,
                        changedFields: changed,
                    });
                    if (!options.dryRun) {
                        await prisma.trackOfTheWeek.update({ where: { id: existing.id }, data: t });
                    }
                }
            }
        }
    }
    return summary;
}
async function main() {
    const args = process.argv.slice(2);
    const dryRun = args.includes("--dry-run");
    const confirm = args.includes("--confirm");
    const forceUpdate = args.includes("--force-update");
    const allowExistingData = args.includes("--allow-existing-data");
    if (!dryRun && !confirm) {
        console.error("❌ Refusing to write without --confirm. Run with --dry-run to preview counts or --confirm to apply.");
        process.exit(1);
    }
    const prisma = new index_js_1.PrismaClient();
    try {
        const result = await runOperationalSeed(prisma, {
            dryRun,
            confirm,
            forceUpdate,
            allowExistingData,
        });
        if (result.dryRun) {
            console.log(`🔍 [DRY RUN] Operational seed plan (0 writes performed, forceUpdate=${result.forceUpdate}):`);
            if (result.wouldRefuseExistingData) {
                console.log("⚠️  Target database already contains Event or FaqItem rows: --confirm would REFUSE without --allow-existing-data.");
            }
            console.log("Would insert (missing):");
            console.table(result.inserted);
            console.log("Existing (skipped unless --force-update):");
            console.table(result.skippedExisting);
            if (result.forceUpdate) {
                console.log(`Diffs (${result.diffs.length}):`);
                console.table(result.diffs);
            }
        }
        else {
            console.log("✅ Operational seed completed (insert-if-missing):");
            console.table(result.inserted);
            if (result.forceUpdate) {
                console.log(`Updated via --force-update (${result.diffs.length}):`);
                console.table(result.diffs);
            }
        }
    }
    finally {
        await prisma.$disconnect();
    }
}
const isDirectExecution = typeof process !== "undefined" &&
    process.argv[1] &&
    (process.argv[1].endsWith("seed-operational.ts") ||
        process.argv[1].endsWith("seed-operational.js"));
if (isDirectExecution) {
    main().catch((err) => {
        console.error("❌ Operational seed failed:", err);
        process.exit(1);
    });
}
//# sourceMappingURL=seed-operational.js.map