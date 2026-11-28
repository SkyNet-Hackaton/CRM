/* Общий каркас: боковая панель, шапка, всплывающие меню, модальные окна, тосты, хранилище */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const Store = {
    get(k, d) { try { const v = localStorage.getItem('skynet.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('skynet.' + k, JSON.stringify(v)); } catch (e) {} },
  };

  /* ---------- тост ---------- */
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  /* ---------- всплывающие меню ---------- */
  let curPop = null;
  function closePop() { if (curPop) { curPop.remove(); curPop = null; } }
  function openPop(anchor, html, opts = {}) {
    closePop();
    const p = document.createElement('div');
    p.className = 'pop ' + (opts.cls || '');
    p.innerHTML = html;
    document.body.appendChild(p);
    const r = anchor.getBoundingClientRect();
    const pw = p.offsetWidth, ph = p.offsetHeight;
    let left = opts.align === 'left' ? r.left : r.right - pw;
    left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
    let top = r.bottom + 6;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 6);
    p.style.left = left + window.scrollX + 'px';
    p.style.top = top + window.scrollY + 'px';
    curPop = p; p._anchor = anchor;
    return p;
  }
  document.addEventListener('mousedown', (e) => {
    if (curPop && !curPop.contains(e.target) && !(curPop._anchor && curPop._anchor.contains(e.target))) closePop();
  });

  /* ---------- модальное окно ---------- */
  let curModal = null;
  function closeModal() {
    if (!curModal) return;
    curModal.ov.remove(); curModal.m.remove();
    const f = curModal.focus; curModal = null; if (f && f.focus) f.focus();
  }
  function openModal(html, cls = '') {
    closeModal(); closePop();
    const ov = document.createElement('div'); ov.className = 'overlay';
    const m = document.createElement('div'); m.className = 'modal ' + cls; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = html;
    document.body.append(ov, m);
    ov.addEventListener('mousedown', closeModal);
    m.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
    curModal = { ov, m, focus: document.activeElement };
    const f = m.querySelector('input,textarea,select,[data-close]'); if (f && f.tagName !== 'BUTTON') f.focus();
    return m;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (curModal) closeModal(); else closePop(); } });

  const X = '<svg class="ic" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="#000" stroke-width="2" stroke-linecap="round"/></svg>';
  const CHECK = '<svg class="ic" width="12" height="9" viewBox="0 0 12 9" fill="none"><path d="M1.5 4.5l3 3 6-6.2" stroke="#1C1D22" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SEARCH = (c) => `<svg class="ic" width="17" height="17" viewBox="0 0 17 17" fill="none"><circle cx="7.5" cy="7.5" r="6.75" stroke="${c}" stroke-width="1.5"/><path d="M12.5 12.5l3.5 3.5" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const USER = '<svg class="ic" width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="6.3" r="3.1" stroke="#4C6B33" stroke-width="1.5"/><path d="M3.4 15.3c0-2.9 2.5-4.6 5.6-4.6s5.6 1.7 5.6 4.6" stroke="#4C6B33" stroke-width="1.5" stroke-linecap="round"/></svg>';
  const PHONE = '<svg class="ic" width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- каркас ---------- */
  const NAV_OPERATOR = [ { id: 'chat', cy: 156, tip: 'Обращения', active: true } ];
  // Руководителю оставлена только одна основная иконка навигации — обращения (папка).
  const NAV_MANAGER = [
    { id: 'chat', cy: 156, tip: 'Обращения', active: true },
  ];
  function init(cfg) {
    const side = $('#sidebar');
    side.innerHTML = `<a class="logo" href="index.html" aria-label="SkyNet"><img src="assets/logo.png" alt="SkyNet"></a>` +
      (cfg.role === 'mgr' ? NAV_MANAGER : NAV_OPERATOR).map((n) => `<button class="nav-btn ${n.active ? 'active' : ''}" style="top:${n.cy - 28}px" data-nav="${n.id}" data-tip="${n.tip}" aria-label="${n.tip}">${icon(n.id === 'chat' && cfg.role === 'mgr' ? 'folder' : n.id)}${n.badge ? `<span class="badge">${n.badge}</span>` : ''}</button>`).join('') +
      `<button class="nav-btn logout" data-nav="logout" data-tip="Выйти" aria-label="Выйти">${icon('logout')}</button>`;
    side.addEventListener('click', (e) => {
      const b = e.target.closest('[data-nav]'); if (!b) return;
      const id = b.dataset.nav;
      if (id === 'chat') { if (cfg.onHome) cfg.onHome(); else location.href = cfg.home; }
      else if (id === 'logout') {
        const m = openModal(`<div class="mh"><h3>Выйти из системы?</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div><p style="font-size:14px;line-height:20px;color:#45464E;padding:0 3px">Это демо-версия: данные хранятся только в вашем браузере. Выход вернёт вас на рабочее место оператора.</p><div class="actions"><button class="btn sec" data-close>Отмена</button><button class="btn pri" id="lo">Выйти</button></div>`);
        $('#lo', m).onclick = () => { location.href = 'index.html'; };
      } else toast('Раздел «' + b.dataset.tip + '» не входит в прототип');
    });

    $('#top').innerHTML = `<h1>${cfg.title}</h1><div class="right">
      <div class="select ${cfg.role === 'mgr' ? 'mgr' : ''}" id="roleSelect"><button class="select-btn" aria-haspopup="listbox"><span class="lbl">${cfg.role === 'mgr' ? 'Руководитель' : 'Оператор'}</span>${icon('chev')}</button></div>
      <button class="bell" id="bell" aria-label="Уведомления">${icon('bell')}<i class="dot hidden"></i></button>
      <button class="avatar" id="ava" aria-label="Профиль">${USER}</button></div>`;
    $('#roleSelect .select-btn').onclick = (e) => {
      const p = openPop(e.currentTarget, ['Оператор|index.html', 'Руководитель|manager.html'].map((s) => { const [n, h] = s.split('|'); const cur = (cfg.role === 'mgr') === (n === 'Руководитель'); return `<button data-h="${h}" class="${cur ? 'cur' : ''}">${n}${cur ? '<span class="ok">✓</span>' : ''}</button>`; }).join(''));
      p.onclick = (ev) => { const b = ev.target.closest('[data-h]'); if (b) location.href = b.dataset.h; };
    };
    $('#ava').onclick = (e) => { const p = openPop(e.currentTarget, `<h5>${cfg.role === 'mgr' ? 'Руководитель · Светлана Громова' : 'Оператор · Анна Климова'}</h5><button data-a="p">Мой профиль</button><button data-a="s">Настройки</button><button data-a="r">Сбросить настройки интерфейса</button><div class="sep"></div><button data-a="o">Выйти</button>`); p.onclick = (ev) => { const b = ev.target.closest('[data-a]'); if (!b) return; closePop(); if (b.dataset.a === 'o') document.querySelector('[data-nav=logout]').click(); else if (b.dataset.a === 'r') { try { Object.keys(localStorage).filter((k) => k.indexOf('skynet.') === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) {} location.reload(); } else toast('Это демо-версия: раздел не реализован'); }; };

    const crumbs = $('#crumbs');
    if (crumbs) {
      crumbs.innerHTML = `<a href="${cfg.home}" aria-label="Главная">${icon('home')}</a><span>/</span><span>Меню обращений</span>`;
      const crumbLink = $('a', crumbs);
      if (crumbLink) crumbLink.addEventListener('click', (e) => { if (cfg.onHome) { e.preventDefault(); cfg.onHome(); } });
    }
  }

  function setBell(builder) {
    const b = $('#bell');
    const refresh = () => { const { unread } = builder(); b.querySelector('.dot').classList.toggle('hidden', !unread); };
    refresh();
    b.onclick = () => { const r = builder(); const p = openPop(b, r.html, { cls: 'notif' }); if (r.onOpen) r.onOpen(p, refresh); };
    return refresh;
  }

  window.App = { $, esc, Store, toast, openPop, closePop, openModal, closeModal, init, setBell, X, CHECK, SEARCH, PHONE };
})();
