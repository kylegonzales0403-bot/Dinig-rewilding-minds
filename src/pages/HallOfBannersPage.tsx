import { motion } from 'framer-motion';
import { CalendarClock, Flag, HandHeart, Hourglass } from 'lucide-react';
import { useStore } from '@/store';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { ParchmentCard, SampleDataBadge, WaxSeal } from '@/components/ui';
import { cn } from '@/lib/utils';

const bannerColors = ['#C8433A', '#E8743B', '#6BAA4F'];

export function HallOfBannersPage() {
  const { banners, thankBanner, inProgress } = useStore();
  const totalThanks = banners.reduce((n, b) => n + b.thanks, 0);

  return (
    <>
      <BuildingPageHeader
        title="Hall of Banners"
        subtitle="You said, we did. Every flag here started as someone's voice."
        tone="#C8433A"
        icon={<Flag className="w-6 h-6 text-parchment-light" />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <ParchmentCard className="bg-banner-light flex flex-col items-center text-center">
            <Flag className="w-5 h-5 text-banner-dark" />
            <p className="font-display text-3xl text-ink">{banners.length}</p>
            <p className="text-[11px] font-semibold text-ink/70">Voices heard this quarter</p>
          </ParchmentCard>
          <ParchmentCard className="bg-ember-light flex flex-col items-center text-center">
            <HandHeart className="w-5 h-5 text-forge-dark" />
            <p className="font-display text-3xl text-ink">{totalThanks}</p>
            <p className="text-[11px] font-semibold text-ink/70">Thank-yous clapped</p>
          </ParchmentCard>
          <ParchmentCard className="bg-sky/40 flex flex-col items-center text-center">
            <Hourglass className="w-5 h-5 text-sky-dark" />
            <p className="font-display text-3xl text-ink">{inProgress.length}</p>
            <p className="text-[11px] font-semibold text-ink/70">Still in progress</p>
          </ParchmentCard>
          <ParchmentCard className="bg-grass-light flex flex-col items-center text-center">
            <CalendarClock className="w-5 h-5 text-grass-dark" />
            <p className="font-display text-3xl text-ink">100%</p>
            <p className="text-[11px] font-semibold text-ink/70">Feedback answered in 7 days</p>
          </ParchmentCard>
        </div>

        {/* Hanging banners */}
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {banners.map((b, i) => (
            <motion.article
              key={b.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex flex-col"
            >
              {/* banner rod */}
              <div className="h-2.5 rounded-full bg-wood-dark border-2 border-ink mx-4" />
              <div
                className="relative flex-1 border-[3px] border-t-0 border-ink rounded-b-card p-4 pt-5"
                style={{ backgroundColor: bannerColors[i % bannerColors.length] }}
              >
                <div className="absolute inset-x-0 top-0 flex justify-around px-6">
                  {[0, 1, 2].map(k => (
                    <span key={k} className="w-2 h-2 rounded-full bg-ink/60" />
                  ))}
                </div>
                <div className="space-y-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-parchment-light/90">You said</p>
                    <p className="text-sm text-parchment-light font-medium italic">“{b.youSaid}”</p>
                  </div>
                  <div className="bg-parchment-light/95 border-2 border-ink rounded-lg p-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink/60">Management responded</p>
                    <p className="text-xs text-ink">{b.managementResponded}</p>
                  </div>
                  <div className="bg-parchment-light/95 border-2 border-ink rounded-lg p-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink/60">What we did</p>
                    <p className="text-xs font-semibold text-ink">{b.whatWeDid}</p>
                    <p className="text-[10px] text-ink/60 mt-1">{b.impact}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] font-semibold text-parchment-light/90">{b.date}</span>
                    <button
                      type="button"
                      onClick={() => thankBanner(b.id)}
                      className={cn('ghost-btn', b.thanked ? 'bg-ember' : 'bg-parchment-light')}
                      aria-pressed={b.thanked}
                      aria-label={`Thank management for ${b.whatWeDid}`}
                    >
                      👏 {b.thanks} {b.thanked ? 'Salamat!' : 'Clap'}
                    </button>
                  </div>
                </div>
                {/* banner tail notch */}
                <div className="absolute bottom-[-1px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[14px] border-r-[14px] border-t-[14px] border-l-transparent border-r-transparent" style={{ borderTopColor: bannerColors[i % bannerColors.length] }} />
              </div>
            </motion.article>
          ))}
        </div>

        {/* Timeline */}
        <SectionCard title="Timeline of wins">
          <ol className="relative border-l-4 border-wood ml-3 space-y-4">
            {[...banners].reverse().map(b => (
              <li key={b.id} className="pl-4">
                <span className="absolute -left-[11px] w-4 h-4 rounded-full bg-ember border-[3px] border-ink" />
                <p className="text-xs font-bold text-ink/60">{b.date}</p>
                <p className="text-sm font-semibold text-ink">{b.whatWeDid}</p>
              </li>
            ))}
          </ol>
        </SectionCard>

        {/* In progress */}
        <SectionCard title="Still in progress" badge={<WaxSeal color="#E8743B">{inProgress.length}</WaxSeal>}>
          <p className="text-xs text-ink/60 -mt-1">Honest status, walang palusot. These voices were heard and are on the way.</p>
          <ul className="space-y-2">
            {inProgress.map(ip => (
              <li key={ip.id} className="flex flex-wrap items-center gap-2 bg-parchment border-2 border-ink rounded-lg p-2">
                <Hourglass className="w-4 h-4 text-forge shrink-0" />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ink">{ip.title}</span>
                  <span className="block text-[11px] text-ink/60">{ip.status}</span>
                </span>
                <span className="status-chip bg-ember">Expected {ip.expected}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </PageBody>
    </>
  );
}
