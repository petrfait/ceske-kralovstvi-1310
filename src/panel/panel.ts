import { h } from '../dom.ts';

export interface Panel {
  show(title: string, content: HTMLElement[], options?: { keepScroll?: boolean }): void;
  hide(): void;
  readonly isOpen: boolean;
  readonly height: number;
}

/**
 * Jeden panel pro legendu i detail. Na desktopu je to boční sloupec,
 * na mobilu spodní list, který jde tahem za úchyt zvětšit nebo zavřít.
 */
export function createPanel(root: HTMLElement, onClose: () => void, onShare: () => Promise<string>): Panel {
  const title = h('h2', { id: 'panel-title' });
  const body = h('div', { class: 'panel__body' });
  const handle = h('button', {
    type: 'button',
    class: 'panel__handle',
    'aria-label': 'Zvětšit nebo zmenšit panel',
    'aria-expanded': 'false',
  });
  const close = h('button', { type: 'button', class: 'button button--plain panel__close', onclick: () => onClose() }, 'Zavřít');
  const shareLabel = h('span', { role: 'status' }, 'Sdílet');
  let shareReset = 0;
  const share = h(
    'button',
    {
      type: 'button',
      class: 'button button--plain panel__share',
      onclick: () => {
        void onShare().then((message) => {
          if (!message) return;
          shareLabel.textContent = message;
          clearTimeout(shareReset);
          shareReset = window.setTimeout(() => (shareLabel.textContent = 'Sdílet'), 2500);
        });
      },
    },
    shareLabel,
  );
  const head = h('div', { class: 'panel__head' }, handle, title, share, close);
  root.setAttribute('aria-labelledby', 'panel-title');
  root.append(head, body);

  const setExpanded = (value: boolean) => {
    root.classList.toggle('panel--expanded', value);
    handle.setAttribute('aria-expanded', String(value));
  };

  let dragged = false;
  handle.addEventListener('click', () => {
    if (!dragged) setExpanded(!root.classList.contains('panel--expanded'));
    dragged = false;
  });
  handle.addEventListener('pointerdown', (down) => {
    dragged = false;
    handle.setPointerCapture(down.pointerId);
    const move = (e: PointerEvent) => {
      const dy = e.clientY - down.clientY;
      if (Math.abs(dy) > 6) dragged = true;
      root.style.transform = `translateY(${Math.max(dy, -12)}px)`;
    };
    const end = (e: PointerEvent) => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      root.style.transform = '';
      const dy = e.clientY - down.clientY;
      if (e.type === 'pointercancel') return;
      if (dy < -30) setExpanded(true);
      else if (dy > 60 && root.classList.contains('panel--expanded')) setExpanded(false);
      else if (dy > 60) onClose();
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  });

  return {
    show(text, content, { keepScroll = false } = {}) {
      title.textContent = text;
      // Překreslení nesmí vzít fokus prvku, kterým ho uživatel z klávesnice vyvolal.
      const focused = body.contains(document.activeElement) && (document.activeElement as HTMLElement).dataset.key;
      const scroll = body.scrollTop;
      body.replaceChildren(...content);
      if (keepScroll) body.scrollTop = scroll;
      if (focused) body.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
      if (!keepScroll) {
        body.scrollTop = 0;
        setExpanded(false);
      }
      root.classList.add('panel--open');
    },
    hide() {
      root.classList.remove('panel--open');
      setExpanded(false);
    },
    get isOpen() {
      return root.classList.contains('panel--open');
    },
    get height() {
      return root.offsetHeight;
    },
  };
}
