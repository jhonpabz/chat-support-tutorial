import { NEWS, SPOTLIGHT } from '../data/content';
import type { Link } from '../data/types';
import { L, useI18n, type Text } from '../lib/i18n';
import { Stage, WindowFrame } from './Screenshot';
import { Band, Checks, Icon, IconBadge, Rich, SectionHead } from './ui';

const SEE_IT = L('查看图解', 'See it on screen');

function LinkButton({ label, link, goTo }: { label: Text; link: Link; goTo: (link: Link) => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button" onClick={() => goTo(link)}
      className="self-start inline-flex items-center gap-1.5 text-[13.5px] font-[650] bg-transparent border-0 p-0 text-primary"
    >
      {t(label)}<Icon name="arrow" className="size-[15px]" />
    </button>
  );
}

/** The headline feature: text and links beside a screenshot, stacked below 981px. */
function Spotlight({ goTo }: { goTo: (link: Link) => void }) {
  const { t } = useI18n();
  const s = SPOTLIGHT;
  return (
    <div className="grid grid-cols-1 gap-[22px] p-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8 lg:p-7 items-center mb-4 border border-line rounded-lg bg-surface">
      <div className="grid gap-3.5 content-start">
        <p className="inline-flex items-center gap-2 justify-self-start py-1 pl-2 pr-[11px] rounded-full bg-primary-soft text-primary text-[12.5px] font-bold">
          <Icon name="translate" className="size-[15px]" />{t(s.kicker)}
        </p>
        <h3 className="text-[24px] font-bold leading-[1.3] tracking-[-0.01em]">{t(s.title)}</h3>
        <p className="text-muted text-[15px] leading-[1.65]"><Rich text={s.body} /></p>
        <Checks items={s.points} liClassName="text-[14px] leading-[1.6]" />
        <p className="text-[12.5px] leading-[1.6] text-subtle"><Rich text={s.note} /></p>
        <div className="flex flex-wrap gap-x-[22px] gap-y-2">
          {s.links.map(([label, link], i) => <LinkButton key={i} label={label} link={link} goTo={goTo} />)}
        </div>
      </div>
      <figure className="m-0 min-w-0">
        <WindowFrame id={s.shot}><Stage id={s.shot} /></WindowFrame>
      </figure>
    </div>
  );
}

/** Highlights: the spotlight, then four cards two per row (one per row up to 720px). */
export function NewsSection({ goTo }: { goTo: (link: Link) => void }) {
  const { t, tx } = useI18n();
  return (
    <Band id="highlights" className="border-t border-line">
      <SectionHead
        id="highlights"
        kicker={tx('亮点', 'Highlights')}
        title={tx('新系统的亮点', 'What sets the new system apart')}
        intro={tx('旧版客服系统中熟悉的接待流程全部保留。以下是新系统新增或明显改进的能力，点击「查看图解」可直接跳到对应的截图和步骤。', 'Every familiar workflow from the previous support system is still here. These are the capabilities the new system adds or clearly improves; use See it on screen to jump to the screenshots and steps.')}
      />
      <Spotlight goTo={goTo} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {NEWS.map((n, i) => (
          <article key={i} className="flex flex-col gap-3 p-5 border border-line rounded-lg bg-surface">
            <div className="flex items-center gap-3">
              <IconBadge icon={n.icon} tone={n.tone} />
              <h3 className="text-[16px] font-bold leading-[1.4]">{t(n.title)}</h3>
            </div>
            <p className="text-muted text-[14px] leading-[1.65]"><Rich text={n.body} /></p>
            <div className="mt-auto flex">
              <LinkButton label={SEE_IT} link={n.link} goTo={goTo} />
            </div>
          </article>
        ))}
      </div>
    </Band>
  );
}
