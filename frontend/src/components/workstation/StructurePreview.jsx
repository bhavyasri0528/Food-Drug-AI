import { useEffect, useState } from 'react';
import { API } from '../../lib/api';
import ThemedDepiction from './ThemedDepiction';

const depictions = new Map();
export default function StructurePreview({ compound }) {
  const smiles = compound?.smiles;
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!smiles) return;
    const controller = new AbortController();
    async function read() {
      try {
        let svg = depictions.get(smiles);
        if (!svg) {
          const response = await fetch(`${API}/structure`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ smiles }), signal: controller.signal });
          if (!response.ok) throw new Error('Preview unavailable');
          svg = (await response.json()).depiction_svg;
          if (svg) depictions.set(smiles, svg);
        }
        if (!controller.signal.aborted) setPreview({ smiles, svg });
      } catch { if (!controller.signal.aborted) setPreview({ smiles, svg: null }); }
    }
    read();
    return () => controller.abort();
  }, [smiles]);
  const svg = preview?.smiles === smiles ? preview.svg : null;
  return <figure className="structure-preview">
    {svg ? <ThemedDepiction svg={svg} alt={`Computed 2D structure of ${compound.query}`} /> : <div className="structure-placeholder">{smiles && preview?.smiles !== smiles ? 'Loading structure…' : 'Structure unavailable'}</div>}
    <figcaption>{compound?.query || 'Compound'}{svg && <span>Computed 2D structure</span>}</figcaption>
  </figure>;
}
