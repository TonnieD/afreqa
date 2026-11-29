import { NextRequest, NextResponse } from "next/server";
import { db, getEventEndTime } from "@afreqa/core";
import { isPastEventHiddenByCap } from "@/lib/public-events";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;

  const dbEvent = await db.event.findFirst({
    where: {
      OR: [{ slug }, { id: slug }],
      status: "PUBLISHED",
    },
  });

  if (!dbEvent || (await isPastEventHiddenByCap(dbEvent.id))) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const startTime = dbEvent.date;
  const endTime = getEventEndTime({ date: dbEvent.date, doorsClose: dbEvent.doorsClose });
  const venueName = dbEvent.venueAddress
    ? `${dbEvent.venueName}, ${dbEvent.venueAddress}`
    : dbEvent.venueName;
  const eventDesc = (dbEvent.description || dbEvent.tagline || dbEvent.title).replace(/\n/g, "\\n");

  const formatICSDate = (date: Date) =>
    date.toISOString().replace(/-|:|\.\d+/g, "");

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Afreqa Nairobi//Festival Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:afreqa-${dbEvent.slug}@afreqa.com`,
    `DTSTAMP:${formatICSDate(new Date())}`,
    `DTSTART:${formatICSDate(startTime)}`,
    `DTEND:${formatICSDate(endTime)}`,
    `SUMMARY:${dbEvent.title}`,
    `DESCRIPTION:${eventDesc}`,
    `LOCATION:${venueName}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${dbEvent.slug}-afreqa.ics"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
