import { NEWS } from '../data/content';
import type { Link } from '../data/types';
import { useI18n } from '../lib/i18n';
import { Band, Icon, IconBadge, Rich, SectionHead } from './ui';

/**
 * "What's new" cards. Five cards sit three on top and two wider below; two columns,
 * then one, on smaller screens (an odd last card spans the row in two-column mode).
 */
export function NewsSection({ goTo }: { goTo: (link: Link) => void }) {
  const { t, tx } = useI18n();
  return (
    <Band id="whats-new" className="border-t border-line">
      <SectionHead
        id="whats-new"
        kicker={tx('2026 年 12 月更新', 'December 2026 update')}
        title={tx('本次更新', 'What’s new')}
        intro={tx('上一版教程之后新增和变化的功能。点击「查看图解」可直接跳到对应的截图和步骤。', 'What has been added or changed since the previous guide. Use See it on screen to jump straight to the screenshots and steps.')}
      />
      <div className="grid grid-cols-1 min-[601px]:grid-cols-2 lg:grid-cols-6 gap-4">
        {NEWS.map((n, i) => (
          <article
            key={i}
            className="flex flex-col gap-3 p-5 border border-line rounded-lg bg-surface lg:col-span-2 lg:nth-[n+4]:col-span-3 max-lg:last:odd:col-span-full"
          >
            <div className="flex items-center gap-3">
              <IconBadge icon={n.icon} tone={n.tone} />
              <h3 className="text-[16px] font-bold leading-[1.4]">{t(n.title)}</h3>
            </div>
            <p className="text-muted text-[14px] leading-[1.65]"><Rich text={n.body} /></p>
            <button
              type="button" onClick={() => goTo(n.link)}
              className="mt-auto self-start inline-flex items-center gap-1.5 text-[13.5px] font-[650] bg-transparent border-0 p-0 text-primary"
            >
              {tx('查看图解', 'See it on screen')}<Icon name="arrow" className="size-[15px]" />
            </button>
          </article>
        ))}
      </div>
    </Band>
  );
}
