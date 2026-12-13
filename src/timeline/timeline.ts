import { YEAR_FROM, YEAR_TO } from '../config.ts';
import { countEvents } from '../data/events.ts';
import { h } from '../dom.ts';

const listFormat = new Intl.ListFormat('cs', { type: 'conjunction' });

/** „Beroun, Chrudim a 5 dalších“ */
export function changeSummary(names: string[], limit = 3): string {
  if (names.length === 0) return 'Beze změny držitele';
  const rest = names.length - limit;
  const shown = rest > 1 ? [...names.slice(0, limit), `${rest} ${rest < 5 ? 'další' : 'dalších'}`] : names;
  return `Nový držitel: ${listFormat.format(shown)}`;
}

export interface Timeline {
  setYear(year: number, changedNames: string[], eventCount: number): void;
}

export function createTimeline(root: HTMLElement, onChange: (year: number) => void, onEvents: () => void): Timeline {
  const output = h('output', { class: 'timeline__year', for: 'year' });
  const news = h('p', { class: 'timeline__news', 'aria-live': 'polite' });
  const events = h('button', { type: 'button', class: 'button timeline__events', onclick: () => onEvents() });
  const range = h('input', {
    type: 'range',
    id: 'year',
    min: YEAR_FROM,
    max: YEAR_TO,
    step: 1,
    'aria-label': 'Rok',
    oninput: () => onChange(range.valueAsNumber),
  });
  const step = (delta: number, label: string, path: string) => {
    const button = h('button', {
      type: 'button',
      class: 'button timeline__step',
      'aria-label': label,
      onclick: () => onChange(range.valueAsNumber + delta),
    });
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    return button;
  };
  const previous = step(-1, 'O rok dřív', 'M15 5l-7 7 7 7');
  const next = step(1, 'O rok později', 'M9 5l7 7-7 7');

  const marks = h('div', { class: 'timeline__marks', 'aria-hidden': 'true' });
  for (let year = YEAR_FROM; year <= YEAR_TO; year++) {
    const major = (year - YEAR_FROM) % 5 === 0;
    marks.append(h('span', { class: major ? 'major' : undefined }, major && String(year)));
  }

  root.append(
    h('div', { class: 'timeline__head' }, output, news, events),
    h('div', { class: 'timeline__row' }, previous, h('div', { class: 'timeline__track' }, range, marks), next),
  );

  return {
    setYear(year, changedNames, eventCount) {
      range.value = String(year);
      range.setAttribute('aria-valuetext', `Rok ${year}`);
      output.textContent = String(year);
      news.textContent = year === YEAR_FROM ? 'Výchozí stav na konci roku' : changeSummary(changedNames);
      events.textContent = countEvents(eventCount);
      events.disabled = eventCount === 0;
      previous.disabled = year <= YEAR_FROM;
      next.disabled = year >= YEAR_TO;
    },
  };
}
