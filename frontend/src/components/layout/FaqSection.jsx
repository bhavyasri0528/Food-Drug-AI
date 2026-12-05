import { useState } from 'react';
import { HelpCircle, Plus, Minus } from 'lucide-react';
import { Card } from '../ui';

const FAQS = [
  {
    q: 'What does Class 0 / 1 / 2 actually mean?',
    a: 'Negative, Positive, and Non-significant are labels from the training data. Positive means the model selected the interaction label without a recorded CYP conflict. It does not show a benefit. A Non-significant label can miss an interaction.',
  },
  {
    q: 'Should I type a whole food or a compound?',
    a: 'Choose Food compound for a molecule such as naringin. Choose Whole food for grapefruit. Whole-food mode checks selected compounds in the food and shows which results contributed.',
  },
  {
    q: 'How should I read the risk index (0–100)?',
    a: 'The index combines the three class scores using fixed weights. It is a research display. There are no validated thresholds for prescribing, monitoring, or changing a dose.',
  },
  {
    q: 'What does the amount control show?',
    a: 'The amount control illustrates how a fixed multiplier changes an index. It does not measure blood levels or predict how a serving affects someone.',
  },
  {
    q: 'Can I rely on this for treatment decisions?',
    a: 'This tool supports research and education. A clinical assessment needs patient history, doses, and independent evidence. A pharmacist or clinician can review a specific treatment question.',
  },
];

export default function FaqSection() {
  const [open, setOpen] = useState(0);

  return (
    <section id="guide" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 md:px-8 md:py-16">
      <Card className="p-5 sm:p-8 md:p-10">
        <div className="mb-2 flex items-center gap-2">
          <HelpCircle size={15} className="text-accent" />
          <span className="font-mono text-xs uppercase tracking-wide text-accent">
            Interactive field guide
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Understand every result
        </h1>
        <p className="mt-2 mb-7 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Expand any question for a plain-language explanation of the classes, the risk index, and
          the limits of the model.
        </p>

        <div className="divide-y divide-white/5 border-y border-bg-border">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="group flex w-full items-center justify-between gap-4 py-4 text-left cursor-pointer"
                >
                  <span className={`text-base font-medium transition-colors ${isOpen ? 'text-ink' : 'text-stone-light group-hover:text-ink'}`}>
                    {f.q}
                  </span>
                  <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    isOpen ? 'border-accent/40 bg-accent/15 text-accent-light' : 'border-bg-border text-stone'
                  }`}>
                    {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                  </span>
                </button>
                <div
                  className={`grid transition-all duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] pb-5 opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-3xl text-sm leading-relaxed text-ink-muted">
                      {f.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </section>
  );
}
