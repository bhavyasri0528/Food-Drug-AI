import CyberCard from '../reactbits/CyberCard';

const DRUG = '#19A7A0';
const FOOD = '#C5A46D';
const BLOCKED = '#E5566B';
const IDLE = '#9AA3B2';
const SURFACE = '#0F1728';
const TEXT = '#E7EDF5';

function Node({ x, y, w, label, sub, color, dashed = false }) {
  return (
    <g>
      <rect
        x={x} y={y} width={w} height={64} rx={10}
        fill={SURFACE}
        stroke={color} strokeWidth={1.5}
        strokeDasharray={dashed ? '5 4' : undefined}
        opacity={dashed ? 0.75 : 1}
      />
      <text x={x + w / 2} y={y + 27} textAnchor="middle" fill={TEXT}
        fontSize={13} fontWeight={600} fontFamily="Geist, sans-serif">
        {label.length > 18 ? `${label.slice(0, 17)}…` : label}
      </text>
      <text x={x + w / 2} y={y + 45} textAnchor="middle" fill={color}
        fontSize={10} fontFamily="'Geist Mono', monospace">
        {sub}
      </text>
    </g>
  );
}

function BlockerPill({ cx, cy, foodName }) {
  const short = (foodName || 'Food').length > 16
    ? `${(foodName || 'Food').slice(0, 15)}…`
    : (foodName || 'Food');
  const w = 220;
  return (
    <g>
      <rect x={cx - w / 2} y={cy - 15} width={w} height={30} rx={15}
        fill="rgba(197,164,109,0.10)" stroke={FOOD} strokeWidth={1} strokeDasharray="4 3" />
      <text x={cx} y={cy + 4} textAnchor="middle" fill={FOOD} fontSize={11} fontWeight={600}
        fontFamily="Geist, sans-serif">
        {short} inhibitor flag
      </text>
    </g>
  );
}

const step = (n, label) => `${n} · ${label}`;

