// Keep element colors and all chemical geometry intact; only adapt neutral ink/paper.
export default function ThemedDepiction({ svg, alt, className = '' }) {
  const dark = svg.replace(/#FFFFFF/gi, '#17232A').replace(/#000000/gi, '#E5EDEC');
  const source = value => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(value)}`;
  return <span className={`chemical-depiction ${className}`}>
    <img className="depiction-light" src={source(svg)} alt={alt} />
    <img className="depiction-dark" src={source(dark)} alt={alt} />
  </span>;
}
