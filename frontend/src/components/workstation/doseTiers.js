export const DOSAGE_TIERS = [
  {
    id: 'trace',
    label: 'Lower multiplier',
    multiplier: 0.35,
    tone: 'accent',
    desc: 'Scale the starting index down.',
  },
  {
    id: 'standard',
    label: 'Baseline',
    multiplier: 1.0,
    tone: 'brass',
    desc: 'Keep the original index.',
  },
  {
    id: 'megadose',
    label: 'Higher multiplier',
    multiplier: 2.4,
    tone: 'danger',
    desc: 'Scale the starting index up.',
  },
];
