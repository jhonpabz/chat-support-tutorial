import { useEffect, useRef, useState } from 'react';
import { useI18n, type Lang } from '../lib/i18n';
import { scrollRowTo, useEdgeFades } from '../lib/rows';
import type { Theme } from '../lib/shots';
import { useTheme } from '../lib/theme';
import { Icon, Wrap, cx, seg, segButton } from './ui';

const SECTIONS: [string, string, string][] = [
  ['overview', '概览', 'Overview'],
  ['highlights', '亮点', 'Highlights'],
  ['how-it-works', '工作原理', 'How it works'],
  ['roles', '角色与权限', 'Roles'],
  ['chat', '会话工作台', 'Chat'],
  ['agents', '客服管理', 'Agents'],
  ['setup', '知识库与接入', 'Setup'],
  ['features', '更多功能', 'Features'],
  ['appearance', '主题与语言', 'Theme & language'],
  ['faq', '常见问题', 'FAQ'],
];

/** Same width as the `tab` breakpoint: below it the section links move into the Menu panel. */
const PHONE = '(max-width: 760px)';

/** Highlights the nav link of the section in view. */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const seen = new Map<string, number>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => seen.set(entry.target.id, entry.intersectionRatio));
      let best: [string, number] | null = null;
      for (const [id, ratio] of seen) if (ratio > 0 && (!best || ratio > best[1])) best = [id, ratio];
      setActive(best ? (best[0] === 'value' ? 'overview' : best[0]) : null);
    }, { rootMargin: '-90px 0px -45% 0px', threshold: [0, 0.15, 0.4, 0.7] });
    document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  return active;
}

