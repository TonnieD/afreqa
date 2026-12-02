import type { ActiveSeason } from "@afreqa/core";

interface HeroHeadlineProps {
  season: ActiveSeason | null;
}

function renderDecoratedWord(
  word: string,
  hatIndices: Set<number>,
  snowIndices: Set<number>,
  gradient?: boolean,
) {
  return word.split("").map((char, idx) => {
    const classes = ["afq-hl-c"];
    if (hatIndices.has(idx)) classes.push("afq-hl-hat");
    if (snowIndices.has(idx)) classes.push("afq-hl-snow");
    if (gradient) classes.push("text-festival-gradient");
    return (
      <span key={`${word}-${idx}`} className={classes.join(" ")}>
        {char}
      </span>
    );
  });
}

export function HeroHeadline({ season }: HeroHeadlineProps) {
  if (!season) {
    return (
      <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl lg:text-8xl tracking-tight text-white max-w-5xl leading-[1.05] drop-shadow-md">
        FEEL THE <span className="text-festival-gradient">FREQUENCY</span>
      </h1>
    );
  }

  return (
    <h1
      data-no-hat="true"
      aria-label="FEEL THE FREQUENCY"
      className="afq-hero-hl font-display font-black text-4xl sm:text-6xl md:text-7xl lg:text-8xl tracking-tight text-white max-w-5xl leading-[1.05] drop-shadow-md"
    >
      <span aria-hidden="true">
        {renderDecoratedWord("FEEL", new Set([0]), new Set([1, 2]))}{" "}
        {renderDecoratedWord("THE", new Set([0]), new Set([2]))}{" "}
        {renderDecoratedWord("FREQUENCY", new Set([0, 8]), new Set([2, 4, 6]), true)}
      </span>
    </h1>
  );
}
