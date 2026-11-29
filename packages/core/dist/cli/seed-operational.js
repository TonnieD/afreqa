"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runOperationalSeed = runOperationalSeed;
const index_js_1 = require("../../generated/prisma/index.js");
async function runOperationalSeed(prisma, options) {
    const hustleSasaUrl = options.hustleSasaUrl ||
        process.env.HUSTLESASA_STORE_URL ||
        "https://afreqamusicfestival.hustlesasa.shop/";
    if (!options.dryRun && !options.confirm) {
        throw new Error("Refusing to write without --confirm. Run with --dry-run to preview or --confirm to execute.");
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
    const summary = {
        dryRun: options.dryRun,
        counts: {
            siteSettings: settings.length,
            artists: artists.length,
            events: eventsData.length,
            ticketPhases: eventsData.reduce((acc, e) => acc + e.phases.length, 0),
            eventArtists: eventsData.reduce((acc, e) => acc + e.lineupSlots.length, 0),
            faqs: faqs.length,
            partners: partners.length,
        },
    };
    if (options.dryRun) {
        return summary;
    }
    for (const s of settings) {
        await prisma.siteSetting.upsert({
            where: { key: s.key },
            update: { value: s.value, description: s.description },
            create: s,
        });
    }
    const artistBySlug = new Map();
    for (const a of artists) {
        const record = await prisma.artist.upsert({
            where: { slug: a.slug },
            update: { name: a.name, bio: a.bio, genres: a.genres, isFictional: a.isFictional },
            create: a,
        });
        artistBySlug.set(a.slug, record.id);
    }
    for (const evt of eventsData) {
        const { phases, lineupSlots, ...eventFields } = evt;
        const savedEvent = await prisma.event.upsert({
            where: { slug: evt.slug },
            update: eventFields,
            create: eventFields,
        });
        // Idempotent TicketPhase sync by (eventId, name)
        for (const tp of phases) {
            const existingPhase = await prisma.ticketPhase.findFirst({
                where: { eventId: savedEvent.id, name: tp.name },
            });
            if (existingPhase) {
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
            else {
                await prisma.ticketPhase.create({
                    data: {
                        eventId: savedEvent.id,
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
        for (const slot of lineupSlots) {
            const artistId = artistBySlug.get(slot.artistSlug);
            if (!artistId)
                continue;
            await prisma.eventArtist.upsert({
                where: {
                    eventId_artistId: {
                        eventId: savedEvent.id,
                        artistId,
                    },
                },
                update: {
                    stageName: slot.stageName,
                    setStartTime: slot.setStartTime,
                    setEndTime: slot.setEndTime,
                    sortOrder: slot.sortOrder,
                },
                create: {
                    eventId: savedEvent.id,
                    artistId,
                    stageName: slot.stageName,
                    setStartTime: slot.setStartTime,
                    setEndTime: slot.setEndTime,
                    sortOrder: slot.sortOrder,
                },
            });
        }
    }
    for (const f of faqs) {
        const existing = await prisma.faqItem.findFirst({ where: { question: f.question } });
        if (existing) {
            await prisma.faqItem.update({ where: { id: existing.id }, data: f });
        }
        else {
            await prisma.faqItem.create({ data: f });
        }
    }
    for (const p of partners) {
        const existing = await prisma.partner.findFirst({ where: { name: p.name } });
        if (existing) {
            await prisma.partner.update({ where: { id: existing.id }, data: p });
        }
        else {
            await prisma.partner.create({ data: p });
        }
    }
    return summary;
}
async function main() {
    const args = process.argv.slice(2);
    const dryRun = args.includes("--dry-run");
    const confirm = args.includes("--confirm");
    if (!dryRun && !confirm) {
        console.error("❌ Refusing to write without --confirm. Run with --dry-run to preview counts or --confirm to apply.");
        process.exit(1);
    }
    const prisma = new index_js_1.PrismaClient();
    try {
        const result = await runOperationalSeed(prisma, { dryRun, confirm });
        if (result.dryRun) {
            console.log("🔍 [DRY RUN] Operational seed plan (0 writes performed):");
        }
        else {
            console.log("✅ Operational seed completed (idempotent upserts):");
        }
        console.table(result.counts);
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