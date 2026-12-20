import { BookOpen, Compass, Library } from 'lucide-react';
import type { FontLoadState } from '../hooks/useFontLoader';

export type ViewId = 'studio' | 'explore' | 'library';

interface HeaderProps {
  view: ViewId;
  onNavigate: (view: ViewId) => void;
  onGenerate: () => void;
  activeFilterCount: number;
  savedCount: number;
  fontState: FontLoadState;
}

const NAV: { id: ViewId; label: string; icon: typeof BookOpen }[] = [
  { id: 'studio', label: 'Studio', icon: BookOpen },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'library', label: 'Library', icon: Library },
];

export function Header({ view, onNavigate, onGenerate, activeFilterCount, savedCount, fontState }: HeaderProps) {
  const fontStatusLabel =
    fontState.status === 'error'
      ? 'Fonts offline — fallbacks shown'
      : fontState.status === 'loading'
        ? 'Loading typefaces'
        : '';

  return (
    <header className="site-header">
      <div className="header-inner">
        <button type="button" className="brand" onClick={() => onNavigate('studio')} aria-label="KERNEL — go to Studio">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-word">KERNEL</span>
          <span className="brand-tag">Typography Intelligence</span>
        </button>

        <nav className="main-nav" aria-label="Primary">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            const badge = item.id === 'explore' ? activeFilterCount : item.id === 'library' ? savedCount : 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
                {badge > 0 ? (
                  <span className="nav-badge" aria-label={item.id === 'explore' ? `${badge} active filters` : `${badge} saved systems`}>
                    {badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <span className={`font-status font-status--${fontState.status}`} aria-live="polite">
            {fontState.status === 'loading' ? <span className="pulse-dot" aria-hidden="true" /> : null}
            {fontStatusLabel}
          </span>
          <span className="space-hint" aria-hidden="true">
            <kbd>Space</kbd>
            <span>new pairing</span>
          </span>
          <button type="button" className="btn btn-ink generate-btn" onClick={onGenerate} aria-label="Generate a new typography pairing (Space)">
            <span>Generate</span>
            <kbd>Space</kbd>
          </button>
        </div>
      </div>
    </header>
  );
}
