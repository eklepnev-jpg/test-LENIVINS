/* NovaSkill: интерактивы лендинга-отчёта (период, воронка, сценарий загрузки, рекомендация) */
(function () {
  'use strict';

  const M = {
    jun:{name:'Июнь',   loc:'июне',    warm:92,  hot:9},
    jul:{name:'Июль',   loc:'июле',    warm:127, hot:14},
    aug:{name:'Август', loc:'августе', warm:176, hot:18}
  };
  const ORDER = ['jun','jul','aug'];
  const FUNNEL = {
    warm:{vals:[100,64,18,7],  first:'Тёплый контакт'},
    hot: {vals:[100,82,61,43], first:'Горячая заявка'}
  };
  const STAGES = [null,'Начали диалог','Оформили заказ или внесли деньги','Полностью оплатили за 14 дней'];
  const NEED = {normal:48, launch:48*420/176};
  const HOURS = 7;
  const STATUS = {
    deficit:{icon:'!', name:'Дефицит'},
    balance:{icon:'✓', name:'Баланс'},
    reserve:{icon:'↓', name:'Резерв'}
  };
  const state = {period:'aug', funnel:'warm', scen:'normal', n:7};

  const $ = id => document.getElementById(id);
  const $$ = sel => [...document.querySelectorAll(sel)];
  const fmt = (x,d=0) => Number(x).toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d});
  const fmtN = x => fmt(x, Number.isInteger(Math.round(x*10)/10) ? 0 : 1);

  /* Переключатель: aria-pressed для доступности + БЭМ-модификатор для вида */
  function setActive(buttons, isOn){
    buttons.forEach(b => {
      const on = isOn(b);
      b.setAttribute('aria-pressed', on);
      b.classList.toggle('segmented__button--active', on);
    });
  }

  /* ---------- tooltip ---------- */
  const tip = $('tip');
  function showTip(el){
    const r = el.getBoundingClientRect();
    tip.textContent = el.dataset.tip;
    tip.style.left = (r.left + r.width/2) + 'px';
    tip.style.top = (r.top - 8) + 'px';
    tip.classList.add('tooltip--visible');
  }
  function hideTip(){ tip.classList.remove('tooltip--visible'); }
  window.addEventListener('scroll', hideTip, {passive:true});

  /* ---------- bar charts ---------- */
  function buildBars(key, max, unit){
    const plot = $('bars-'+key), axis = $('axis-'+key);
    ORDER.forEach(p => {
      const v = M[p][key];
      const col = document.createElement('button');
      col.type = 'button';
      col.className = 'bar-chart__column';
      col.dataset.p = p;
      col.dataset.tip = `${M[p].name}: ${v} ${unit} в день`;
      col.setAttribute('aria-label', col.dataset.tip + '. Выбрать месяц');
      col.innerHTML = `<span class="bar-chart__value">${v}</span><span class="bar-chart__bar" style="height:${(v/max*86).toFixed(1)}%"></span>`;
      col.addEventListener('click', () => setPeriod(p));
      col.addEventListener('pointerenter', () => showTip(col));
      col.addEventListener('pointerleave', hideTip);
      col.addEventListener('focus', () => showTip(col));
      col.addEventListener('blur', hideTip);
      plot.appendChild(col);

      const label = document.createElement('span');
      label.className = 'bar-chart__label';
      label.dataset.p = p;
      label.textContent = M[p].name;
      axis.appendChild(label);
    });
  }
  buildBars('warm', 200, 'тёплых контактов');
  buildBars('hot', 20, 'горячих заявок');

  /* ---------- period ---------- */
  function setDelta(el, cur, base, isBase){
    el.textContent = isBase ? 'стартовый месяц' : `+${fmt((cur/base-1)*100)}% к июню`;
    el.classList.toggle('metric__delta--up', !isBase);
  }
  function setPeriod(p){
    state.period = p;
    const m = M[p], b = M.jun, isBase = p === 'jun';
    $('k-warm').textContent = m.warm;
    $('k-hot').textContent = m.hot;
    $('k-ratio').textContent = fmt(m.warm/m.hot, 1);
    setDelta($('k-warm-d'), m.warm, b.warm, isBase);
    setDelta($('k-hot-d'), m.hot, b.hot, isBase);
    setActive($$('[data-period]'), btn => btn.dataset.period === p);
    $$('.bar-chart__column').forEach(c => c.classList.toggle('bar-chart__column--active', c.dataset.p === p));
    $$('.bar-chart__label').forEach(l => l.classList.toggle('bar-chart__label--active', l.dataset.p === p));
    renderFunnel();
  }
  $$('[data-period]').forEach(btn => btn.addEventListener('click', () => setPeriod(btn.dataset.period)));

  /* ---------- funnel ---------- */
  const funnel = $('funnel');
  const rows = $('funnel-rows');
  STAGES.forEach((_, i) => {
    const row = document.createElement('div');
    row.className = 'funnel__row';
    row.innerHTML = `<div class="funnel__name"></div><div class="funnel__track"><div class="funnel__bar funnel__bar--stage-${i+1}"></div></div><div class="funnel__value"></div>`;
    rows.appendChild(row);
  });
  function renderFunnel(){
    const f = FUNNEL[state.funnel], m = M[state.period];
    const flow = state.funnel === 'warm' ? m.warm : m.hot;
    funnel.classList.toggle('funnel--warm', state.funnel === 'warm');
    funnel.classList.toggle('funnel--hot', state.funnel === 'hot');
    [...rows.children].forEach((row, i) => {
      const v = f.vals[i];
      row.querySelector('.funnel__name').textContent = i === 0 ? f.first : STAGES[i];
      row.querySelector('.funnel__bar').style.width = v + '%';
      row.querySelector('.funnel__value').innerHTML =
        `<b class="funnel__value-number">${v}</b> из 100 <span class="funnel__value-note">· ≈${fmt(flow*v/100)} в день</span>`;
    });
    $('funnel-sub').textContent = `Из 100 обращений и сколько это в день в ${m.loc} (оценка: поток × конверсия).`;
    $('funnel-insight').innerHTML = state.funnel === 'warm'
      ? `Из 100 тёплых контактов до полной оплаты доходят <b>7</b>. Это массовый поток: его можно вести по очереди, с помощью автоматики.`
      : `Из 100 горячих заявок оплачивают <b>43</b>, в 6 раз больше, чем тёплые контакты. На горячие нужно отвечать первыми, за 15 минут, а не через 8 часов.`;
    setActive($$('[data-funnel]'), btn => btn.dataset.funnel === state.funnel);
  }
  $$('[data-funnel]').forEach(btn => btn.addEventListener('click', () => { state.funnel = btn.dataset.funnel; renderFunnel(); }));

  /* ---------- load scenario ---------- */
  const range = $('n-range');
  const card = $('result');
  function renderLoad(){
    const need = NEED[state.scen], n = state.n, cap = n*HOURS, load = need/cap, per = need/n;
    const st = load > 1.0001 ? 'deficit' : load >= 0.85 ? 'balance' : 'reserve';
    Object.keys(STATUS).forEach(k => card.classList.toggle('status-card--' + k, k === st));
    $('n-out').textContent = fmtN(n);
    $('st-ic').textContent = STATUS[st].icon;
    $('st-name').textContent = `${STATUS[st].name} · загрузка ${fmt(load*100)}%`;
    $('r-per').textContent = fmt(per,1) + ' ч';
    $('r-cap').textContent = fmt(cap) + ' ч';
    $('r-cap-l').textContent = `мощность смены при потребности ${fmt(need)} ч`;
    $('meter-fill').style.width = Math.min(load/1.5*100, 100) + '%';
    let t;
    if (st === 'deficit') t = `Не хватает ≈${fmt(need-cap)} ч работы в день: заявки копятся, ответ задерживается. Нужно минимум ${fmt(Math.ceil(need/HOURS - 1e-9))} человек в смене.`;
    else if (st === 'balance') t = `Нагрузка в норме: ≈${fmt(per,1)} ч на человека при норме 7 ч. Небольшой запас остаётся на всплески.`;
    else t = `Свободно ≈${fmt(cap-need)} ч в день: люди недогружены. Этот запас стоит денег, но пригодится для пиков.`;
    if (state.scen === 'launch') t += ' Пик запуска длится около 2 дней, держать под него постоянный штат невыгодно: лучше подрядчик, переработки или автоматика.';
    $('res-text').textContent = t;
    range.value = n;
    range.setAttribute('aria-valuetext', `${fmtN(n)} менеджеров, ${$('st-name').textContent}`);
    $$('.preset').forEach(b => b.classList.toggle('preset--active', Math.abs(+b.dataset.n - n) < 0.05));
    setActive($$('[data-scen]'), btn => btn.dataset.scen === state.scen);
  }
  range.addEventListener('input', () => { state.n = Math.round(+range.value*10)/10; renderLoad(); });
  $$('.preset').forEach(b => b.addEventListener('click', () => { state.n = +b.dataset.n; renderLoad(); }));
  $$('[data-scen]').forEach(btn => btn.addEventListener('click', () => { state.scen = btn.dataset.scen; renderLoad(); }));

  /* ---------- recommendation modal ---------- */
  const modal = $('reco');
  $$('[data-open-reco]').forEach(b => b.addEventListener('click', () => {
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open','');
  }));
  modal.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => modal.close ? modal.close() : modal.removeAttribute('open')));
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

  /* ---------- reveal on scroll ----------
     Секции, которые видны при загрузке, не трогаем. Остальные прячем
     и плавно показываем, когда они попадают в область видимости.
     При скролле вверх секция снова прячется, когда целиком уходит
     за нижний край экрана. Ушедшие за верхний край остаются видимыми. */
  const REVEAL_SHOW_RATIO = 0.12;

  function initReveal(){
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const el = entry.target;
        if (entry.intersectionRatio >= REVEAL_SHOW_RATIO) {
          el.classList.add('reveal--visible');
        } else if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
          // целиком ниже экрана — значит, скроллим вверх
          el.classList.remove('reveal--visible');
        }
      });
    }, {threshold: [0, REVEAL_SHOW_RATIO], rootMargin: '0px 0px -8% 0px'});

    $$('[data-reveal]').forEach(el => {
      // уже на экране или выше него (страница открыта по якорю) — показываем сразу
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

  setPeriod('aug');
  renderLoad();
  initReveal();
})();
