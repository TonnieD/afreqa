"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Search, ChevronDown, ChevronUp, HelpCircle, ArrowRight } from "lucide-react";

export interface PublicFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  TICKETING: "Tickets",
  POLICIES: "Gate & Policies",
  VENUE: "Venue & Grounds",
  TRANSPORT: "Travel & Parking",
  GENERAL: "General",
};

export function FaqAccordion({ items }: { items: PublicFaqItem[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const present = Array.from(new Set(items.map((i) => i.category)));
    return ["All", ...present];
  }, [items]);

  const filteredFAQs = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [items, searchQuery, selectedCategory]);

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl bg-[#0f1117]/80 p-12 text-center border border-white/10 space-y-4">
        <HelpCircle className="w-8 h-8 text-cyan-400 mx-auto opacity-70" />
        <p className="text-zinc-300 text-sm">
          No FAQs have been published yet. Reach out to our team directly with any questions.
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cyan-500 text-black font-bold text-xs uppercase tracking-wider"
        >
          <span>Contact Support</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Search Bar */}
      <div className="relative max-w-2xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search questions (e.g. age limit, parking, tickets, refund)..."
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#0f1117]/80 backdrop-blur-md border border-white/10 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 text-white placeholder:text-zinc-500 text-sm focus:outline-none transition-all shadow-xl"
        />
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-mono transition-all ${
              selectedCategory === cat
                ? "bg-cyan-500 text-black font-bold shadow-lg shadow-cyan-500/20"
                : "bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-white/20"
            }`}
          >
            {cat === "All" ? "All" : CATEGORY_LABELS[cat] || cat}
          </button>
        ))}
      </div>

      {/* FAQ Accordion List */}
      <div className="space-y-4">
        {filteredFAQs.length === 0 ? (
          <div className="rounded-2xl bg-[#0f1117]/80 p-10 text-center border border-white/10">
            <p className="text-zinc-400 text-sm">
              No matching questions found for &ldquo;{searchQuery}&rdquo;.
            </p>
          </div>
        ) : (
          filteredFAQs.map((item) => {
            const isOpen = !!openItems[item.id];
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#0f1117]/80 backdrop-blur-md border border-white/10 overflow-hidden transition-all hover:border-cyan-400/30"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
                      {CATEGORY_LABELS[item.category] || item.category}
                    </span>
                    <h3 className="font-display font-bold text-base sm:text-lg text-white">
                      {item.question}
                    </h3>
                  </div>
                  <div className="p-2 rounded-full bg-white/5 text-zinc-400 shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-2 text-sm text-zinc-300 leading-relaxed border-t border-white/5 font-normal">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
