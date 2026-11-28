/* Рабочее место руководителя: контроль качества */
(function () {
  const { $, esc, Store, toast, openPop, closePop, openModal, closeModal, X, CHECK, SEARCH } = App;
  App.init({ title: 'Контроль качества', role: 'mgr', home: 'manager.html', onHome: () => { reset(); toast('Фильтры сброшены'); } });
  $('#sIc').innerHTML = SEARCH('#130F26').replace('width="17" height="17"', 'width="15" height="15"');
  $('#icF').innerHTML = icon('funnel'); $('#icC').innerHTML = icon('cal');
  $('#icD').innerHTML = icon('chev').replace('class="ic', 'style="width:8px;height:4px" class="ic').replace(/width="\d+" height="\d+"/, 'width="9" height="5"');

  /* ---------- данные ---------- */
  const OWN = { 'Техподдержка': 'Анна Климова', 'Подключения': 'Максим Орлов', 'Подключение': 'Максим Орлов', 'Оплата': 'Артемий Иванов', 'Коммерческий отдел': 'Ирина Павлова', 'Общая очередь': 'Дежурный оператор' };
  const ROWS = (function () {
    let s = 20261128; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const fn = ['Алексей', 'Ольга', 'Сергей', 'Наталья', 'Павел', 'Татьяна', 'Николай', 'Юлия', 'Андрей', 'Анастасия', 'Роман', 'Виктория', 'Евгений', 'Светлана', 'Михаил', 'Ирина'];
    const ln = ['Иванов', 'Смирнова', 'Кузнецов', 'Попова', 'Васильев', 'Новикова', 'Фёдоров', 'Морозова', 'Волков', 'Алексеева', 'Лебедев', 'Семёнова', 'Егоров', 'Павлова', 'Козлов', 'Степанова'];
    const iss = ['Не работает интернет', 'Нестабильное соединение', 'Не подключить роутер', 'Изменение тарифа', 'Отключение интернета', 'Вопрос по оплате', 'Подключение интернета', 'Низкая скорость'];
    const dep = ['Техподдержка', 'Техподдержка', 'Техподдержка', 'Подключения', 'Оплата', 'Коммерческий отдел', 'Общая очередь'];
    const out = MGR_HEAD.map((r, i) => ({ id: i + 1, name: r[0], issue: r[1], dept: r[2], date: r[3], owner: r[4], status: r[5], control: r[6] }));
    for (let i = out.length; i < 200; i++) {
      const d = pick(dep), day = 10 - Math.floor((i - 10) / 21), st = pick(['Успешно завершено', 'Успешно завершено', 'Успешно завершено', 'Неуспешно завершено', 'В работе', 'Ожидает звонка', 'Ожидает решения']);
      const bad = st === 'Ожидает звонка' || st === 'Ожидает решения' || st === 'Неуспешно завершено' ? rnd() < 0.85 : rnd() < 0.06;
      out.push({ id: i + 1, name: pick(fn) + ' ' + pick(ln), issue: pick(iss), dept: d, date: '0' + Math.max(day, 1) + '.11.2026'.replace(/^0(\d\d)/, '$1'), owner: OWN[d], status: st, control: bad ? 'Проблема' : 'Норма' });
    }
    out.forEach((r) => { const p = r.date.split('.'); r.date = (p[0].length < 2 ? '0' + p[0] : p[0].slice(-2)) + '.11.2026'; if (r.dept === 'Подключение') r.dept = 'Подключения'; if (r.status === 'Завершено') r.status = 'Успешно завершено'; if (r.status === 'Завершено успешно') r.status = 'Успешно завершено'; if (r.status === 'Завершено неуспешно') r.status = 'Неуспешно завершено'; });
    return out;
  })();
  const PCLS = { 'Ожидает решения': 'y', 'В работе': 'b', 'Ожидает звонка': 'r', 'Успешно завершено': 'g', 'Неуспешно завершено': 'r', 'Завершено': 'g', 'Проблема': 'r', 'Норма': 'g' };

  /* ---------- статистика ---------- */
  const PERIODS = {
    'Весь период': { t: 1250, ok: 1180, bad: 70, d: [620, 380, 250, 120, 60], u: '+85%', dn: '-10%' },
    'Месяц': { t: 412, ok: 386, bad: 26, d: [205, 124, 83, 40, 20], u: '+88%', dn: '-8%' },
    'Неделя': { t: 105, ok: 98, bad: 7, d: [52, 31, 22, 10, 5], u: '+87%', dn: '-12%' },
    'Сегодня': { t: 18, ok: 15, bad: 3, d: [9, 5, 4, 2, 1], u: '+90%', dn: '-5%' },
  };
  const per = ['Весь период', 'Весь период'];
  const nf = (n) => n.toLocaleString('en-US');
  function renderStats() {
    const a = PERIODS[per[0]], b = PERIODS[per[1]];
    const pb = (i) => `<div class="per"><button class="per-btn" data-per="${i}" aria-haspopup="menu">${per[i]}${icon('chev').replace(/width="\d+" height="\d+"/, 'width="9" height="5"')}</button></div>`;
    $('#stats').innerHTML = `
      <div class="stat"><span class="sa">${icon('grid')}</span><span class="sa-label">Общая сводка</span>${pb(0)}<div class="cols">
        <div><div class="lb">Всего обращений</div><div class="vl">${nf(a.t)}</div></div>
        <div><div class="lb">Успешно завершено</div><div class="vl">${nf(a.ok)} <small class="up">${a.u}</small></div></div>
        <div><div class="lb">Неуспешно завершено</div><div class="vl">${nf(a.bad)} <small class="down">${a.dn}</small></div></div></div></div>
      <div class="stat"><span class="sa">${icon('people')}</span><span class="sa-label">По подразделениям</span>${pb(1)}<div class="cols">
        <div><div class="lb">Техподдержка</div><div class="vl">${nf(b.d[0])}</div></div>
        <div><div class="lb">Оплата</div><div class="vl">${nf(b.d[1])}</div></div>
        <div><div class="lb">Подключения</div><div class="vl">${nf(b.d[2])}</div></div><div><div class="lb">Коммерческий отдел</div><div class="vl">${nf(b.d[3])}</div></div><div><div class="lb">Общая очередь</div><div class="vl">${nf(b.d[4])}</div></div></div></div>`;
  }
  $('#stats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-per]'); if (!b) return; const i = +b.dataset.per;
    const p = openPop(b, Object.keys(PERIODS).map((k) => `<button data-k="${k}" class="${per[i] === k ? 'cur' : ''}">${k}${per[i] === k ? '<span class="ok">✓</span>' : ''}</button>`).join(''));
    p.onclick = (ev) => { const k = ev.target.closest('[data-k]'); if (!k) return; per[i] = k.dataset.k; closePop(); renderStats(); };
  });

  /* ---------- таблица ---------- */
  const st = { q: '', sort: null, dir: 1, page: 1, per: 10, sel: new Set([1, 5, 6]), f: { status: new Set(), dept: new Set(), control: new Set() }, period: 'all' };
  const PER_OPTS = { all: 'Весь период', d11: '11.11.2026', d1011: '10.11–11.11', w1: '01.11–07.11' };
  const dnum = (s) => +s.slice(0, 2);
  const inPeriod = (r) => { const d = dnum(r.date); return st.period === 'all' || (st.period === 'd11' && d === 11) || (st.period === 'd1011' && d >= 10) || (st.period === 'w1' && d <= 7); };
  const COLS = [['name', 'Абонент'], ['issue', 'Обращение'], ['dept', 'Подразделение'], ['date', 'Дата'], ['owner', 'Ответственный'], ['status', 'Статус'], ['control', 'Контроль']];
  const flags = () => Store.get('flags', {});

  function ctrl(r) { return flags()[r.id] ? 'Проблема' : r.control; }
  function filtered() {
    const q = st.q.trim().toLowerCase(); let v = ROWS.filter((r) => {
      if (q && !(r.name + ' ' + r.issue + ' ' + r.dept + ' ' + r.owner).toLowerCase().includes(q)) return false;
      if (st.f.status.size && !st.f.status.has(r.status)) return false;
      if (st.f.dept.size && !st.f.dept.has(r.dept)) return false;
      if (st.f.control.size && !st.f.control.has(ctrl(r))) return false;
      return inPeriod(r);
    });
    if (!st.sort) v = v.slice().sort((a,b) => (ctrl(a) === 'Проблема' || a.status === 'Неуспешно завершено' ? 0 : 1) - (ctrl(b) === 'Проблема' || b.status === 'Неуспешно завершено' ? 0 : 1));
    if (st.sort) { const k = st.sort; v = v.slice().sort((a, b) => { const x = k === 'control' ? ctrl(a) : a[k], y = k === 'control' ? ctrl(b) : b[k]; return (k === 'date' ? dnum(x) - dnum(y) : x.localeCompare(y, 'ru')) * st.dir; }); }
    return v;
  }
  const pages = (n) => Math.max(1, Math.ceil(n / st.per));

  function renderHead(pageRows) {
    const all = pageRows.length && pageRows.every((r) => st.sel.has(r.id)), some = false;
    $('#thead').innerHTML = `<div><button class="cb ${all ? 'on' : some ? 'part' : ''}" id="selAll" aria-label="Выбрать все на странице">${CHECK}</button></div>` +
      COLS.map(([k, l]) => `<div><button class="h ${st.sort === k ? 'active ' + (st.dir === 1 ? '' : 'asc') : ''}" data-sort="${k}">${l}${icon('sort')}</button></div>`).join('');
  }
  const STAGES = ['Новое', 'Ожидает сотрудника', 'В работе', 'Ожидает обратного звонка', 'Ожидает решения', 'Успешно завершено', 'Неуспешно завершено', 'Отменено клиентом'];
  const STATUS_MAP = {'Ожидает звонка':'Ожидает обратного звонка'};
  function render() {
    const v = filtered();
    const groups = STAGES.map((stage) => {
      const cards = v.filter(r => (STATUS_MAP[r.status] || r.status) === stage);
      return `<section class="stage"><header class="stage-head"><span>${stage}</span><b>${cards.length}</b></header><div class="stage-list">${cards.map(r => {
        const c = ctrl(r); return `<article class="kanban-card ${st.sel.has(r.id)?'selected':''}" data-id="${r.id}"><div class="kanban-top"><button class="cb ${st.sel.has(r.id)?'on':''}" data-cb="${r.id}" aria-label="Выбрать">${CHECK}</button><span class="p ${PCLS[c]||'g'}">${c}</span></div><strong>${esc(r.name)}</strong><div class="kanban-issue">${esc(r.issue)}</div><div class="kanban-meta"><span>${esc(r.dept)}</span><span>${r.date}</span></div><div class="kanban-owner">${esc(r.owner)}</div></article>`;
      }).join('') || '<div class="stage-empty">Нет обращений</div>'}</div></section>`;
    }).join('');
    $('#thead').innerHTML = '';
    $('#tbody').innerHTML = `<div class="board-wrap"><button class="board-arrow prev" aria-label="Прокрутить влево\u0022 data-board-scroll="-1">‹</button><div class="kanban-board">${groups}</div><button class="board-arrow next" aria-label="Прокрутить вправо" data-board-scroll="1">›</button></div>`;
    $('#tfoot').innerHTML = `<div class="board-summary">Показано ${v.length} обращений · Выбрано ${st.sel.size}</div>`;
    $('#bFilter').classList.toggle('on', st.f.status.size + st.f.dept.size + st.f.control.size > 0);
    $('#bPeriod').classList.toggle('on', st.period !== 'all');
  }
  function reset() { st.q = ''; $('#q').value = ''; st.f = { status: new Set(), dept: new Set(), control: new Set() }; st.period = 'all'; st.sort = null; st.page = 1; render(); }

  $('#q').addEventListener('input', (e) => { st.q = e.target.value; st.page = 1; render(); });
  $('#thead').addEventListener('click', (e) => {
    if (e.target.closest('#selAll')) {
      const v = filtered().slice((st.page - 1) * st.per, st.page * st.per); const all = v.every((r) => st.sel.has(r.id));
      v.forEach((r) => (all ? st.sel.delete(r.id) : st.sel.add(r.id))); render(); return;
    }
    const b = e.target.closest('[data-sort]'); if (!b) return; const k = b.dataset.sort;
    if (st.sort !== k) { st.sort = k; st.dir = 1; } else if (st.dir === 1) st.dir = -1; else { st.sort = null; st.dir = 1; }
    render();
  });
  $('#tbody').addEventListener('click', (e) => {
    const arrow = e.target.closest('[data-board-scroll]');
    if (arrow) { const board = $('#tbody').querySelector('.kanban-board'); board.scrollBy({left: Number(arrow.dataset.boardScroll) * Math.max(300, board.clientWidth * 0.78), behavior: 'smooth'}); return; }
    const cb = e.target.closest('[data-cb]');
    if (cb) { const id = +cb.dataset.cb; st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); render(); return; }
    const r = e.target.closest('[data-id]'); if (r) openCase(+r.dataset.id);
  });
  $('#tfoot').addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#prev')) { st.page--; render(); }
    else if (t.closest('#next')) { st.page++; render(); }
    else if (t.closest('#perPage')) {
      const p = openPop(t.closest('#perPage'), [10, 20, 50].map((n) => `<button data-n="${n}" class="${st.per === n ? 'cur' : ''}">${n} на странице</button>`).join(''), { align: 'left' });
      p.onclick = (ev) => { const b = ev.target.closest('[data-n]'); if (!b) return; st.per = +b.dataset.n; st.page = 1; closePop(); render(); };
    } else if (t.closest('#pageSel')) {
      const n = pages(filtered().length);
      const p = openPop(t.closest('#pageSel'), '<div style="max-height:260px;overflow:auto">' + Array.from({ length: n }, (_, i) => `<button data-p="${i + 1}" class="${st.page === i + 1 ? 'cur' : ''}">Страница ${i + 1}</button>`).join('') + '</div>', { align: 'right' });
      p.onclick = (ev) => { const b = ev.target.closest('[data-p]'); if (!b) return; st.page = +b.dataset.p; closePop(); render(); };
    }
  });

  /* фильтр */
  $('#bFilter').onclick = (e) => {
    const grp = (key, title, vals) => `<h5>${title}</h5>` + vals.map((v) => `<label><input type="checkbox" data-k="${key}" value="${v}" ${st.f[key].has(v) ? 'checked' : ''}> ${v}</label>`).join('');
    const p = openPop(e.currentTarget, grp('status', 'Статус', ['Ожидает решения', 'В работе', 'Ожидает звонка', 'Успешно завершено', 'Неуспешно завершено']) + grp('dept', 'Подразделение', ['Техподдержка', 'Оплата', 'Подключения', 'Коммерческий отдел', 'Общая очередь']) + grp('control', 'Контроль', ['Проблема', 'Норма']) + '<div class="sep"></div><button data-reset>Сбросить фильтры</button>', { align: 'left' });
    p.addEventListener('change', (ev) => { const i = ev.target; if (!i.dataset.k) return; i.checked ? st.f[i.dataset.k].add(i.value) : st.f[i.dataset.k].delete(i.value); st.page = 1; render(); });
    p.addEventListener('click', (ev) => { if (ev.target.closest('[data-reset]')) { st.f = { status: new Set(), dept: new Set(), control: new Set() }; closePop(); render(); } });
  };
  $('#bPeriod').onclick = (e) => {
    const p = openPop(e.currentTarget, Object.entries(PER_OPTS).map(([k, l]) => `<button data-k="${k}" class="${st.period === k ? 'cur' : ''}">${l}${st.period === k ? '<span class="ok">✓</span>' : ''}</button>`).join(''), { align: 'left' });
    p.onclick = (ev) => { const b = ev.target.closest('[data-k]'); if (!b) return; st.period = b.dataset.k; st.page = 1; closePop(); render(); };
  };
  $('#bAct').onclick = (e) => {
    const n = st.sel.size;
    const p = openPop(e.currentTarget, `<h5>Выбрано: ${n}</h5><button data-a="open" ${n ? '' : 'disabled style="opacity:.4"'}>Открыть обращение${n > 1 ? ' (первое из выбранных)' : ''}</button>
      <button data-a="csv" ${n ? '' : 'disabled style="opacity:.4"'}>Экспорт выбранных (CSV)</button><button data-a="clear" ${n ? '' : 'disabled style="opacity:.4"'}>Снять выделение</button><div class="sep"></div><button data-a="hist">История замечаний и правил AI</button>`, { align: 'right' });
    p.onclick = (ev) => {
      const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; closePop(); const a = b.dataset.a;
      if (a === 'open') openCase([...st.sel][0]); else if (a === 'csv') csv(ROWS.filter((r) => st.sel.has(r.id)), 'selected'); else if (a === 'clear') { st.sel.clear(); render(); } else history();
    };
  };
  $('#export').onclick = () => { const v = filtered(); csv(v, 'report'); };
  function csv(rows, name) {
    const h = ['Абонент', 'Обращение', 'Подразделение', 'Дата', 'Ответственный', 'Статус', 'Контроль'];
    const t = [h].concat(rows.map((r) => [r.name, r.issue, r.dept, r.date, r.owner, r.status, ctrl(r)])).map((l) => l.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv;charset=utf-8' })); a.download = `skynet_${name}_${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
    toast(`Отчёт сохранён: ${rows.length} обращений`);
  }

  /* ---------- диалог обращения ---------- */
  const SCRIPT = {
    'Не работает интернет': ['Здравствуйте, интернет не работает с утра.', 'Горит ли на роутере индикатор LOS?', 'Да, горит красным.', 'проверил линию — на участке найдена авария, бригада уже выехала'],
    'Нестабильное соединение': ['Добрый день, соединение постоянно обрывается.', 'Обрывы происходят по Wi-Fi или и по кабелю тоже?', 'И по Wi-Fi, и по кабелю.', 'перезапустил порт и обновил профиль линии, обрывы должны прекратиться'],
    'Не подключить роутер': ['Здравствуйте, не получается подключить роутер.', 'Какая модель роутера и какие индикаторы горят?', 'Роутер арендованный, горит только питание.', 'продиктовал параметры подключения (PPPoE), роутер настроен'],
    'Изменение тарифа': ['Добрый день, хочу сменить тариф.', 'На какой тариф вы хотели бы перейти?', 'На самый быстрый, 500 Мбит/с.', 'оформил смену тарифа, новые условия действуют со следующего расчётного периода'],
    'Отключение интернета': ['Здравствуйте, мне отключили интернет, хотя я платил.', 'Когда вы вносили платёж и каким способом?', 'Позавчера, через банковское приложение.', 'платёж найден и привязан к лицевому счёту, доступ восстановлен'],
    'Вопрос по оплате': ['Добрый день, не понимаю, как оплатить услугу.', 'Вам удобнее оплатить картой онлайн или через банк?', 'Картой онлайн.', 'отправил ссылку на оплату и описание способов: skynet.ru/metody-oplaty'],
    'Подключение интернета': ['Здравствуйте, хочу подключить интернет.', 'Назовите, пожалуйста, адрес подключения.', 'Улица Садовая, дом 3, квартира 9.', 'подтвердил техническую возможность и согласовал визит монтажника'],
    'Низкая скорость': ['Добрый день, скорость намного ниже тарифа.', 'Измерение проводили по кабелю или по Wi-Fi?', 'По Wi-Fi, по кабелю не пробовал.', 'проверил линию, рекомендовал подключить кабель и сменить канал Wi-Fi'],
  };
  function dialogFor(r) {
    const s = SCRIPT[r.issue] || SCRIPT['Не работает интернет']; const bad = ctrl(r) === 'Проблема'; const first = r.name.split(' ')[0];
    const m = [
      { who: 'ai', t: '10:02', text: 'Здравствуйте! Это голосовой ассистент SkyNet. Чем могу помочь?' },
      { who: 'client', t: '10:02', text: s[0] },
      { who: 'ai', t: '10:03', text: s[1] },
      { who: 'client', t: '10:03', text: s[2] },
    ];
    if (bad) m.push({ who: 'ai', t: '10:04', text: 'Платёж и заявки обрабатываются до трёх рабочих дней, пожалуйста, подождите. Если ничего не изменится — позвоните позже.' });
    else m.push({ who: 'ai', t: '10:04', text: `Подтверждаю: «${r.issue}». Передаю обращение в подразделение «${r.dept}».` });
    if (bad) m.push({ who: 'client', t: '10:05', text: 'Мне нужно решить вопрос сегодня, соедините со специалистом.' });
    m.push({ who: 'ai', t: '10:05', text: `Обращение передано специалисту: ${r.owner}.` });
    if (bad) {
      m.push({ who: 'employee', t: '10:12', text: `${first}, здравствуйте. Мне нужно, чтобы вы заново рассказали, что случилось и какой у вас адрес.` });
      m.push({ who: 'client', t: '10:13', text: 'Я уже всё рассказывал ассистенту…' });
      m.push({ who: 'employee', t: '10:19', text: 'Сегодня я ничем помочь не могу, попробуйте обратиться завтра.' });
    } else {
      m.push({ who: 'employee', t: '10:11', text: `${first}, здравствуйте! Меня зовут ${r.owner.split(' ')[0]}. Вижу, что вы уже всё рассказали ассистенту, повторять не нужно.` });
      m.push({ who: 'employee', t: '10:16', text: `Я ${s[3]}.` });
      if (r.status === 'Завершено') m.push({ who: 'client', t: '10:17', text: 'Спасибо, всё работает!' });
    }
    return m;
  }

  const rem = () => Store.get('remarks', []), rul = () => Store.get('rules', []);
  const ERR = { ai: ['Неверная информация', 'Не понял запрос клиента', 'Превышение полномочий', 'Не провёл идентификацию', 'Другое'], employee: ['Грубый или неподходящий тон', 'Неверное решение', 'Повторный опрос клиента', 'Не выполнил обязательство', 'Другое'] };
  const today = () => new Date().toLocaleDateString('ru-RU');

  function recHTML(items, kind) {
    if (!items.length) return `<div class="note" style="margin:6px 3px">${kind === 'rem' ? 'Замечаний пока нет.' : 'Предложений по правилам пока нет.'}</div>`;
    return items.slice().reverse().map((x) => kind === 'rem'
      ? `<div class="hi"><div class="top"><span>${esc(x.kind)}</span><span class="tag g">Направлено</span></div><div>${esc(x.comment)}</div><div class="meta">Для: ${esc(x.employee)} · «${esc(x.issue)}», ${esc(x.client)} · ${esc(x.date)}</div></div>`
      : `<div class="hi" data-rule="${x.id}"><div class="top"><span>${esc(x.kind)}</span><span class="tag ${x.status === 'approved' ? 'g' : x.status === 'rejected' ? 'r' : 'y'}">${{ proposed: 'На проверке', approved: 'Утверждено', rejected: 'Отклонено' }[x.status]}</span></div>
        <textarea class="rt" rows="2" style="width:100%;margin:4px 0;border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px;resize:vertical">${esc(x.rule)}</textarea>
        ${x.history && x.history.length ? `<div class="rule-edit-history"><b>История изменений:</b> ${x.history.map(h => esc(h.date + ' — ' + h.rule)).join(' · ')}</div>` : `<div class="rule-edit-history">История изменений пока пустая</div>`}
        <div class="meta">«${esc(x.issue)}», ${esc(x.client)} · ${esc(x.date)}${x.status === 'approved' ? ' · применяется к последующим разговорам' : ''}</div>
        <div class="rule-edit-actions">${x.status !== 'proposed' ? '<button class="btn sec" data-edit-rule>Сохранить корректировку и отправить на проверку</button>' : ''}<button class="btn grn" data-ap="1">${x.status === 'proposed' ? 'Утвердить и применить' : 'Проверить и утвердить'}</button>${x.status === 'proposed' ? '<button class="btn sec" data-ap="0">Отклонить</button>' : ''}</div></div>`).join('');
  }
  function bindRules(root, after) {
    root.addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit-rule]'); if (edit) { const card = edit.closest('[data-rule]'), all = rul(), r = all.find((x) => x.id === card.dataset.rule), ta = card.querySelector('.rt'); if (!r || !ta) return; const revised = ta.value.trim(); if (!revised && !r.rule) { toast('Текст правила не может быть пустым'); return; } r.history = r.history || []; r.history.push({date: today() + ' ' + new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}), rule: r.rule}); r.rule = revised; r.status = 'proposed'; Store.set('rules', all); toast('Корректировка сохранена и отправлена на повторную проверку'); after(); return; } const b = e.target.closest('[data-ap]'); if (!b) return; const card = b.closest('[data-rule]'); const all = rul(); const r = all.find((x) => x.id === card.dataset.rule); if (!r) return;
      const t = card.querySelector('.rt'); if (t && t.value.trim() !== r.rule) { r.history = r.history || []; r.history.push({date: today() + ' ' + new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}), rule: r.rule}); r.rule = t.value.trim() || r.rule; }
      r.status = b.dataset.ap === '1' ? 'approved' : 'rejected'; Store.set('rules', all);
      toast(r.status === 'approved' ? 'Правило утверждено и добавлено в базу поведения AI' : 'Предложение отклонено'); after();
    });
  }

  function openCase(id) {
    const r = ROWS.find((x) => x.id === id); if (!r) return; const dlg = dialogFor(r); let tab = 'dlg'; let open = -1;
    const marked = () => { const s = new Set(); rem().filter((x) => x.caseId === id).forEach((x) => s.add(x.msg)); rul().filter((x) => x.caseId === id).forEach((x) => s.add(x.msg)); return s; };
    const m = openModal('', 'wide');
    function paint() {
      const mk = marked(), c = ctrl(r), nr = rem().filter((x) => x.caseId === id), nu = rul().filter((x) => x.caseId === id);
      m.innerHTML = `<div class="mh"><h3>${esc(r.issue)} · ${esc(r.name)}</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div>
        <div class="chips-row"><span class="p o">${r.dept}</span><span class="p o">${r.owner}</span><span class="p o">${r.date}</span><span class="p ${PCLS[r.status]}">${r.status}</span><span class="p ${PCLS[c]}">${c}</span></div>
        <div class="tabs"><button data-tab="dlg" class="${tab === 'dlg' ? 'on' : ''}">Диалог</button><button data-tab="rec" class="${tab === 'rec' ? 'on' : ''}">Замечания и правила (${nr.length + nu.length})</button></div>
        ${tab === 'dlg' ? `<div class="dlg">${dlg.map((x, i) => `<div class="dm ${x.who} ${mk.has(i) ? 'bad' : ''}"><div class="who"><span>${{ client: 'Клиент', ai: 'AI-ассистент', employee: 'Сотрудник · ' + r.owner }[x.who]} · ${x.t}</span>${x.who !== 'client' ? `<button class="flag" data-flag="${i}">${mk.has(i) ? 'Ошибка отмечена' : 'Отметить ошибку'}</button>` : ''}</div>${esc(x.text)}
          ${open === i ? `<div class="errform"><label class="field"><span>Тип ошибки</span><select id="et">${ERR[x.who].map((o) => `<option>${o}</option>`).join('')}</select></label><label class="field"><span>Комментарий</span><textarea id="ec" rows="2" placeholder="Что именно сделано неверно"></textarea></label>
          <div class="actions" style="margin-top:6px"><button class="btn sec" data-cancel>Отмена</button><button class="btn pri" data-save="${i}">${x.who === 'ai' ? 'Предложить правило' : 'Направить замечание'}</button></div></div>` : ''}</div>`).join('')}</div>
          <div class="note">Ошибка сотрудника → ему направляется замечание. Ошибка AI → формируется предложение правила, которое вступает в силу после проверки и утверждения.</div>`
        : `<div class="hist"><h5 style="font-size:12px;color:var(--muted);font-weight:500">Замечания сотруднику</h5>${recHTML(nr, 'rem')}<h5 style="font-size:12px;color:var(--muted);font-weight:500;margin-top:4px">Правила AI</h5>${recHTML(nu, 'rule')}</div>`}
        <div class="actions"><button class="btn sec" data-close>Закрыть</button></div>`;
    }
    paint();
    m.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-tab]')) { tab = t.closest('[data-tab]').dataset.tab; paint(); }
      else if (t.closest('[data-flag]')) { open = open === +t.dataset.flag ? -1 : +t.dataset.flag; paint(); }
      else if (t.closest('[data-cancel]')) { open = -1; paint(); }
      else if (t.closest('[data-save]')) {
        const i = +t.closest('[data-save]').dataset.save, x = dlg[i], comment = $('#ec', m).value.trim(), kind = $('#et', m).value;
        if (!comment) { $('#ec', m).closest('.field').classList.add('err'); toast('Добавьте комментарий'); return; }
        const base = { id: 'x' + Date.now(), caseId: id, msg: i, client: r.name, issue: r.issue, kind, comment, quote: x.text, date: today() };
        if (x.who === 'employee') { const a = rem(); a.push(Object.assign(base, { employee: r.owner, read: false })); Store.set('remarks', a); toast(`Замечание направлено: ${r.owner}`); }
        else { const a = rul(); a.push(Object.assign(base, { status: 'proposed', rule: `При обращении по теме «${r.issue}» не допускать ошибку «${kind.toLowerCase()}»: ${comment}` })); Store.set('rules', a); toast('Предложение правила сформировано и ждёт утверждения'); }
        const f = flags(); f[id] = true; Store.set('flags', f); open = -1; paint(); render();
      }
    });
    bindRules(m, paint);
  }

  /* ---------- история замечаний и правил ---------- */
  function history(tab = 'rem') {
    const m = openModal('', 'wide');
    function paint() {
      const a = rem(), b = rul();
      m.innerHTML = `<div class="mh"><h3>История замечаний и правил AI</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div>
        <div class="tabs"><button data-tab="rem" class="${tab === 'rem' ? 'on' : ''}">Замечания (${a.length})</button><button data-tab="rule" class="${tab === 'rule' ? 'on' : ''}">Правила AI (${b.length})</button></div>
        <div class="hist">${tab === 'rem' ? recHTML(a, 'rem') : recHTML(b, 'rule')}</div>
        <div class="note">Откройте обращение в таблице и отметьте ошибку в диалоге — запись появится здесь.</div><div class="actions"><button class="btn sec" data-close>Закрыть</button></div>`;
    }
    paint();
    m.addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; paint(); } });
    bindRules(m, paint);
  }

  /* уведомления руководителя: правила на проверке */
  App.setBell(() => {
    const p = rul().filter((x) => x.status === 'proposed');
    return { unread: p.length, html: '<h5>Уведомления</h5>' + (p.length ? p.map((x) => `<button class="it new" data-open-hist><b>Правило AI ждёт проверки</b>${esc(x.kind)}<br><small>«${esc(x.issue)}», ${esc(x.client)}</small></button>`).join('') : '<div class="it"><small>Нет предложений правил на проверке.</small></div>'),
      onOpen: (pop) => pop.addEventListener('click', (e) => { if (e.target.closest('[data-open-hist]')) { App.closePop(); history('rule'); } }) };
  });

  renderStats(); render();
})();
