import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { META, TOURS } from '../data/content';
import type { ShotBox, TourKey } from '../data/types';
import { L, useI18n } from '../lib/i18n';
import { useEdgeFades } from '../lib/rows';
import { hasVariant } from '../lib/shots';
import { useTheme } from '../lib/theme';
import { Caption, Stage, WindowFrame, useShot, type StageZoom } from './Screenshot';
import { Icon, NewBadge, Rich, StepButton, ViewPick, btnDefault, btnPrimary, cx, groupLabel, tabClass, tabKeys, tapArea } from './ui';

export interface TourState { view: number; step: number }

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Laid out on screen: the step list (from xl) and the compact stepper (below xl) swap with CSS. */
const shown = (el: Element | null | undefined): el is HTMLElement => !!el && (el as HTMLElement).offsetParent !== null;

/**
 * On narrow screenshots the highlighted box is too small to read, so scale it up to fill about 72% of the
 * stage (at most 3x on phones, 2.2x on wider stages), centred where possible and never past the image edges.
 */
function focusZoom(box: ShotBox | undefined, w: number, h: number): StageZoom | null {
  if (!box || !w || !h) return null;
  const bx = (box.x / 100) * w, by = (box.y / 100) * h, bw = (box.w / 100) * w, bh = (box.h / 100) * h;
  const z = Math.min(w < 480 ? 3 : 2.2, (w * 0.72) / bw, (h * 0.72) / bh);
  if (z < 1.15) return null;
  return {
    z,
    x: clamp(w / 2 - (bx + bw / 2) * z, w - w * z, 0),
    y: clamp(h / 2 - (by + bh / 2) * z, h - h * z, 0),
  };
}

/**
 * A screenshot with a spotlight and numbered markers, and its steps.
 * From xl the steps are a list beside a sticky screenshot. Below xl they become a compact stepper under the
 * screenshot (step chips, the current step, big Previous / Next), the screenshot can be swiped, and on
 * narrow screens it zooms in on the highlighted area.
 */
