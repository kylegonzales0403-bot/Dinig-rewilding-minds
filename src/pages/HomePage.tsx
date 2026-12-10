import { TownScene } from '@/components/town/TownScene';
import { TownFooter } from '@/components/TownMap';
import { useStore } from '@/store';
import { places } from '@/data/places';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

const gridIcons: Record<string, string> = {
  'town-square': '🏛️',
  'town-crier': '📣',
  forge: '🔨',
  'guild-hall': '🤝',
  'quest-board': '📜',
  'training-arena': '⚔️',
  tavern: '🍺',
  'hall-of-banners': '🚩',
};

export function HomePage() {
  const { role } = useStore();

  return (
    <div className="flex-1 px-3 sm:px-6 py-4 max-w-6xl w-full mx-auto">
      <TownScene />

      {/* Mobile building cards */}
      <div className="mt-5 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {places.map(place => {
          const locked = !place.primaryFor.includes(role);
          return (
            <Link
              key={place.id}
              to={locked ? '#' : place.path}
              onClick={e => locked && e.preventDefault()}
              className={cn(
                'parchment-card p-3 flex flex-col gap-1 transition-transform hover:-translate-y-0.5',
                locked && 'opacity-60 saturate-50'
              )}
              aria-disabled={locked}
            >
              <span className="flex items-center justify-between">
                <span className="text-2xl" aria-hidden>{gridIcons[place.id]}</span>
                {locked && <Lock className="w-4 h-4 text-ink/60" aria-label="Locked role" />}
              </span>
              <span className="font-display text-sm text-ink leading-tight">{place.name}</span>
              <span className="text-[11px] text-ink/70 leading-snug">{place.purpose}</span>
            </Link>
          );
        })}
      </div>

      <TownFooter />
    </div>
  );
}
