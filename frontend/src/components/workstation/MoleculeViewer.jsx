import { useEffect, useRef, useState } from 'react';
import { Box, RotateCcw, ExternalLink } from 'lucide-react';
import { Button } from '../ui';
import { API } from '../../lib/api';
import ThemedDepiction from './ThemedDepiction';

export default function MoleculeViewer({ compound, title, kind = 'drug' }) {
  const container = useRef(null);
  const viewerRef = useRef(null);
  const controllerRef = useRef(null);

  const [structure, setStructure] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [spinning, setSpinning] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [renderStyle, setRenderStyle] = useState('stick'); // 'stick' | 'sphere' | 'ballstick'
  const [colorTheme] = useState(kind === 'drug' ? 'cyanCarbon' : 'greenCarbon');

  const heavyAtoms = structure?.heavy_atoms;

  const accentClass = kind === 'drug' ? 'text-accent' : 'text-brass';

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  // Update styles in 3Dmol viewer
  const applyStyles = (viewer, style = renderStyle, theme = colorTheme) => {
    if (!viewer) return;

    if (style === 'stick') {
      viewer.setStyle({}, {
        stick: { radius: 0.16, colorscheme: theme },
        sphere: { scale: 0.22, colorscheme: theme }
      });
    } else if (style === 'sphere') {
      viewer.setStyle({}, {
        sphere: { scale: 0.75, colorscheme: theme }
      });
    } else if (style === 'ballstick') {
      viewer.setStyle({}, {
        stick: { radius: 0.1, colorscheme: theme },
        sphere: { scale: 0.4, colorscheme: theme }
      });
    }
    viewer.render();
  };

  useEffect(() => {
    if (!structure || !container.current) return;

    let viewer;
    let observer;

    try {
      if (!window.$3Dmol) throw new Error('3D WebGL library initializing…');

      viewer = window.$3Dmol.createViewer(container.current, {
        backgroundColor: '#0A1020',
        backgroundAlpha: 0,
      });
      viewerRef.current = viewer;

      viewer.addModel(structure.molblock, 'sdf');
      applyStyles(viewer);
      viewer.zoomTo();
      if (spinning) viewer.spin('y', 0.5);
      viewer.render();

      observer = new ResizeObserver(() => {
        viewer.resize();
        viewer.render();
      });
      observer.observe(container.current);
    } catch (issue) {
      // Viewer creation syncs external 3D state → React; defer to avoid cascading render.
      const message = issue.message || '3D rendering failed';
      queueMicrotask(() => setError(message));
    }

    const element = container.current;
    return () => {
      observer?.disconnect();
      viewer?.spin(false);
      viewer?.clear();
      viewerRef.current = null;
      element?.replaceChildren();
    };
  // Create the viewer once per structure; style toggles go through the
  // lightweight effect below so rotation/zoom state is preserved.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structure]);

  // If style changes while viewer exists
  useEffect(() => {
    if (viewerRef.current) {
      applyStyles(viewerRef.current);
    }
  // applyStyles closes over the current style values; listing it would
  // recreate the viewer loop — intentionally style-keyed only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderStyle, colorTheme]);

  async function loadConformer() {
    if (busy) return;
    const controller = new AbortController();
    controllerRef.current?.abort();
    controllerRef.current = controller;

    setBusy(true);
    setError('');

    try {
      const res = await fetch(`${API}/structure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smiles: compound.smiles }),
        signal: controller.signal,
      });

      if (!res.ok) throw new Error(`Conformer generation failed (${res.status})`);
      const data = await res.json();
      if (!controller.signal.aborted) setStructure(data);
    } catch (issue) {
      if (!controller.signal.aborted) setError(issue.message || 'Structure unavailable. Try again.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function toggleSpin() {
    const next = !spinning;
    if (viewerRef.current) {
      viewerRef.current.spin(next ? 'y' : false, 0.5);
    }
    setSpinning(next);
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-bg-border bg-bg-surface p-5 transition-colors hover:border-accent/30 sm:p-6">
      <div>
        {/* Header with Title and 3D Action Controls */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wide">
              <Box size={14} className={accentClass} />
              <span className={accentClass}>
                {title || (kind === 'drug' ? 'Pharmaceutical ligand' : 'Dietary compound')}
              </span>
            </div>
            <h4 className="mt-1 text-xl font-semibold tracking-tight text-ink">
              {compound.query}
            </h4>
          </div>

          <div className="flex items-center gap-2">
            {structure && !error && (
              <>
                {/* 3D Style Picker */}
                <div className="flex items-center gap-1 rounded-lg border border-bg-border bg-bg-elevated p-1 font-mono text-xs">
                  {[
                    { id: 'stick', label: 'Stick' },
                    { id: 'ballstick', label: 'B&S' },
                    { id: 'sphere', label: 'Sphere' },
                  ].map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setRenderStyle(style.id)}
                      className={`rounded px-2 py-1 transition-colors cursor-pointer ${
                        renderStyle === style.id
                          ? 'bg-accent/15 font-semibold text-accent-light'
                          : 'text-stone hover:text-ink'
                      }`}
                      title={style.label}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>

                {/* Auto Spin Toggle */}
                <button
                  type="button"
                  onClick={toggleSpin}
                  className={`rounded-lg border p-2 transition-colors cursor-pointer ${
                    spinning
                      ? 'border-accent/40 bg-accent/10 text-accent'
                      : 'border-bg-border text-stone hover:text-ink'
                  }`}
                  title={spinning ? 'Pause 3D rotation' : 'Rotate 3D molecule'}
                  aria-pressed={spinning}
                >
                  <RotateCcw size={16} className={spinning ? 'animate-spin' : ''} style={{ animationDuration: '6s' }} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* 3D Viewer Canvas Stage */}
        <div className="molecule-stage relative h-72 overflow-hidden rounded-lg border border-bg-border bg-bg">
          <div ref={container} className="h-full w-full" />

          {/* Floating data-pill overlays (viewer active only; click-through) */}
          {structure && !error && (
            <div className="pointer-events-none absolute inset-0">
              <span className={`absolute left-2 top-2 rounded-md border bg-bg/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${kind === 'drug' ? 'border-accent/30 text-accent-light' : 'border-brass/30 text-brass'}`}>
                {compound.source || 'Database'}
              </span>
              {heavyAtoms > 0 && (
                <span className={`absolute right-2 top-2 rounded-md border bg-bg/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${kind === 'drug' ? 'border-accent/30 text-accent-light' : 'border-brass/30 text-brass'}`}>
                  {heavyAtoms} heavy atoms
                </span>
              )}
              <span className="absolute bottom-2 left-2 rounded-md border border-bg-border bg-bg/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-stone-light">
                {spinning ? '● live rotation' : '❚❚ paused'}
              </span>
              <span className="absolute bottom-2 right-2 rounded-md border border-bg-border bg-bg/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-stone-light">
                {renderStyle} mode
              </span>
            </div>
          )}

          {error && structure?.depiction_svg && (
            <ThemedDepiction className="absolute inset-0 h-full w-full" alt={`Two-dimensional structure of ${compound.query}`} svg={structure.depiction_svg} />
          )}
          {!structure && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-bg-subtle p-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-bg-border bg-bg-elevated text-stone">
                <Box size={24} />
              </div>

              <h5 className="mb-1 text-base font-medium text-ink">
                Spatial 3D conformation
              </h5>
              <p className="mb-5 max-w-xs text-xs text-ink-muted">
                Generate a force-field energy-minimized conformer with atomic coordinates.
              </p>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={loadConformer}
                disabled={busy}
              >
                <Box size={15} />
                <span>{busy ? 'Minimizing force field…' : 'Generate 3D conformer'}</span>
              </Button>
            </div>
          )}
        </div>

        {error && (
          <p className="mt-2 font-mono text-xs text-danger">
            {structure?.depiction_svg ? 'Showing the computed 2D structure because 3D rendering is unavailable.' : error}
          </p>
        )}

        {structure && !error && (
          <p className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-stone-light">
            <span>Drag to rotate 360° · Scroll to zoom · Right-click to pan</span>
            <span className="font-semibold uppercase text-accent">{renderStyle} mode</span>
          </p>
        )}
        {structure?.note && (
          <p className="mt-1 font-mono text-[11px] text-brass">
            {structure.note}
          </p>
        )}
      </div>

      {/* Metadata & SMILES */}
      <div className="mt-6 space-y-2 border-t border-bg-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <span className="text-stone">SOURCE: <strong className="text-ink">{compound.source || 'Database'}</strong></span>
          {compound.cid && (
            <a
              href={`https://pubchem.ncbi.nlm.nih.gov/compound/${compound.cid}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-accent-light hover:text-accent hover:underline"
            >
              PUBCHEM CID #{compound.cid}
              <ExternalLink size={12} />
            </a>
          )}
        </div>

        <details className="group font-mono text-xs text-stone">
          <summary className="cursor-pointer select-none font-medium transition-colors hover:text-ink">
            Resolved canonical SMILES string
          </summary>
          <div className="mt-2 select-all break-all rounded-lg border border-bg-border bg-bg-subtle p-3 text-xs text-stone-light">
            {compound.smiles}
          </div>
        </details>
      </div>
    </article>
  );
}