export function Tour({ tour, state, setState }: {
  tour: TourKey;
  state: TourState;
  setState: (next: TourState) => void;
}) {
  const { t, lang } = useI18n();
  const theme = useTheme();
  const views = TOURS[tour];
  const view = views[state.view];
  const step = view.steps[state.step];
  const image = useShot(view.shot);
  const boxes = image?.boxes ?? {};
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLOListElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [zoomOn, setZoomOn] = useState(true);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [image?.src]);

  // Compact stepper: keep the current chip in view and fade the edges that hide chips.
  useEdgeFades(chipsRef, [state.view, state.step, lang], (row) => row.querySelector('[aria-current="step"]'));

  // Group the view tabs ("Main screens", "Reply tools", ...).
  const groups: { name: string; items: number[] }[] = [];
  views.forEach((v, i) => {
    const name = v.group ? t(v.group) : '';
    let group = groups.find((g) => g.name === name);
    if (!group) groups.push((group = { name, items: [] }));
    group.items.push(i);
  });

  const landscape = !!image && image.w > image.h;
  const narrow = size.w > 0 && size.w < 640;
  const active = boxes[step?.box];
  const focus = narrow && landscape ? focusZoom(active, size.w, size.h) : null;
  const zoom = zoomOn ? focus : null;
  const z = zoom?.z ?? 1;

  // Keep markers from covering each other. On narrow screenshots only the current step's marker is shown,
  // and none while zoomed in (it would cover the label it points at; the step card shows the number).
  // Markers sit in the unscaled hud layer, positioned in stage pixels.
  const placed: [number, number][] = [];
  const markers = view.steps.map((s, i) => {
    const b: ShotBox | undefined = boxes[s.box];
    if (!b) return null;
    const current = i === state.step;
    if ((narrow && !current) || zoom) return null;
    let style: React.CSSProperties = { left: `${clamp(b.x, 1, 97)}%`, top: `${clamp(b.y, 1.5, 96)}%` };
    if (size.w && size.h) {
      let x = (clamp(b.x, 1, 97) / 100) * size.w;
      const y = (clamp(b.y, 1.5, 96) / 100) * size.h;
      for (let guard = 0; guard < 12 && placed.some(([px, py]) => Math.abs(px - x) < 30 && Math.abs(py - y) < 30); guard++) x += 30;
      x = Math.min(x, size.w - 16);
      placed.push([x, y]);
      style = { left: `${x}px`, top: `${y}px` };
    }
    return { i, style, current, title: t(s.title) };
  });

  // The spotlight is drawn on the image, so it scales with the zoom; its outline is scaled back to 2px.
  const overlay = (
    <div
      className="absolute pointer-events-none outline-focus outline-solid shadow-[0_0_0_200vmax_var(--scrim)] [transition:left_.35s_ease,top_.35s_ease,width_.35s_ease,height_.35s_ease,opacity_.25s_ease]"
      style={active
        ? { left: `${active.x}%`, top: `${active.y}%`, width: `${active.w}%`, height: `${active.h}%`, opacity: 1, outlineWidth: 2 / z, outlineOffset: 1 / z, borderRadius: 8 / z }
        : { left: 0, top: 0, width: 0, height: 0, opacity: 0 }}
    />
  );
  const hud = markers.map((m) => m && (
    <button
      key={m.i}
      type="button"
      data-marker={m.i}
      style={m.style}
      aria-label={`${t(L('步骤', 'Step'))} ${m.i + 1}: ${m.title}`}
      aria-current={m.current ? 'step' : undefined}
      onClick={() => setState({ ...state, step: m.i })}
      className={cx(
        'absolute z-[2] size-[26px] -mt-2.5 -ml-2.5 rounded-full border-2 border-surface bg-marker text-on-marker', tapArea,
        'text-[12.5px] font-extrabold leading-none grid place-items-center tabular-nums [transition:left_.35s_ease,top_.35s_ease,scale_.2s]',
        m.current ? 'scale-[1.22] shadow-[0_0_0_4px_var(--ring)]' : 'shadow-sm hover:scale-[1.12]',
      )}
    >
      {m.i + 1}
    </button>
  ));

  const last = view.steps.length - 1;
  const nextView = state.step === last && state.view < views.length - 1 ? state.view + 1 : null;
  const nextLabel = nextView != null ? t(L('下一视图', 'Next view')) : t(L('下一步', 'Next'));
  const nextAria = nextView != null ? `${nextLabel}: ${t(views[nextView].label)}` : undefined;

  /** Previous / Next (and, after the last step, on to the next view); keeps keyboard focus on a sensible control. */
  const move = (delta: 1 | -1) => {
    flushSync(() => setState(delta === 1 && nextView != null
      ? { view: nextView, step: 0 }
      : { ...state, step: clamp(state.step + delta, 0, last) }));
    const root = rootRef.current;
    if (!root) return;
    const same = [...root.querySelectorAll<HTMLButtonElement>(`[data-move="${delta}"]`)].find((b) => shown(b) && !b.disabled);
    const current = [...root.querySelectorAll<HTMLElement>('[data-step-btn][aria-current="step"], [data-chip][aria-current="step"]')].find(shown);
    (same ?? current)?.focus();
  };
  /** Swipes stay within the current view. */
  const swipe = (delta: 1 | -1) => setState({ ...state, step: clamp(state.step + delta, 0, last) });

  const navButtons = (compact: boolean) => (
    <>
      <button
        type="button" data-move="-1" disabled={state.step === 0} onClick={() => move(-1)}
        className={cx(btnDefault, compact && 'justify-center pointer-coarse:min-h-12 disabled:opacity-50')}
      >
        {compact && <Icon name="prev" />}{t(L('上一步', 'Previous'))}
      </button>
      <button
        type="button" data-move="1" disabled={state.step === last && nextView == null} onClick={() => move(1)}
        aria-label={nextAria} className={cx(btnPrimary, compact && 'justify-center pointer-coarse:min-h-12 disabled:opacity-50')}
      >
        {nextLabel}{compact && <Icon name="next" />}
      </button>
    </>
  );

  const lightOnly = landscape && !hasVariant(view.shot, lang, 'dark') && theme === 'dark';

  return (
    <div ref={rootRef} id={`tour-${tour}`}>
      {views.length > 1 && (
        <ViewPick
          label={t(L('选择视图', 'Choose a view'))} value={String(state.view)} className="mb-[18px] sm:hidden"
          onChange={(value) => setState({ view: Number(value), step: 0 })}
        >
          {groups.map((g) => {
            const options = g.items.map((i) => (
              <option key={i} value={i}>{t(views[i].label)}{views[i].isNew ? ` · ${t(L('新', 'New'))}` : ''}</option>
            ));
            return g.name ? <optgroup key={g.name} label={g.name}>{options}</optgroup> : options;
          })}
        </ViewPick>
      )}
      {views.length > 1 && (
        <div className="hidden sm:flex flex-wrap gap-x-[22px] gap-y-3.5 mb-[22px]" role="tablist" aria-label={t(L('视图', 'Views'))} onKeyDown={(e) => tabKeys(e, '[role="tab"]')}>
          {groups.map((g) => (
            <div key={g.name} className="flex flex-wrap items-center gap-1.5">
              {g.name && <span className={cx(groupLabel, 'mr-0.5')}>{g.name}</span>}
              {g.items.map((i) => (
                <button
                  key={i} type="button" role="tab"
                  aria-selected={i === state.view} tabIndex={i === state.view ? 0 : -1}
                  onClick={() => setState({ view: i, step: 0 })}
                  className={tabClass(i === state.view)}
                >
                  {t(views[i].label)}
                  {views[i].isNew && <NewBadge inverted={i === state.view} />}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 items-start xl:gap-[30px] xl:grid-cols-[minmax(290px,380px)_minmax(0,1fr)]">
        <div className="grid gap-3.5 min-w-0">
          <p className="text-muted text-[14.5px]"><Rich text={view.intro} /></p>
          <ol className="hidden xl:grid gap-2">
            {view.steps.map((s, i) => (
              <li key={i}>
                <StepButton
                  dataAttr={String(i)} index={i} active={i === state.step}
                  title={t(s.title)} body={<Rich text={s.body} />}
                  onClick={() => setState({ ...state, step: i })}
                />
              </li>
            ))}
          </ol>
          <div className="hidden xl:flex gap-2 items-center">
            {navButtons(false)}
            <span className="ml-auto text-[13px] text-subtle tabular-nums">{state.step + 1} / {view.steps.length}</span>
          </div>
        </div>
        <figure className="m-0 min-w-0 xl:sticky xl:top-[88px]">
          <WindowFrame id={view.shot}>
            <Stage id={view.shot} stageRef={stageRef} overlay={overlay} hud={hud} zoom={zoom} onSwipe={swipe} />
          </WindowFrame>
          <div className="flex items-start justify-between gap-3 mt-2.5">
            <Caption className="mt-0">
              {t((META[view.shot] || [])[1])}
              {lightOnly ? ` · ${t(L('此截图为浅色模式', 'Shown in light mode'))}` : ''}
              <span className="hidden pointer-coarse:max-xl:inline"> · {t(L('左右滑动截图可切换步骤', 'Swipe the screenshot to change steps'))}</span>
            </Caption>
            {focus && (
              <button
                type="button" onClick={() => setZoomOn(!zoomOn)}
                className="flex-none inline-flex items-center gap-1.5 -mt-1 min-h-8 pointer-coarse:min-h-10 px-3 rounded-full border border-line-strong bg-surface text-fg text-[12.5px] font-bold"
              >
                <Icon name={zoomOn ? 'zoomOut' : 'zoomIn'} className="size-[15px]" />
                {zoomOn ? t(L('看全图', 'Whole screen')) : t(L('放大重点', 'Zoom in'))}
              </button>
            )}
          </div>
        </figure>
        {/* Compact stepper (below xl): chips to jump, the current step, then large Previous / Next. */}
        <div className="grid gap-3 min-w-0 xl:hidden">
          <ol
            ref={chipsRef} aria-label={t(L('全部步骤', 'All steps'))} onKeyDown={(e) => tabKeys(e, '[data-chip]')}
            className="flex gap-1.5 overflow-x-auto p-0.5 -m-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {view.steps.map((s, i) => (
              <li key={i} className="flex-none">
                <button
                  type="button" data-chip={i} aria-current={i === state.step ? 'step' : undefined}
                  aria-label={`${t(L('步骤', 'Step'))} ${i + 1}: ${t(s.title)}`}
                  onClick={() => setState({ ...state, step: i })}
                  className={cx(
                    'size-9 pointer-coarse:size-10 rounded-full grid place-items-center border text-[13px] font-extrabold tabular-nums',
                    i === state.step
                      ? 'bg-marker border-marker text-on-marker'
                      : i < state.step ? 'bg-primary-soft border-primary-border text-primary-strong' : 'bg-surface border-line text-muted hover:border-line-strong',
                  )}
                >
                  {i + 1}
                </button>
              </li>
            ))}
          </ol>
          <div className="grid gap-1.5 p-4 rounded-lg border border-primary-border bg-primary-soft" aria-live="polite">
            <p className="text-[12.5px] font-bold text-primary tabular-nums">
              {lang === 'zh' ? `第 ${state.step + 1} 步，共 ${view.steps.length} 步` : `Step ${state.step + 1} of ${view.steps.length}`}
            </p>
            <h4 className="text-[16px] font-bold leading-[1.4]">{t(step?.title)}</h4>
            <p className="text-muted text-[14px] leading-[1.65]"><Rich text={step?.body ?? ''} /></p>
          </div>
          <div className="grid grid-cols-2 gap-2">{navButtons(true)}</div>
        </div>
      </div>
    </div>
  );
}
