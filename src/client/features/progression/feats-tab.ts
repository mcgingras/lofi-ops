/**
 * The Barracks "Feats" tab and the career emblem cards for the Prestige tab. Unearned feats show
 * a "?" and their hint; earned ones show the reward art and the real rule. Counted feats get a
 * progress bar. The calling card picker (`progression.setCard`) sits on top.
 */
import { CARD_BY_ID, equippedCard, FEAT_EMBLEMS, featEmblemUnlocked, featForReward, featList, featsExt, KIND_LABEL, rewardOf, type FeatKind, type FeatProgress } from '../../../shared/defs/feats';
import type { Profile } from '../../../shared/profile';
import { h } from '../../menus/dom';
import { net } from '../../net';
import { featEmblemPixels, pixelCanvas } from './emblems';
import { cardPixels, charmPixels, mysteryPixels, pixelMapCanvas } from './feats-art';

const SECTIONS: [FeatKind, string][] = [
  ['charm', 'Charms'],
  ['card', 'Calling cards'],
  ['emblem', 'Career emblems'],
];

function art(f: FeatProgress, size: number): HTMLElement {
  const r = rewardOf(f.def);
  if (!f.earned) return f.def.kind === 'card' ? pixelMapCanvas(cardPixels(null), size * 2, 'Unearned') : pixelMapCanvas(mysteryPixels(), size, 'Unearned');
  if (f.def.kind === 'charm') return pixelMapCanvas(charmPixels(r.id), size, r.name);
  if (f.def.kind === 'card') return pixelMapCanvas(cardPixels(r.id), size * 2, r.name);
  return pixelCanvas(featEmblemPixels(r.id), size, r.name);
}

function featRow(f: FeatProgress): HTMLElement {
  const r = rewardOf(f.def);
  const counted = f.need > 1;
  const bar = h('div', { class: 'pg-bar', role: 'progressbar', 'aria-label': `${f.def.name} progress`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(f.fraction * 100) }, h('i', { style: `width:${f.fraction * 100}%` }));
  return h(
    'div',
    { class: `pg-feat${f.earned ? ' earned' : ' locked'}`, 'data-feat': f.def.id },
    h('div', { class: 'pg-feat-art' }, art(f, 40)),
    h(
      'div',
      {},
      h('h4', {}, f.earned ? `${f.def.name}: ${r.name}` : f.def.name),
      h('p', {}, f.earned ? f.def.description : f.def.hint),
      h('span', { class: 'pg-tag' }, `${KIND_LABEL[f.def.kind]}${f.earned ? '' : ' · ???'}`),
    ),
    h('div', { class: 'pg-prog' }, h('div', { class: 'row' }, h('b', {}, f.earned ? 'Earned' : f.progress), counted || f.earned ? null : h('span', {}, 'One-off')), counted || f.earned ? bar : null),
  );
}

export function featsTab(p: Profile, rerender: () => void): HTMLElement[] {
  const list = featList(p);
  const status = h('div', { class: 'lf-status', role: 'status' });
  const current = equippedCard(p);
  const setCard = async (card: string | null) => {
    try {
      const res = await net.rpc('progression.setCard', { card });
      const ext = featsExt(p);
      if (res.card) ext.card = res.card;
      else delete ext.card;
      rerender();
    } catch (err) {
      status.textContent = err instanceof Error ? err.message : 'Could not change calling card';
    }
  };
  const earnedCards = list.filter((f) => f.def.kind === 'card' && f.earned);
  const picker = h(
    'div',
    { class: 'pg-cards', role: 'radiogroup', 'aria-label': 'Calling card' },
    h('button', { type: 'button', class: `pg-cardpick${current ? '' : ' on'}`, role: 'radio', 'aria-checked': String(!current), onclick: () => void setCard(null) }, h('span', {}, 'None')),
    ...earnedCards.map((f) => {
      const id = f.def.reward;
      return h('button', { type: 'button', class: `pg-cardpick${current === id ? ' on' : ''}`, role: 'radio', 'aria-checked': String(current === id), title: f.def.description, onclick: () => void setCard(id) }, pixelMapCanvas(cardPixels(id), 144, CARD_BY_ID.get(id)?.name), h('span', {}, CARD_BY_ID.get(id)?.name ?? id));
    }),
  );
  const done = list.filter((f) => f.earned).length;
  const out: HTMLElement[] = [
    h('p', { class: 'pg-note' }, `${done} of ${list.length} feats earned. Feats are never reset by prestige. Charms go on guns in Create-a-Class; every gun also gets a kill counter at 500 kills.`),
    h('h3', { class: 'pg-sec' }, 'Calling card'),
    earnedCards.length ? picker : h('p', { class: 'pg-empty' }, 'Earn a calling card feat to show a banner next to your name.'),
    status,
  ];
  for (const [kind, title] of SECTIONS) out.push(h('h3', { class: 'pg-sec' }, title), h('div', { class: 'pg-list' }, ...list.filter((f) => f.def.kind === kind).map(featRow)));
  return out;
}

/** Career emblem cards for the Prestige tab's emblem grid (Display / Hide like the prestige ones). */
export function careerEmblemCards(p: Profile, shownId: string | undefined, show: (id: string | null) => void): HTMLElement[] {
  return FEAT_EMBLEMS.map((e) => {
    const earned = featEmblemUnlocked(p, e.id);
    const shown = shownId === e.id;
    const f = featForReward('emblem', e.id);
    const card = h(
      'div',
      { class: `pg-pcard${earned ? ' earned' : ' locked'}${shown ? ' shown' : ''}` },
      pixelCanvas(featEmblemPixels(e.id), 72, e.name),
      h('b', {}, e.name),
      h('span', {}, earned ? 'Earned' : (f?.hint ?? 'Locked')),
    );
    if (earned) card.append(h('button', { class: 'lf-btn small', type: 'button', onclick: () => show(shown ? null : e.id) }, shown ? 'Hide' : 'Display'));
    return card;
  });
}
