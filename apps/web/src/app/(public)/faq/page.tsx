import React from "react";
import Link from "next/link";
import { HelpCircle, ArrowRight } from "lucide-react";
import { db } from "@afreqa/core";
import { FaqAccordion } from "@/components/festival/FaqAccordion";

export const revalidate = 300;

export const metadata = {
  title: "FAQ & Venue Guidelines | Afreqa Nairobi",
  description:
    "Frequently asked questions about tickets, age restrictions, venue access, parking, safety, and prohibited items.",
};

export default async function FAQPage() {
  let items: Array<{ id: string; category: string; question: string; answer: string }> = [];
  try {
    items = await db.faqItem.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        category: true,
        question: true,
        answer: true,
      },
    });
  } catch {
    items = [];
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-cyan-400 text-xs font-mono font-bold uppercase tracking-widest">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Knowledge Base</span>
        </div>
        <h1 className="font-display font-black text-4xl sm:text-6xl text-white tracking-tight">
          FREQUENTLY ASKED <span className="text-turquoise-gradient">QUESTIONS</span>
        </h1>
        <p className="text-sm sm:text-base text-zinc-300 max-w-xl mx-auto">
          Everything you need to know about tickets, gate admission protocols, venue transit, and
          festival guidelines.
        </p>
      </div>

      <FaqAccordion items={items} />

      <div className="rounded-3xl bg-[#0f1117]/80 border border-white/10 p-8 text-center space-y-4">
        <h3 className="font-display font-bold text-xl text-white">Still have questions?</h3>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
          Our support desk responds to general inquiries, ticketing issues, and accessibility
          requests within 24 hours.
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs uppercase tracking-wider transition"
        >
          <span>Contact Afreqa Team</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
