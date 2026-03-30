import { cn } from "@/lib/utils";

interface MarqueeProps {
  text: string;
  className?: string;
}

export function Marquee({ text, className }: MarqueeProps) {
  // We duplicate the text array twice to create a seamless loop
  const items = Array.from({ length: 12 }).fill(text) as string[];

  return (
    <div className={cn("overflow-hidden whitespace-nowrap flex w-full", className)}>
      <div className="animate-marquee inline-flex whitespace-nowrap items-center">
        {items.map((item, i) => (
          <span key={`first-${i}`} className="mx-6 text-sm tracking-[0.3em] font-medium uppercase opacity-80">
            {item} •
          </span>
        ))}
      </div>
      <div className="animate-marquee inline-flex whitespace-nowrap items-center" aria-hidden="true">
        {items.map((item, i) => (
          <span key={`second-${i}`} className="mx-6 text-sm tracking-[0.3em] font-medium uppercase opacity-80">
            {item} •
          </span>
        ))}
      </div>
    </div>
  );
}