/** A thin line along the bottom of the top bar showing how far down the guide you are. */
function ReadingProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      ref.current?.style.setProperty('transform', `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    return () => { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); cancelAnimationFrame(frame); };
  }, []);
  return (
    <div
      ref={ref} aria-hidden="true" style={{ transform: 'scaleX(0)' }}
      className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-primary pointer-events-none"
    />
  );
}

/** Light / Dark switch. Labels are icon-only on small phones, except inside the Menu panel. */
function ThemeSeg({ setTheme, labels }: { setTheme: (theme: Theme) => void; labels: 'auto' | 'always' }) {
  const { tx } = useI18n();
  const theme = useTheme();
  const label = labels === 'auto' ? 'sr-only xs:not-sr-only' : undefined;
  return (
    <div className={seg} role="group" aria-label="主题 / Theme">
      <button type="button" aria-pressed={theme === 'light'} onClick={() => setTheme('light')} className={segButton(theme === 'light')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-[15px]">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        <span className={label}>{tx('浅色', 'Light')}</span>
      </button>
      <button type="button" aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')} className={segButton(theme === 'dark')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-[15px]">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
        <span className={label}>{tx('深色', 'Dark')}</span>
      </button>
    </div>
  );
}

export function Header({ setLang, setTheme }: { setLang: (lang: Lang) => void; setTheme: (theme: Theme) => void }) {
  const { lang, tx } = useI18n();
  const active = useActiveSection();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Tablets: the link row scrolls sideways; fade hidden edges and keep the current link visible.
  useEdgeFades(navRef, [lang]);
  useEffect(() => {
    const nav = navRef.current;
    if (nav && !matchMedia(PHONE).matches) scrollRowTo(nav, nav.querySelector('[aria-current="true"]'));
  }, [active]);

  // Phone menu: focus the current link on open; Escape closes and returns focus; widening the window closes it.
  useEffect(() => {
    if (!open) return;
    const nav = navRef.current;
    (nav?.querySelector<HTMLElement>('a[aria-current="true"]') ?? nav?.querySelector<HTMLElement>('a'))?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const phone = matchMedia(PHONE);
    const onWiden = () => { if (!phone.matches) setOpen(false); };
    document.addEventListener('keydown', onKey);
    phone.addEventListener('change', onWiden);
    return () => { document.removeEventListener('keydown', onKey); phone.removeEventListener('change', onWiden); };
  }, [open]);

  return (
    <>
      <header
        className="sticky top-[env(safe-area-inset-top,0px)] z-20 bg-[color-mix(in_srgb,var(--surface)_90%,transparent)] backdrop-blur-[12px] backdrop-saturate-[1.4] border-b border-line [-webkit-tap-highlight-color:transparent]"
        onBlur={(event) => {
          if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
        }}
      >
        <Wrap className="flex flex-nowrap items-center gap-2 max-[359px]:gap-1.5 min-h-[58px] py-2 tab:flex-wrap tab:gap-x-[18px] tab:gap-y-0 tab:min-h-[62px] tab:pb-0 nav:flex-nowrap nav:py-0">
          <a href="#overview" className="flex items-center gap-2.5 text-fg hover:text-fg no-underline flex-none mr-auto min-w-0 tab:mr-0">
            <span className="size-9 rounded-[10px] grid place-items-center bg-primary text-on-primary shadow-xs flex-none" aria-hidden="true">
              <Icon name="chat" className="size-[19px]" />
            </span>
            <span className="grid leading-[1.2]">
              <strong className="text-[15px]">{tx('在线客服', 'Chat Support')}</strong>
              <small className="hidden xs:block text-[12px] text-subtle">{tx('产品使用教程', 'Product guide')}</small>
            </span>
          </a>
          <button
            ref={buttonRef} type="button" aria-expanded={open} aria-controls="menu-panel" onClick={() => setOpen(!open)}
            className={cx(
              'order-2 inline-flex items-center gap-1.5 flex-none min-h-10 px-3 border rounded-[10px] text-fg text-[13.5px] font-[650] tab:hidden',
              open ? 'bg-surface border-line-strong' : 'bg-surface-2 border-line',
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-[17px]">
              <path d={open ? 'M18 6 6 18M6 6l12 12' : 'M4 7h16M4 12h16M4 17h16'} />
            </svg>
            {/* Icon-only on the narrowest phones, where the label would push the bar past the screen edge. */}
            <span className="max-[359px]:sr-only">{tx('目录', 'Menu')}</span>
          </button>
          {/* On phones a drop-down panel under the bar; from 761px its contents sit in the bar itself. */}
          <div
            id="menu-panel"
            className={cx(
              'absolute inset-x-0 top-full max-h-[calc(100dvh-72px-env(safe-area-inset-top,0px))] overflow-y-auto overscroll-contain',
              'pt-3 pb-4 pl-[max(16px,env(safe-area-inset-left,0px))] pr-[max(16px,env(safe-area-inset-right,0px))]',
              'bg-surface border-b border-line shadow-lg tab:contents',
              open ? 'block animate-menu-in' : 'hidden',
            )}
            onClick={(event) => { if (open && (event.target as HTMLElement).closest('a')) setOpen(false); }}
          >
            <nav
              ref={navRef} aria-label="章节 / Sections"
              className={cx(
                'grid grid-cols-2 gap-2 max-tab:mask-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                'tab:flex tab:gap-0.5 tab:overflow-x-auto tab:order-3 tab:w-full tab:mt-1.5 tab:pb-2',
                'nav:order-none nav:w-auto nav:m-0 nav:ml-auto nav:pb-0',
              )}
            >
              {SECTIONS.map(([id, zh, en]) => {
                const current = active === id;
                return (
                  <a
                    key={id} href={`#${id}`} aria-current={current ? 'true' : 'false'}
                    className={cx(
                      'no-underline font-[550] flex items-center min-h-12 px-3.5 py-1.5 text-[15px] leading-[1.3] border rounded-[10px]',
                      'tab:block tab:min-h-0 tab:px-2 tab:py-[7px] tab:pointer-coarse:py-2 tab:text-[14px] tab:leading-[inherit] tab:whitespace-nowrap tab:border-0 tab:rounded-lg',
                      current
                        ? 'text-primary bg-primary-soft border-primary-border hover:text-primary'
                        : 'text-muted border-line hover:bg-surface-2 hover:text-fg',
                    )}
                  >
                    {lang === 'en' ? en : zh}
                  </a>
                );
              })}
            </nav>
            <div className="flex items-center justify-between gap-3 mt-3.5 pt-3.5 border-t border-line text-[13.5px] font-[650] text-muted tab:hidden">
              <span>{tx('主题', 'Theme')}</span>
              <ThemeSeg setTheme={setTheme} labels="always" />
            </div>
          </div>
          <div className="flex items-center gap-2 flex-none ml-0 tab:ml-auto nav:ml-0">
            <div className={seg} role="group" aria-label="Language / 语言">
              <button type="button" lang="zh-CN" aria-pressed={lang === 'zh'} onClick={() => setLang('zh')} className={segButton(lang === 'zh')}>中文</button>
              <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')} className={segButton(lang === 'en')}>EN</button>
            </div>
            {/* Inside the Menu panel on phones. */}
            <div className="hidden tab:flex"><ThemeSeg setTheme={setTheme} labels="auto" /></div>
          </div>
        </Wrap>
        <ReadingProgress />
      </header>
      {open && <div className="fixed inset-0 z-[19] bg-[rgb(15_23_42/40%)] tab:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
