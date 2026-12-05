import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';

export default function ResearchHero({ onExplore }) {
  const section = useRef(null);
  useEffect(() => {
    let context;
    let active = true;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      import('gsap').then(({ gsap }) => {
        if (active) context = gsap.context(() => {
          gsap.from('[data-reveal]', { y: 18, duration: 0.8, stagger: 0.09, ease: 'power3.out' });
        }, section);
      });
    }
    return () => { active = false; context?.revert(); };
  }, []);

  return (
    <section ref={section} className="research-hero" aria-labelledby="research-title">
      <div className="hero-field" aria-hidden="true">
        <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 17 }, (_, i) => (
            <path key={i} d={`M ${-300 + i * 24} 620 C ${210 + i * 14} ${570 - i * 10}, ${60 + i * 22} ${180 + i * 8}, ${540 + i * 23} ${420 + i * 5} S ${1240 + i * 12} ${620 - i * 12}, ${1540 + i * 18} ${80 - i * 10}`} />
          ))}
        </svg>
      </div>
      <div className="hero-copy">
        <p data-reveal className="hero-eyebrow"><span /> Food & medicine, understood together</p>
        <h1 data-reveal id="research-title">The chemistry behind<br /><span>what you take.</span></h1>
        <p data-reveal className="hero-description">Explore how food compounds and medicines interact.<br className="hidden sm:block" /> From molecular structure to the evidence behind each prediction.</p>
        <div data-reveal className="hero-actions">
          <button type="button" onClick={onExplore} className="hero-primary">Explore an interaction <ArrowUpRight size={17} /></button>
          <span className="hero-research-note">Built for research. Open to exploration.</span>
        </div>
      </div>
      <div className="hero-footnote"><span>MOLECULES. MODELS. EVIDENCE.</span><button type="button" onClick={onExplore} aria-label="Go to analysis workspace"><ArrowDown size={17} /></button><span>RESEARCH & EDUCATION ONLY</span></div>
    </section>
  );
}
