const MODES = ['Developer', 'Beginner', 'Step-by-step'] as const;

/**
 * Copies of the mode list in each group. Sized so one group stays wider than
 * an ultra-wide viewport (2560px and up) at the current type size.
 * The marquee duration in landing.css is 16s per copy (256s) so the scroll
 * rate matches the previous 32s cycle, which moved two copies.
 */
const MARQUEE_REPEAT = 16;

const MARQUEE_ITEMS = Array.from({ length: MARQUEE_REPEAT }, () => MODES).flat();

function MarqueeGroup({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div className="landing-marquee-group" aria-hidden={duplicate || undefined}>
      {MARQUEE_ITEMS.map((mode, index) => (
        <span key={`${mode}-${index}`} className="landing-marquee-item">
          {mode}
        </span>
      ))}
    </div>
  );
}

export function LandingMarquee() {
  return (
    <div className="landing-marquee" aria-hidden>
      <MarqueeGroup />
      <MarqueeGroup duplicate />
    </div>
  );
}