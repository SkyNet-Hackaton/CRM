/* Рабочее место оператора */
(function () {
  const { $, esc, Store, toast, openPop, closePop, openModal, closeModal, X, CHECK, SEARCH } = App;
  const BASE = { total: 71, new: 6, work: 15 };
  const GROUP = { new: ['new', 'waiting'], work: ['work', 'callback', 'pending'] };
  const EMOJI = ['🙂', '👍', '🙏', '😊', '✅', '📞', '⏳', '🔧', '📶', '💳', '📍', '👌'];
  const DEPARTMENTS = ['Техподдержка', 'Оплата', 'Подключения', 'Коммерческий отдел', 'Общая очередь'];
  const deptOf = (c) => c.department || (c.profile.topic === 'Оплата' ? 'Оплата' : /подключ|новое/i.test(c.profile.topic) ? 'Подключения' : /тариф/i.test(c.profile.topic) ? 'Коммерческий отдел' : /роутер|оборуд/i.test(c.profile.topic) ? 'Техподдержка' : 'Общая очередь');
  const queueAssign = (c) => { if (!c.department) c.department = deptOf(c); return c.department; };
  // Match demo avatar gender to the customer's first name (female: person1/3/5/7, male: person2/4/6/8).
  const FEMALE_NAMES = new Set(['Елена','Наталья','Ольга','Мария','Екатерина','Анна','Татьяна','Ирина','Юлия','Светлана','Дарья','Анастасия','Валерия','Людмила','Полина','Виктория','Ксения','Алиса','София','Надежда','Зоя','Мила','Арина']);
  const avatarSrc = (c) => {
    const first = String(c.name || c.profile?.fio || '').trim().split(/\s+/)[0];
    const female = FEMALE_NAMES.has(first);
    const genderPool = female ? [1,3,5,7] : [2,4,6,8];
    const id = Math.abs(Number(c.id) || 0);
    return `assets/avatars/person${genderPool[id % genderPool.length]}.jpg`;
  };

  App.init({ title: 'Обращения', role: 'op', home: 'index.html', onHome: () => { filter = 'all'; activeStatus = 'all'; $('#q').value = ''; selId = visible()[0]?.id || convs[0]?.id || null; renderChips(); renderList(); if (selId) { openChatDrawer(); renderChat(); } else closeChatDrawer(); toast('Список обращений обновлён'); } });
  $('#sIc2').innerHTML = SEARCH('#9995A9');

  const storedConvs = Store.get('convs', null);
  let convs = (Array.isArray(storedConvs) && storedConvs.length)
    ? storedConvs.filter(c => c && typeof c === 'object')
    : JSON.parse(JSON.stringify(DEMO_CONVS));

  // Restore the original Elena Sokolova demo case as the guaranteed first-open conversation.
  // This deliberately replaces stale saved copies, so old browser data cannot hide or corrupt it.
  const elenaSeed = DEMO_CONVS.find(c => c && c.name === 'Елена Соколова');
  if (elenaSeed) {
    convs = convs.filter(c => c.name !== elenaSeed.name && Number(c.id) !== Number(elenaSeed.id));
    convs.unshift(JSON.parse(JSON.stringify(elenaSeed)));
  }
  convs.forEach((c) => {
    if (!c.profile || typeof c.profile !== 'object') c.profile = {};
    if (!Array.isArray(c.msgs)) c.msgs = [];
    if (!c.name) c.name = c.profile.fio || 'Абонент';
    if (!c.preview) c.preview = c.profile.topic || 'Обращение';
    if (!c.status || !STATUS[c.status]) c.status = 'new';
    if (!c.time) c.time = '12:00';
    if (!c.profile.topic) c.profile.topic = c.preview || 'Обращение';
    if (!c.summary) c.summary = `${c.name} обратился по теме «${String(c.profile.topic).toLowerCase()}». Требуется уточнить детали и предложить следующий шаг.`;
  });
  convs.forEach((c) => {
    const p = c.profile, topic = (p.topic || '').toLowerCase();
    if (!p.secondaryNeed) p.secondaryNeed = topic.includes('оплат') ? 'Уточнить способ оплаты и получить подтверждение зачисления' : topic.includes('подключ') ? 'Подобрать тариф и согласовать дату монтажа' : 'Проверить стабильность линии и исключить проблему Wi-Fi';
    if (!p.priorityLabel) p.priorityLabel = c.id === 1 || c.id === 4 ? 'Высокий' : c.id === 3 ? 'Средний' : 'Низкий';
    if (!p.priority) p.priority = p.priorityLabel === 'Высокий' ? 'high' : p.priorityLabel === 'Низкий' ? 'low' : 'medium';
    if (!p.urgency) p.urgency = c.id === 1 ? 'Срочно · клиент работает из дома, доступ отсутствует' : c.id === 4 ? 'Повышенная · частые обрывы связи' : 'Обычная · сроки согласовать с клиентом';
    if (!p.advice) p.advice = topic.includes('оплат') ? 'Проверить статус транзакции, сверить лицевой счёт и при необходимости передать запрос платёжному специалисту.' : topic.includes('подключ') ? 'Проверить техническую возможность по адресу, предложить тарифы и согласовать окно подключения.' : 'Проверить диагностику линии, уточнить время возникновения проблемы и предложить следующий шаг.';
    if (!p.contract) p.contract = p.account && p.account !== '—' ? `Договор абонента · ЛС ${p.account} · статус уточнить` : 'Договор не оформлен / требуется проверка';
    if (!p.connection) p.connection = c.id === 3 ? 'Новое подключение · техническая возможность не подтверждена' : 'Активное подключение · состояние требует диагностики';
    if (!c.department) c.department = deptOf(c);
  });
  // Expanded demo inbox: show many chats per department, deterministically generated.
  const demoNames = ['Алексей Морозов','Наталья Белова','Сергей Павлов','Ольга Иванова','Денис Смирнов','Мария Кузнецова','Виктор Соколов','Екатерина Попова','Артём Волков','Ирина Лебедева','Максим Орлов','Анна Фёдорова','Павел Новиков','Татьяна Васильева','Роман Егоров','Юлия Михайлова','Михаил Семёнов','Дарья Петрова','Андрей Крылов','Светлана Захарова'];
  const demoTopics = {
    'Техподдержка':['Не работает интернет','Низкая скорость','Нестабильное соединение','Не подключается роутер'],
    'Оплата':['Не проходит оплата','Вопрос по начислениям','Оплата не отображается','Уточнение задолженности'],
    'Подключения':['Подключение интернета','Проверка адреса','Нужен монтаж','Срок подключения'],
    'Коммерческий отдел':['Изменение тарифа','Подобрать тариф','Условия акции','Продление договора'],
    'Общая очередь':['Общий вопрос','Не работает интернет','Вопрос по услугам','Уточнить информацию']
  };
  const demoStatus = ['new','waiting','work','callback','pending'];
  const deptMinimum = 12;
  DEPARTMENTS.forEach((department, di) => {
    let existing = convs.filter(c => queueAssign(c) === department).length;
    while (existing < deptMinimum) {
      const n = convs.length + 1, name = demoNames[(n + di * 3) % demoNames.length], topic = demoTopics[department][existing % demoTopics[department].length];
      const preview = topic + (department === 'Техподдержка' ? ' · нужна помощь' : department === 'Оплата' ? ' · уточнить платёж' : ' · требуется консультация');
      const status = demoStatus[(existing + di) % demoStatus.length];
      const urgency = status === 'callback' ? 'Повышенная · ожидается обратный звонок' : status === 'pending' ? 'Обычная · ожидает решения' : 'Стандартная · уточняется в диалоге';
      convs.push({ id: 1000 + di * 100 + existing, name, preview, time: ['13:42','13:36','13:28','13:15','12:58','12:47'][existing % 6], status, online: false, unread: existing % 4 === 0 ? 1 : 0, badge: true, department,
        summary: `${name.split(' ')[0]} обратился по теме «${topic.toLowerCase()}». Требуется уточнить детали и предложить следующий шаг.`, profile: { fio: name, phone: '+7 (900) 000-00-00', account: 'Демо', address: '—', service: 'Услуга абонента', contract: 'Демо-профиль', connection: 'Статус требует проверки', topic, problem: topic, clarify: 'Подробности уточнить в чате', wish: topic, secondaryNeed: 'Уточнить дополнительные пожелания', priorityLabel: existing % 5 === 0 ? 'Высокий' : 'Средний', priority: existing % 5 === 0 ? 'high' : 'medium', urgency, advice: 'Уточнить обстоятельства обращения, проверить сведения и зафиксировать дальнейший шаг.' }, msgs: [{ from: 'in', date: 'Сегодня', text: `Здравствуйте! Обращаюсь по вопросу: ${topic.toLowerCase()}.`, t: ['13:42','13:36','13:28','13:15','12:58','12:47'][existing % 6] }] });
      existing++;
    }
  });
  // Demo transcript: explicit AI turn, visually distinct from client/operator messages.
  convs.slice(0, 4).forEach((c) => { if (!c.msgs.some(m => m.from === 'ai')) c.msgs.splice(Math.min(1, c.msgs.length), 0, { from: 'ai', text: `AI: выявлена основная потребность — ${c.profile.wish}. Приоритет: ${c.profile.priorityLabel}; причина срочности: ${c.profile.urgency}.`, t: '12:56' }); });
  let filter = 'all';
  let queue = 'all';
  // Always start in the All statuses view, regardless of the last saved filter.
  let activeStatus = 'all';
  let selId = null;
  let sortMode = 'recent';
  const save = () => { Store.set('convs', convs); Store.set('sel', selId); };
  const nowT = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const cur = () => convs.find((c) => c.id === selId) || convs[0];
  const grp = (c, g) => GROUP[g].includes(c.status);

  /* счётчики: базовые значения макета + изменения, внесённые оператором */
  function counts() {
    const d = (g) => convs.filter((c) => grp(c, g)).length - DEMO_CONVS.filter((c) => GROUP[g].includes(c.status)).length;
    const added = convs.length - DEMO_CONVS.length;
    return { all: BASE.total + added, new: BASE.new + d('new'), work: BASE.work + d('work') };
  }

  function renderChips() { const totalEl = $('#total'); if (totalEl) totalEl.textContent = counts().all; }
  function visible() {
    const q = $('#q').value.trim().toLowerCase();
    let result = convs.filter((c) => (filter === 'all' || grp(c, filter)) && (queue === 'all' || queueAssign(c) === queue) && (activeStatus === 'all' || c.status === activeStatus) &&
      (!q || (c.name + ' ' + c.preview + ' ' + c.msgs.map((m) => m.text).join(' ')).toLowerCase().includes(q)));
    if (sortMode === 'name') result.sort((a,b) => a.name.localeCompare(b.name, 'ru'));
    else result.sort((a,b) => (b.time || '').localeCompare(a.time || ''));
    return result;
  }
  const expandedGroups = new Set();
  // Deterministic first view on every page load: All statuses + the original Elena dialog.
  filter = 'all';
  queue = 'all';
  activeStatus = 'all';
  sortMode = 'recent';
  selId = elenaSeed ? elenaSeed.id : (convs[0]?.id ?? null);
  Store.set('activeStatus', 'all');
  Store.set('sel', selId);
  // Keep the initial view on 'all' so every status is visible, with one chat selected by default.
  function renderList() {
    const v = visible();
    const statusRows = [`<button class="operator-group-row status-queue-row ${activeStatus === 'all' ? 'active' : ''}" data-status-queue="all" aria-current="${activeStatus === 'all'}"><span class="group-name">Все</span><span class="group-count">${convs.length}</span></button>`, ...Object.keys(STATUS).map((status) => {
      const count = convs.filter(c => c.status === status).length;
      return `<button class="operator-group-row status-queue-row ${activeStatus === status ? 'active' : ''}" data-status-queue="${status}" aria-current="${activeStatus === status}"><span class="group-name">${esc(STATUS[status])}</span><span class="group-count">${count}</span></button>`;
    })].join('');
    $('#list').innerHTML = `<div class="operator-dept-rows">${statusRows}</div>`;
    const items = v;
    $('#chatList').innerHTML = items.map(c => `<button class="operator-chat-row ${c.id === selId ? 'selected' : ''}" data-id="${c.id}"><img class="operator-chat-avatar" src="${avatarSrc(c)}" alt="" loading="lazy"><span class="operator-chat-name">${esc(c.name)}</span><span class="operator-chat-preview">${esc(c.preview)}</span><span class="operator-chat-bottom"><span class="operator-chat-status status-tag st-${esc(c.status)}">${esc(LIST_BADGE[c.status] || STATUS[c.status])}</span><span>${esc(c.time)}</span>${c.unread ? `<b class="operator-unread">${c.unread}</b>` : ''}</span></button>`).join('') || '<div class="group-empty">Нет обращений в этой группе</div>';
    $('#chatPane').classList.toggle('chat-hidden', !selId);
    const workspace = $('.workspace'); if (workspace) workspace.classList.toggle('chat-selected', !!selId);
  }

  function msgHTML(m, fresh) {
    if (m.sys) return `<div class="dchip" style="margin:4px auto 18px;height:auto;padding:8px 14px;text-align:center;line-height:18px;max-width:560px">${esc(m.text)}</div>`;
    const w = m.w ? `style="width:${m.w}px"` : '';
    return `<div class="msg ${m.from} ${fresh ? 'fresh' : ''}"><div class="role-label">${m.from === 'in' ? 'Клиент' : m.from === 'ai' ? 'AI-ассистент' : 'Сотрудник'}</div><div class="bubble" ${w}>${esc(m.text)}</div><div class="t">${m.t}${m.from === 'out' ? `<span class="tick">${m.read ? CHECK : ''}</span>` : ''}</div></div>`;
  }
  function openChatDrawer() { $('#chatPane').classList.remove('chat-hidden'); $('.workspace').classList.add('chat-selected'); renderChat(true); }
  function closeChatDrawer() { $('#chatPane').classList.add('chat-hidden'); $('.workspace').classList.remove('chat-selected'); }
  function renderChat(scroll = true, fresh = false) {
    const c = cur();
    let last = null, body = '';
    c.msgs.forEach((m, i) => {
      if (m.date && m.date !== last) { body += `<div class="dchip ${i === 0 ? 'first' : ''}">${m.date}</div>`; last = m.date; }
      body += msgHTML(m, fresh && i === c.msgs.length - 1);
    });
    $('#chat').innerHTML = `
      <div class="chat-head"><button class="chat-close" id="chatClose" aria-label="Закрыть диалог">×</button><img class="ava chat-person-photo" src="${avatarSrc(c)}" alt=""><span class="nm">${esc(c.name)}</span><span class="sp"></span>
        <button class="status-btn s-${c.status}" id="statusBtn" aria-haspopup="menu">${STATUS[c.status]}</button>
        <a class="link" href="#" id="openProfile">Открыть профиль</a></div>
      <div class="ai-collapsible" id="aiAccordion"><button class="ai-toggle" id="aiToggle" aria-expanded="false"><span class="ai-label"><span class="ai-badge">AI</span><span>ИИ сводка</span></span><span class="ai-chevron-wrap"><span class="ai-chevron"></span></span></button><div class="ai-expanded hidden" id="aiExpanded"><div class="summary"><h4>Краткое резюме AI</h4><p>${esc(c.summary)}</p></div><div class="ai-insights"><h4>Структурированная информация AI</h4><div class="ins-row"><b>Основная потребность</b><span>${esc(c.profile.wish || c.preview)}</span></div><div class="ins-row"><b>Второстепенная потребность</b><span>${esc(c.profile.secondaryNeed || 'Уточнить дополнительные пожелания')}</span></div><div class="ins-row"><b>Приоритет</b><span class="priority ${c.profile.priority || 'medium'}">${esc(c.profile.priorityLabel || 'Средний')}</span></div><div class="ins-row"><b>Срочность и причина</b><span>${esc(c.profile.urgency || 'Стандартная · причина уточняется')}</span></div></div><div class="employee-advice"><h4>Рекомендации сотруднику</h4><p>${esc(c.profile.advice || 'Подтвердить проблему, сверить сведения договора и предложить следующий шаг.')}</p><div class="kb-links"><a href="#" data-kb="knowledge">База знаний: порядок обработки</a><a href="#" data-kb="docs">Документация: сценарий решения</a></div></div></div></div><div class="msgs" id="msgs">${body}</div>
      <div class="composer-wrap"><div class="composer">
        <button class="sq" id="attach" aria-label="Прикрепить файл">${icon('plus')}</button>
        <input id="msgIn" placeholder="Введите сообщение…" autocomplete="off">
        <button class="emoji-btn" id="emoBtn" aria-label="Эмодзи">${icon('smile')}</button>
        <button class="send" id="sendBtn">Отправить ${icon('send')}</button></div></div>
      <input type="file" id="file" class="hidden">`;
    const aiToggle = $('#aiToggle'), aiExpanded = $('#aiExpanded'), msgsEl = $('#msgs');
    aiToggle.onclick = () => { const open = aiExpanded.classList.toggle('hidden') === false; aiToggle.setAttribute('aria-expanded', String(open)); aiToggle.classList.toggle('expanded', open); msgsEl.classList.toggle('hidden', open); };
    const ms = $('#msgs'); if (scroll) ms.scrollTop = ms.scrollHeight;
    const inp = $('#msgIn'), btn = $('#sendBtn');
    const sync = () => { btn.disabled = !inp.value.trim(); }; sync();
    inp.addEventListener('input', sync);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    btn.onclick = () => { if (!inp.value.trim()) { inp.focus(); return; } send(); };
  }

  function touch(c, preview) { if (preview) { c.preview = preview; } c.time = nowT(); save(); renderChips(); renderList(); }

  function setStatus(c, st, note) {
    c.status = st; c.badge = true; c.unread = 0;
    if (note) c.msgs.push({ sys: true, text: note });
    save(); renderChips(); renderList(); renderChat(); toast('Статус: ' + STATUS[st]);
  }

  function send() {
    const c = cur(), inp = $('#msgIn'), text = inp.value.trim(); if (!text) return;
    c.msgs.push({ from: 'out', text, t: nowT(), read: false });
    c.unread = 0;
    const took = c.status === 'new' || c.status === 'waiting';
    if (took) { c.status = 'work'; c.badge = true; }
    c.preview = text; c.time = nowT(); save();
    renderChips(); renderList(); renderChat(true, true);
    if (took) toast('Обращение взято в работу');
    setTimeout(() => { c.msgs.forEach((m) => { if (m.from === 'out') m.read = true; }); save(); if (cur() === c) renderChat(false); }, 1200);
    $('#msgIn').focus();
  }

  /* ---------- события ---------- */
  $('#q').addEventListener('input', renderList);
  $('#sortChats').addEventListener('change', (e) => { sortMode = e.target.value; renderList(); });
  $('#list').addEventListener('click', (e) => {
    const statusRow = e.target.closest('[data-status-queue]'); if (!statusRow) return;
    activeStatus = statusRow.dataset.statusQueue; Store.set('activeStatus', activeStatus);
    selId = visible()[0]?.id || null;
    if (selId) { const c = cur(); c.unread = 0; save(); openChatDrawer(); renderList(); } else closeChatDrawer();
    renderList();
  });
  $('#chatList').addEventListener('click', (e) => { const row = e.target.closest('[data-id]'); if (!row) return; selId = +row.dataset.id; cur().unread = 0; save(); renderList(); openChatDrawer(); });
  $('#chat').addEventListener('click', (e) => {
    const c = cur();
    if (e.target.closest('#chatClose')) { closeChatDrawer(); }
    else if (e.target === $('#chatOverlay')) { closeChatDrawer(); }
    else if (e.target.closest('[data-kb]')) { e.preventDefault(); const kind = e.target.closest('[data-kb]').dataset.kb; openModal(`<div class="mh"><h3>${kind === 'knowledge' ? 'База знаний · демо' : 'Документация · демо'}</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div><div class="frow tall"><span class="k">Рекомендуемый шаг</span><span class="v">${kind === 'knowledge' ? 'Сверить лицевой счёт, проверить начисления и статус платежа; зафиксировать результат в карточке обращения.' : 'Перед передачей в профильное подразделение собрать адрес/лицевой счёт, симптомы, время возникновения и выполненные проверки.'}</span></div><div class="note">Содержимое демонстрационное. Backend-ссылки на корпоративные документы подключаются отдельно.</div>`, 'prof'); } else if (e.target.closest('#openProfile')) { e.preventDefault(); profile(c); }
    else if (e.target.closest('#statusBtn')) statusMenu(e.target.closest('#statusBtn'), c);
    else if (e.target.closest('#attach')) $('#file').click();
    else if (e.target.closest('#emoBtn')) {
      const p = openPop($('#emoBtn'), EMOJI.map((x) => `<button type="button">${x}</button>`).join(''), { cls: 'emoji' });
      p.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; const i = $('#msgIn'); i.value += b.textContent; i.dispatchEvent(new Event('input')); i.focus(); closePop(); };
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeChatDrawer(); });
  $('#chat').addEventListener('change', (e) => {
    if (e.target.id !== 'file' || !e.target.files[0]) return;
    const c = cur(); c.msgs.push({ from: 'out', text: '📎 ' + e.target.files[0].name, t: nowT(), read: false }); c.preview = '📎 Вложение'; c.time = nowT(); save(); renderList(); renderChat(); toast('Файл добавлен в диалог (демо: не загружается на сервер)');
  });

  function statusMenu(anchor, c) {
    const items = [['work', 'Взять в работу'], ['callback', 'Назначить обратный звонок'], ['pending', 'Ожидает решения'], null, ['done', 'Завершить успешно'], ['fail', 'Завершить неуспешно'], ['canceled', 'Отменено клиентом']];
    const p = openPop(anchor, '<h5>Статус обращения</h5>' + items.map((i) => i ? `<button data-s="${i[0]}" class="${c.status === i[0] ? 'cur' : ''}">${i[1]}${c.status === i[0] ? '<span class="ok">✓</span>' : ''}</button>` : '<div class="sep"></div>').join(''));
    p.onclick = (e) => {
      const b = e.target.closest('[data-s]'); if (!b) return; closePop();
      const s = b.dataset.s;
      if (s === 'callback') callbackModal(c);
      else if (s === 'done' || s === 'fail') resultModal(c, s);
      else setStatus(c, s);
    };
  }

  function callbackModal(c) {
    const d = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    const m = openModal(`<div class="mh"><h3>Обратный звонок</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div>
      <label class="field"><span>Телефон клиента</span><input value="${esc(c.profile.phone)}" id="cbPh"></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><label class="field"><span>Дата</span><input type="date" id="cbD" value="${d}"></label><label class="field"><span>Время</span><input type="time" id="cbT" value="12:00"></label></div>
      <label class="field"><span>Комментарий</span><textarea rows="2" id="cbC" placeholder="О чём напомнить при звонке"></textarea></label>
      <div class="actions"><button class="btn sec" data-close>Отмена</button><button class="btn pri" id="cbOk">Назначить</button></div>`);
    $('#cbOk', m).onclick = () => {
      const dd = $('#cbD', m).value, tt = $('#cbT', m).value; if (!dd || !tt) { toast('Укажите дату и время'); return; }
      const [y, mo, da] = dd.split('-'); const com = $('#cbC', m).value.trim();
      closeModal(); setStatus(c, 'callback', `Обратный звонок назначен на ${da}.${mo}.${y} в ${tt}` + (com ? ` · ${com}` : ''));
    };
  }
  function resultModal(c, s) {
    const ok = s === 'done';
    const opts = ok ? ['Проблема клиента решена', 'Клиент получил необходимую информацию', 'Заявка на подключение оформлена', 'Потребность клиента удовлетворена']
      : ['Проблема осталась нерешённой', 'Критическая ошибка при обслуживании', 'Клиент отказался от услуги', 'Не удалось достичь результата'];
    const m = openModal(`<div class="mh"><h3>${ok ? 'Результат обслуживания' : 'Обращение не решено'}</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div>
      <label class="field"><span>Итог</span><select id="rs">${opts.map((o) => `<option>${o}</option>`).join('')}</select></label>
      <label class="field"><span>Комментарий</span><textarea rows="3" id="rc" placeholder="Что было сделано"></textarea></label>
      <div class="actions"><button class="btn sec" data-close>Отмена</button><button class="btn ${ok ? 'grn' : 'red'}" id="rOk">${ok ? 'Завершить' : 'Зафиксировать'}</button></div>`);
    $('#rOk', m).onclick = () => { const r = $('#rs', m).value, cm = $('#rc', m).value.trim(); closeModal(); setStatus(c, s, 'Результат: ' + r + (cm ? ' · ' + cm : '')); };
  }

  function profile(c) {
    const p = c.profile;
    const rows = [['ФИО', p.fio], ['Телефон', p.phone], ['Лицевой счёт', p.account], ['Адрес подключения', p.address], ['Услуга', p.service], ['Тема обращения', p.topic]];
    const tall = [['Суть проблемы', p.problem], ['Уточнения', p.clarify], ['Желаемый результат', p.wish]];
    openModal(`<div class="mh"><h3>Профиль абонента</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div>` +
      rows.map(([k, v]) => `<div class="frow"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`).join('') +
      `<div class="frow tall"><span class="k">Договор</span><span class="v">${esc(p.contract || 'Данные договора не указаны')}</span></div><div class="frow tall"><span class="k">Состояние подключения</span><span class="v">${esc(p.connection || 'Требуется уточнение')}</span></div>` +
      tall.map(([k, v]) => `<div class="frow tall"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`).join(''), 'prof');
  }

  // The old page header (which contained #newCase) was intentionally removed.
  // Keep the creation flow wired when that control exists, without aborting page startup when it does not.
  const newCaseButton = $('#newCase');
  if (newCaseButton) newCaseButton.onclick = () => {
    const m = openModal(`<div class="mh"><h3>Новое обращение</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div>
      <label class="field" id="f1"><span>ФИО клиента</span><input id="nn" placeholder="Иванов Иван Иванович"></label>
      <label class="field"><span>Телефон</span><input id="np" placeholder="+7 (900) 000-00-00"></label>
      <label class="field"><span>Тема</span><select id="nt"><option>Нет подключения</option><option>Оплата</option><option>Подключение интернета</option><option>Оборудование</option><option>Смена тарифа</option><option>Другое</option></select></label>
      <label class="field" id="f2"><span>Суть обращения</span><textarea rows="3" id="nd" placeholder="Что рассказал клиент"></textarea></label>
      <div class="actions"><button class="btn sec" data-close>Отмена</button><button class="btn pri" id="nOk">Создать</button></div>`);
    $('#nOk', m).onclick = () => {
      const name = $('#nn', m).value.trim(), desc = $('#nd', m).value.trim();
      $('#f1', m).classList.toggle('err', !name); $('#f2', m).classList.toggle('err', !desc);
      if (!name || !desc) { toast('Заполните ФИО и суть обращения'); return; }
      const t = $('#nt', m).value, ph = $('#np', m).value.trim() || '—';
      const id = Math.max(...convs.map((c) => c.id)) + 1;
      convs.unshift({ id, name, preview: desc.slice(0, 40), time: nowT(), status: 'new', online: true, unread: 0, badge: true,
        summary: `Обращение создано оператором вручную. Тема: ${t}. ${desc}`,
        profile: { fio: name, phone: ph, account: '—', address: '—', service: '—', topic: t, problem: desc, clarify: '—', wish: '—', secondaryNeed: 'Уточнить дополнительные пожелания', priorityLabel: 'Средний', urgency: 'Стандартная · причина уточняется', advice: 'Уточнить цель клиента и подобрать дальнейший шаг.' }, department: t === 'Оплата' ? 'Оплата' : /подключ/i.test(t) ? 'Подключения' : 'Общая очередь',
        msgs: [{ from: 'in', date: 'Сегодня', text: desc, t: nowT() }] });
      selId = id; filter = 'all'; $('#q').value = ''; save(); closeModal(); renderChips(); renderList(); renderChat(); toast('Обращение создано');
    };
  };

  /* уведомления: замечания руководителя */
  const refreshBell = App.setBell(() => {
    const rem = Store.get('remarks', []);
    const unread = rem.filter((r) => !r.read).length;
    const html = '<h5>Уведомления</h5>' + (rem.length ? rem.slice().reverse().slice(0, 6).map((r) => `<div class="it ${r.read ? '' : 'new'}"><b>Замечание руководителя</b>${esc(r.kind)} — ${esc(r.comment)}<br><small>Обращение «${esc(r.issue)}», ${esc(r.client)} · ${esc(r.date)}</small></div>`).join('') : '<div class="it"><small>Новых уведомлений нет. Замечания руководителя появятся здесь.</small></div>');
    return { unread, html, onOpen: () => { const all = Store.get('remarks', []); all.forEach((r) => (r.read = true)); Store.set('remarks', all); refreshBell(); } };
  });

  renderChips(); renderList(); if (!selId && visible().length) selId = visible()[0].id; if (selId) { openChatDrawer(); renderChat(); } else closeChatDrawer();
})();
