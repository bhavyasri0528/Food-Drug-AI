// Example pairings shown under the query form, one set per analysis mode.
// Every preset below was verified against the live model — the badge always
// matches what the corresponding run returns.

export const BENCHMARK_PRESETS = [
  {
    id: 'simvastatin-quercetin',
    label: 'Simvastatin × Quercetin',
    drug: 'Simvastatin',
    food: 'Quercetin',
    desc: 'CYP3A4/2C19 blockade by a flavonoid → myopathy risk',
    expected: 'Class 0 / Negative',
    badgeColor: 'border-danger/40 text-danger bg-danger/10'
  },
  {
    id: 'tetracycline-calcium',
    label: 'Tetracycline × Calcium',
    drug: 'Tetracycline',
    food: 'Calcium',
    desc: 'Chelation cuts absorption — separate dosing times',
    expected: 'Class 1 / Positive',
    badgeColor: 'border-safe/40 text-safe bg-safe/10'
  },
  {
    id: 'metformin-berberine',
    label: 'Metformin × Berberine',
    drug: 'Metformin',
    food: 'Berberine',
    desc: 'Synergistic AMPK activation & glycemic shifts',
    expected: 'Class 1 / Positive',
    badgeColor: 'border-safe/40 text-safe bg-safe/10'
  },
  {
    id: 'caffeine-vitc',
    label: 'Caffeine × Ascorbic Acid',
    drug: 'Caffeine',
    food: 'Ascorbic acid',
    desc: 'No meaningful metabolic competition predicted',
    expected: 'Class 2 / Non-significant',
    badgeColor: 'border-white/15 text-stone-light bg-white/5'
  }
];

// Whole-food mode examples — one per class, all verified against the live
// aggregate at top_compounds = 5, 10 and 25 (the selectable range).
export const WHOLE_FOOD_PRESETS = [
  {
    id: 'simvastatin-grapefruit',
    label: 'Simvastatin × Grapefruit',
    drug: 'Simvastatin',
    food: 'Grapefruit',
    desc: 'Grapefruit furanocoumarins block CYP3A4 — the statin accumulates',
    expected: 'Negative',
    badgeColor: 'border-danger/40 text-danger bg-danger/10'
  },
  {
    id: 'tetracycline-yogurt',
    label: 'Tetracycline × Yogurt',
    drug: 'Tetracycline',
    food: 'Yogurt',
    desc: 'Dairy calcium chelates the antibiotic — absorption drops (non-CYP)',
    expected: 'Positive',
    badgeColor: 'border-safe/40 text-safe bg-safe/10'
  },
  {
    id: 'amlodipine-apple',
    label: 'Amlodipine × Apple',
    drug: 'Amlodipine',
    food: 'Apple',
    desc: "Apple's constituents share no metabolic bottleneck with the drug",
    expected: 'Non-significant',
    badgeColor: 'border-white/15 text-stone-light bg-white/5'
  }
];
