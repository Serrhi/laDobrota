// La Dobrota — nabídka medů: tři otáčecí karty.
import { HONEYS, esc } from './data.js';

const grid = document.getElementById('honeys');
let open = decodeURIComponent(location.hash.slice(1));

const ICON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg>';

grid.innerHTML = HONEYS.map((h, i) => `<li class="card is-enter${open === h.id ? ' is-open' : ''}" id="${h.id}" data-i="${i}">
    <button class="card__btn" type="button" aria-expanded="${open === h.id}" aria-label="${esc(h.name)} – zjistit víc">
      <span class="card__inner">
        <span class="card__face card__front">
          <span class="card__top"><span class="card__milk">Med</span><span class="card__num">${String(i + 1).padStart(2, '0')}</span></span>
          <span class="pic pic--photo card__img"><img src="${esc(h.photo)}" alt="" width="640" height="480" loading="lazy"></span>
          <span class="card__name">${esc(h.name)}</span>
          <span class="card__origin">Balení ${esc(h.pack)}</span>
          <span class="card__more">Zjistit víc ${ICON}</span>
        </span>
        <span class="card__face card__back">
          <span class="card__name">${esc(h.name)}</span>
          <span class="card__text">${esc(h.text)}</span>
          ${h.fact ? `<span class="card__fact"><strong>Víš, že…</strong>${esc(h.fact)}</span>` : ''}
          <span class="card__meta">
            <span class="card__row"><b>Balení</b><span>${esc(h.pack)}</span></span>
            <span class="card__row"><b>Cena s DPH</b><span class="price">${h.price} Kč</span></span>
          </span>
        </span>
      </span>
    </button>
  </li>`).join('');
grid.querySelectorAll('.card').forEach((el) => el.style.setProperty('--i', el.dataset.i));

grid.addEventListener('click', (e) => {
  const btn = e.target.closest('.card__btn');
  if (!btn) return;
  const el = btn.closest('.card');
  const on = !el.classList.contains('is-open');
  grid.querySelectorAll('.card.is-open').forEach((o) => { o.classList.remove('is-open'); o.querySelector('.card__btn').setAttribute('aria-expanded', 'false'); });
  el.classList.toggle('is-open', on);
  btn.setAttribute('aria-expanded', String(on));
  open = on ? el.id : '';
  history.replaceState(null, '', on ? `#${el.id}` : location.pathname);
});

if (open) {
  const target = document.getElementById(open);
  if (target) setTimeout(() => target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250);
}
