export default function Footer() {
  return (
    <footer className="border-t border-bg-border bg-bg-subtle">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 sm:px-6 md:flex-row md:items-baseline md:justify-between md:px-8">
        <span className="font-semibold text-ink">Food_Drug<span className="text-accent">AI</span></span>
        <p className="max-w-2xl text-sm leading-relaxed text-stone">For research and education. Medication and dietary decisions require clinical evidence and professional review.</p>
      </div>
    </footer>
  );
}