export default function PathwayDiagram({ drugName, foodName, cyp }) {
  const shared = cyp?.shared_enzymes || [];
  const rows = Math.max(shared.length, 1);
  const PITCH = 118;
  const TOP = 52;
  const H = TOP + rows * PITCH + 16;
  const drugX = 8;
  const enzX = 268;
  const outX = 528;
  const nodeW = 184;
  const enzCX = enzX + nodeW / 2;
  const blocked = shared.length > 0;

  return (
    <CyberCard
      glow={blocked ? 'rose' : 'neutral'}
      badge={blocked ? 'Shared lookup flags' : 'Enzyme panel'}
    >
      <div className="p-5 sm:p-6 md:p-7">
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-mono text-xs uppercase tracking-wide text-accent">
              Five-enzyme panel
            </div>
            <h3 className="mt-1 text-lg font-semibold text-ink">Enzyme overlap diagram</h3>
          </div>
          <span className={`self-start rounded-md border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide sm:self-auto ${
            blocked
              ? 'border-danger/40 bg-danger/10 text-danger'
              : 'border-bg-border bg-bg-elevated text-stone-light'
          }`}>
            {blocked
              ? `${shared.length} shared enzy${shared.length > 1 ? 'mes' : 'me'}`
              : 'No overlap recorded'}
          </span>
        </div>

        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-ink-muted">
          {blocked
            ? 'Each row connects a medicine substrate flag with a food inhibitor flag for the same enzyme.'
            : 'The lookup found no enzyme with both flags for this pair.'}
        </p>

        <div className="overflow-x-auto">
          <svg viewBox={`0 0 720 ${H}`} className="h-auto w-full" role="img"
            aria-label={blocked ? 'Shared enzyme flag diagram' : 'Diagram showing no shared enzyme flags'}>
            <defs>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8" fill="none" stroke="#9AA3B2" strokeWidth={1.5} />
              </marker>
              <marker id="arrow-blocked" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8" fill="none" stroke={BLOCKED} strokeWidth={1.5} />
              </marker>
            </defs>

            {/* column captions */}
            <text x={drugX + nodeW / 2} y={22} textAnchor="middle" fill="#8A97A8" fontSize={10}
              fontFamily="'Geist Mono', monospace">
              {step(1, 'PHARMACEUTICAL')}
            </text>
            <text x={enzCX} y={22} textAnchor="middle" fill="#8A97A8" fontSize={10}
              fontFamily="'Geist Mono', monospace">
              {step(2, 'CYP ENZYME')}
            </text>
            <text x={outX + nodeW / 2} y={22} textAnchor="middle" fill="#8A97A8" fontSize={10}
              fontFamily="'Geist Mono', monospace">
              {step(3, 'LOOKUP RESULT')}
            </text>

            {(shared.length > 0 ? shared : [null]).map((enz, i) => {
              const rowTop = TOP + i * PITCH;
              const nodeY = rowTop + 42;
              const midY = nodeY + 32;
              const rowBlocked = Boolean(enz);
              return (
                <g key={enz || 'clear'}>
                  {/* medicine repeated on every row so each row reads standalone */}
                  <Node x={drugX} y={nodeY} w={nodeW} label={drugName || 'Drug'}
                    sub="medicine record" color={DRUG} />

                  {/* drug -> enzyme */}
                  <line x1={drugX + nodeW} y1={midY} x2={enzX} y2={midY}
                    stroke={rowBlocked ? BLOCKED : IDLE} strokeWidth={rowBlocked ? 2 : 1.5}
                    className={rowBlocked ? undefined : 'flow-dash'}
                    markerEnd={rowBlocked ? 'url(#arrow-blocked)' : 'url(#arrow)'} />

                  {/* the exit */}
                  <Node x={enzX} y={nodeY} w={nodeW}
                    label={enz ? `CYP${enz}` : 'Five CYPs'}
                    sub={enz ? 'FLAGGED' : 'unshared'}
                    color={enz ? BLOCKED : IDLE} dashed={!enz} />

                  {/* food blocker sits in its own lane above the exit */}
                  {rowBlocked && (
                    <g>
                      <BlockerPill cx={enzCX} cy={rowTop + 14} foodName={foodName} />
                      <line x1={enzCX} y1={rowTop + 29} x2={enzCX} y2={nodeY}
                        stroke={BLOCKED} strokeWidth={1.5} strokeDasharray="3 3" />
                    </g>
                  )}

                  {/* outcome */}
                  {rowBlocked ? (
                    <g>
                      <line x1={enzX + nodeW} y1={midY} x2={outX} y2={midY}
                        stroke={BLOCKED} strokeWidth={2} strokeDasharray="4 4" />
                      <circle cx={(enzX + nodeW + outX) / 2} cy={midY} r={10}
                        fill={SURFACE} stroke={BLOCKED} strokeWidth={1.5} />
                      <text x={(enzX + nodeW + outX) / 2} y={midY + 5} textAnchor="middle"
                        fill={BLOCKED} fontSize={13} fontWeight={700}>✕</text>
                      <text x={(enzX + nodeW + outX) / 2} y={midY + 28} textAnchor="middle"
                        fill={BLOCKED} fontSize={10} fontFamily="'Geist Mono', monospace">
                        OVERLAP
                      </text>
                      <Node x={outX} y={nodeY} w={nodeW} label="Shared flag"
                        sub="both records" color={BLOCKED} />
                    </g>
                  ) : (
                    <g>
                      <line x1={enzX + nodeW} y1={midY} x2={outX} y2={midY}
                        stroke={IDLE} strokeWidth={1.5} className="flow-dash" markerEnd="url(#arrow)" />
                      <Node x={outX} y={nodeY} w={nodeW} label="No shared flag"
                        sub="panel lookup" color={IDLE} dashed />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <p className="mt-4 font-mono text-xs leading-relaxed text-stone">
          This lookup does not measure changes in blood levels or clearance.
        </p>
      </div>
    </CyberCard>
  );
}
