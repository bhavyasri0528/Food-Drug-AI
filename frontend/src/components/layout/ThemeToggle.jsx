import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('food-drug-theme') === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  });
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try { localStorage.setItem('food-drug-theme', next); } catch { /* Theme still works without storage. */ }
  }
  return <button type="button" onClick={toggle} className="theme-toggle" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
    {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
  </button>;
}
