/* Рабочее место оператора */
(async function () {
  const { $, esc, Store, toast, openPop, closePop, openModal, closeModal, X, CHECK, SEARCH, PHONE } = App;
  const BASE = { total: 71, new: 6, work: 15 };
  const GROUP = { new: ['new', 'waiting'], work: ['work', 'callback', 'pending'] };
  const EMOJI = ['🙂', '👍', '🙏', '😊', '✅', '📞', '⏳', '🔧', '📶', '💳', '📍', '👌'];
  const DEPARTMENTS = ['Техподдержка', 'Оплата', 'Подключения', 'Коммерческий отдел', 'Общая очередь'];
  const deptOf = (c) => c.department || (c.profile.topic === 'Оплата' ? 'Оплата' : /подключ|новое/i.test(c.profile.topic) ? 'Подключения' : /тариф/i.test(c.profile.topic) ? 'Коммерческий отдел' : /роутер|оборуд/i.test(c.profile.topic) ? 'Техподдержка' : 'Общая очередь');
  const queueAssign = (c) => { if (!c.department) c.department = deptOf(c); return c.department; };
  // Match demo avatar gender to the customer's first name (female: person1/3/5/7, male: person2/4/6/8).
  const FEMALE_NAMES = new Set(['Елена','Наталья','Ольга','Мария','Екатерина','Анна','Татьяна','Ирина','Юлия','Светлана','Дарья','Анастасия','Валерия','Людмила','Полина','Виктория','Ксения','Алиса','София','Надежда','Зоя','Мила','Арина']);
  function sourceLinks(sources) {
    return sources
      .filter(url => typeof url === 'string' && /^https?:\/\//i.test(url))
      .map((url, index) => `<a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${index ? 'Дополнительная инструкция' : 'Документация SkyNet'}</a>`)
      .join(' · ');
  }
  const avatarSrc = (c) => {
    const first = String(c?.name || c?.profile?.fio || '').trim().split(/\s+/)[0];
    const female = FEMALE_NAMES.has(first);
    const genderPool = female ? [1, 3, 5, 7] : [2, 4, 6, 8];
    const raw = String(c?.id || c?.name || '');
    let h = 0;
    for (let i = 0; i < raw.length; i += 1) h = (h * 31 + raw.charCodeAt(i)) >>> 0;
    return `assets/avatars/person${genderPool[h % genderPool.length]}.jpg`;
  };

  App.init({ title: 'Обращения', role: 'op', home: 'index.html', onHome: () => { filter = 'all'; activeStatus = 'all'; queue = 'all'; $('#q').value = ''; selId = visible()[0]?.id || convs[0]?.id || null; renderChips(); renderList(); if (selId) { openChatDrawer(); renderChat(); } else closeChatDrawer(); toast('Список обращений обновлён'); } });
  $('#sIc2').innerHTML = SEARCH('#9995A9');

  let convs = [];
  let lastSnapshot = '';
  let updating = false;
  let writing = false;
  const api = window.CoreAPI;
  try {
    const rows = await api.requests();
    lastSnapshot = JSON.stringify(rows);
    convs = rows.map(api.toConversation);
  } catch (e) {
    toast(e.message);
  }
  let filter = 'all';
  let queue = 'all';
  // Always start in the All statuses view, regardless of the last saved filter.
  let activeStatus = 'all';
  let selId = null;
  let sortMode = 'recent';
  const save = () => {}; // Core is authoritative; no localStorage request writes.
  const nowT = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const cur = () => convs.find((c) => c.id === selId) || convs[0];
  const grp = (c, g) => GROUP[g].includes(c.status);

  /* счётчики: только реальные данные Core, без демо-значений */
  function counts() {
    return { all: convs.length, new: convs.filter(c => grp(c, 'new')).length, work: convs.filter(c => grp(c, 'work')).length };
  }
  function deptCount(dept) { return dept === 'all' ? convs.length : convs.filter(c => queueAssign(c) === dept).length; }

  function renderChips() { const totalEl = $('#total'); if (totalEl) totalEl.textContent = counts().all; }
  function visible() {
    const q = $('#q').value.trim().toLowerCase();
    let result = convs.filter((c) => (filter === 'all' || grp(c, filter)) && (queue === 'all' || queueAssign(c) === queue) && (activeStatus === 'all' || c.status === activeStatus) &&
      (!q || (c.name + ' ' + c.preview + ' ' + c.msgs.map((m) => m.text).join(' ')).toLowerCase().includes(q)));
    if (sortMode === 'name') result.sort((a,b) => a.name.localeCompare(b.name, 'ru'));
    else result.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    return result;
  }
  const expandedGroups = new Set();
  // Initial load: select the first chat in the default (recently sorted) All list.
  selId = visible()[0]?.id || null;
  Store.set('activeStatus', 'all');
  Store.set('sel', selId);
  // Keep the initial view on 'all' so every status is visible, with one chat selected by default.
  function renderList() {
    const v = visible();
    const statusRows = [`<button class="operator-group-row status-queue-row ${activeStatus === 'all' ? 'active' : ''}" data-status-queue="all" aria-current="${activeStatus === 'all'}"><span class="group-name">Все</span><span class="group-count">${convs.length}</span></button>`, ...Object.keys(STATUS).map((status) => {
      const count = convs.filter(c => c.status === status).length;
      return `<button class="operator-group-row status-queue-row ${activeStatus === status ? 'active' : ''}" data-status-queue="${status}" aria-current="${activeStatus === status}"><span class="group-name">${esc(STATUS[status])}</span><span class="group-count">${count}</span></button>`;
    })].join('');
    const deptRows = [`<button class="operator-group-row dept-queue-row ${queue === 'all' ? 'active' : ''}" data-dept-queue="all" aria-current="${queue === 'all'}"><span class="group-name">Все подразделения</span><span class="group-count">${deptCount('all')}</span></button>`, ...DEPARTMENTS.map((dept) => `<button class="operator-group-row dept-queue-row ${queue === dept ? 'active' : ''}" data-dept-queue="${esc(dept)}" aria-current="${queue === dept}"><span class="group-name">${esc(dept)}</span><span class="group-count">${deptCount(dept)}</span></button>`)].join('');
    $('#list').innerHTML = `<div class="operator-dept-rows">${statusRows}<div class="operator-group-label">Подразделения</div>${deptRows}</div>`;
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
    if (!c) return;
    let last = null, body = '';
    c.msgs.forEach((m, i) => {
      if (m.date && m.date !== last) { body += `<div class="dchip ${i === 0 ? 'first' : ''}">${m.date}</div>`; last = m.date; }
      body += msgHTML(m, fresh && i === c.msgs.length - 1);
    });
    $('#chat').innerHTML = `
      <div class="chat-head"><button class="chat-close" id="chatClose" aria-label="Закрыть диалог">×</button><img class="ava chat-person-photo" src="${avatarSrc(c)}" alt=""><span class="nm">${esc(c.name)}</span><span class="sp"></span>
        <button class="status-btn s-${c.status}" id="statusBtn" aria-haspopup="menu">${STATUS[c.status]}</button>
        <button class="chat-call" id="callClient" aria-label="Связаться с клиентом" title="Связаться с клиентом" aria-haspopup="dialog">${PHONE}</button>
        ${sourceLinks(c.sources || [])}
        <a class="link" href="#" id="openProfile">Открыть профиль</a></div>
      <div class="ai-collapsible" id="aiAccordion"><button class="ai-toggle" id="aiToggle" aria-expanded="false"><span class="ai-label"><span class="ai-badge">AI</span><span>ИИ сводка</span></span><span class="ai-chevron-wrap"><span class="ai-chevron"></span></span></button><div class="ai-expanded hidden" id="aiExpanded"><div class="summary"><h4>Краткое резюме AI</h4><p>${esc(c.summary)}</p></div><div class="ai-insights"><h4>Структурированная информация AI</h4><div class="ins-row"><b>Основная потребность</b><span>${esc(c.profile.wish || c.preview)}</span></div><div class="ins-row"><b>Второстепенная потребность</b><span>${esc(c.profile.secondaryNeed || 'Уточнить дополнительные пожелания')}</span></div><div class="ins-row"><b>Приоритет</b><span class="priority ${c.profile.priority || 'medium'}">${esc(c.profile.priorityLabel || 'Средний')}</span></div><div class="ins-row"><b>Срочность и причина</b><span>${esc(c.profile.urgency || 'Стандартная · причина уточняется')}</span></div></div><div class="employee-advice"><h4>Рекомендации сотруднику</h4><p>${esc(c.profile.advice || 'Подтвердить проблему, сверить сведения договора и предложить следующий шаг.')}</p><div class="kb-links"><a href="#" data-kb="knowledge">Источники и уточнения</a></div></div></div></div><div class="msgs" id="msgs">${body}</div>
      <div class="composer-wrap"><div class="composer">
        <button class="sq" id="attach" aria-label="Прикрепить файл">${icon('plus')}</button>
        <input id="msgIn" placeholder="Записать реплику сотрудника…" autocomplete="off">
        <button class="emoji-btn" id="emoBtn" aria-label="Эмодзи">${icon('smile')}</button>
        <button class="send" id="sendBtn">Записать ${icon('send')}</button></div></div>
      <input type="file" id="file" class="hidden">`;
    const aiToggle = $('#aiToggle'), aiExpanded = $('#aiExpanded'), msgsEl = $('#msgs');
    if (aiToggle && aiExpanded && msgsEl) {
      aiToggle.onclick = () => {
        const open = aiExpanded.classList.toggle('hidden') === false;
        aiToggle.setAttribute('aria-expanded', String(open));
        aiToggle.classList.toggle('expanded', open);
        msgsEl.classList.toggle('hidden', open);
      };
    }
    const ms = $('#msgs'); if (ms && scroll) ms.scrollTop = ms.scrollHeight;
    const inp = $('#msgIn'), btn = $('#sendBtn');
    const sync = () => { btn.disabled = writing || !inp.value.trim() || !['waiting','work'].includes(c.status); }; sync();
    $('#attach').disabled = true;
    inp.addEventListener('input', sync);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    btn.onclick = () => { if (!inp.value.trim()) { inp.focus(); return; } send(); };
  }

  function touch(c, preview) { if (preview) { c.preview = preview; } c.time = nowT(); save(); renderChips(); renderList(); }

  async function refresh(force = false) {
    if (updating || (writing && !force)) return;
    updating = true;
    try {
      const rows = await api.requests();
      const snapshot = JSON.stringify(rows);
      if (snapshot === lastSnapshot && !force) return;
      if (!force && $('#msgIn')?.value.trim()) return;
      const previous = cur();
      const wasOpen = !$('#chatPane').classList.contains('chat-hidden');
      lastSnapshot = snapshot;
      convs = rows.map(api.toConversation);
      if (!convs.some(c => c.id === selId)) selId = visible()[0]?.id || null;
      renderChips(); renderList(); refreshBell();
      if (!selId) closeChatDrawer();
      else if (wasOpen && JSON.stringify(previous) !== JSON.stringify(cur())) renderChat(false);
      else if (!previous && selId) openChatDrawer();
    } catch (e) {
      if (force) throw e;
    } finally { updating = false; }
  }
  async function mutate(action, message) {
    if (writing) return false;
    writing = true;
    try {
      await action();
      toast(message);
      return true;
    } catch (e) { toast(e.message); return false; }
    finally { writing = false; try { await refresh(true); } catch (e) { toast('Не удалось обновить данные: ' + e.message); } }
  }
  async function setStatus(c, st, note) {
    if (c.status === st) return;
    await mutate(() => api.status(c.id, st, note || STATUS[st]), 'Статус: ' + STATUS[st]);
  }
  async function send() {
    const c = cur(), inp = $('#msgIn'), text = inp.value.trim();
    if (!text || writing || !c) return;
    if (!['waiting','work'].includes(c.status)) { toast('Сначала возьмите обращение в работу'); return; }
    $('#sendBtn').disabled = true;
    const event = crypto.randomUUID();
    const ok = await mutate(async () => {
      if (c.status === 'waiting') await api.status(c.id, 'work', 'Обращение принято оператором');
      await api.employeeTurn(c.id, text, event);
    }, 'Реплика сохранена в Core (не отправлена клиенту)');
    const input = $('#msgIn');
    if (input && cur()?.id === c.id) { input.value = ok ? '' : text; input.dispatchEvent(new Event('input')); input.focus(); }
  }

  /* ---------- события ---------- */
  $('#q').addEventListener('input', renderList);
  $('#sortChats').addEventListener('change', (e) => { sortMode = e.target.value; renderList(); });
  $('#list').addEventListener('click', (e) => {
    const deptRow = e.target.closest('[data-dept-queue]');
    if (deptRow) {
      queue = deptRow.dataset.deptQueue;
      selId = visible()[0]?.id || null;
      renderList();
      if (selId) { openChatDrawer(); renderChat(); } else closeChatDrawer();
      return;
    }
    const statusRow = e.target.closest('[data-status-queue]'); if (!statusRow) return;
    activeStatus = statusRow.dataset.statusQueue; Store.set('activeStatus', activeStatus);
    selId = visible()[0]?.id || null;
    if (selId) { const c = cur(); c.unread = 0; save(); openChatDrawer(); renderList(); } else closeChatDrawer();
    renderList();
  });
  $('#chatList').addEventListener('click', (e) => { const row = e.target.closest('[data-id]'); if (!row) return; selId = row.dataset.id; cur().unread = 0; save(); renderList(); openChatDrawer(); });
  $('#chat').addEventListener('click', (e) => {
    const c = cur();
    if (e.target.closest('#chatClose')) { closeChatDrawer(); }
    else if (e.target === $('#chatOverlay')) { closeChatDrawer(); }
    else if (e.target.closest('[data-kb]')) { e.preventDefault(); openModal(`<div class="mh"><h3>Источники и уточнения</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div><div class="frow tall"><span class="k">Открытые вопросы</span><span class="v">${esc(c.profile.clarify)}</span></div><div class="frow tall"><span class="k">Источники Core</span><span class="v">${sourceLinks(c.sources || []) || 'Источники не указаны'}</span></div>`, 'prof'); } else if (e.target.closest('#openProfile')) { e.preventDefault(); profile(c); }
    else if (e.target.closest('#statusBtn')) statusMenu(e.target.closest('#statusBtn'), c);
    else if (e.target.closest('#callClient')) contactPop(c);
    else if (e.target.closest('#attach')) toast('Загрузка файлов не поддерживается Core');
    else if (e.target.closest('#emoBtn')) {
      const p = openPop($('#emoBtn'), EMOJI.map((x) => `<button type="button">${x}</button>`).join(''), { cls: 'emoji' });
      p.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; const i = $('#msgIn'); i.value += b.textContent; i.dispatchEvent(new Event('input')); i.focus(); closePop(); };
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeChatDrawer(); });
  function statusMenu(anchor, c) {
    const allowed = { waiting:['work','callback','canceled'], work:['callback','pending','done','fail','canceled'], callback:['work','callback','pending','canceled'], pending:['work','callback','done','fail','canceled'] }[c.status] || [];
    const items = [['work', 'Взять в работу'], ['callback', 'Назначить обратный звонок'], ['pending', 'Ожидает решения'], ['done', 'Завершить успешно'], ['fail', 'Завершить неуспешно'], ['canceled', 'Отменено клиентом']].filter(i => allowed.includes(i[0]));
    if (!items.length) { toast('Обращение закрыто'); return; }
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
      <label class="field"><span>Телефон клиента</span><input value="${esc(c.profile.phone)}" id="cbPh" readonly></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><label class="field"><span>Дата</span><input type="date" id="cbD" value="${d}"></label><label class="field"><span>Время</span><input type="time" id="cbT" value="12:00"></label></div>
      <label class="field"><span>Комментарий</span><textarea rows="2" id="cbC" placeholder="О чём напомнить при звонке"></textarea></label>
      <div class="actions"><button class="btn sec" data-close>Отмена</button><button class="btn pri" id="cbOk">Назначить</button></div>`);
    $('#cbOk', m).onclick = async () => {
      const dd = $('#cbD', m).value, tt = $('#cbT', m).value; if (!dd || !tt) { toast('Укажите дату и время'); return; }
      const dt = new Date(dd + 'T' + tt);
      if (!Number.isFinite(+dt) || dt <= new Date()) { toast('Укажите дату и время в будущем'); return; }
      const com = $('#cbC', m).value.trim() || 'Назначен обратный звонок';
      if (await mutate(() => api.callback(c.id, dt.toISOString(), com), 'Обратный звонок сохранён')) closeModal();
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
    $('#rOk', m).onclick = async () => { const r = $('#rs', m).value, cm = $('#rc', m).value.trim(); if (await mutate(() => api.status(c.id, s, 'Результат: ' + r + (cm ? ' · ' + cm : '')), 'Результат сохранён')) closeModal(); };
  }

  function contactPop(c) {
    const raw = c.profile.phone;
    const phone = raw && raw !== '—' ? String(raw) : '';
    const anchor = $('#callClient');
    if (!anchor) return;
    if (!phone) {
      const p = openPop(anchor, `<h5>Связаться с клиентом</h5><div class="pc-name">${esc(c.name)}</div><div class="pc-note">Телефон не указан: клиент не идентифицирован, номер не передан из телефонии.</div><button data-prof>Открыть профиль</button>`, { cls: 'contact' });
      p.onclick = (ev) => { if (ev.target.closest('[data-prof]')) { closePop(); profile(c); } };
      return;
    }
    const digits = phone.replace(/[^\d+]/g, '');
    const p = openPop(anchor, `<h5>Связаться с клиентом</h5><div class="pc-name">${esc(c.name)}</div><div class="pc-phone">${esc(phone)}</div><div class="pc-actions"><a class="pc-call" href="tel:${esc(digits)}">Позвонить</a><button data-copy>Скопировать</button></div>`, { cls: 'contact' });
    p.onclick = async (ev) => {
      if (!ev.target.closest('[data-copy]')) return;
      try { await navigator.clipboard.writeText(phone); toast('Номер скопирован'); } catch (e) { toast('Не удалось скопировать номер'); }
      closePop();
    };
  }

  function profile(c) {
    const p = c.profile;
    const contractText = p.contract && p.contract !== '—' ? p.contract : 'Данные договора не указаны';
    const connectionText = p.connection && p.connection !== '—' ? p.connection : 'Не проверено · требуется уточнение';
    const rows = [['ФИО', p.fio], ['Телефон', p.phone], ['Лицевой счёт', p.account], ['Адрес подключения', p.address], ['Услуга', p.service], ['Тема обращения', p.topic]];
    const tall = [['Суть проблемы', p.problem], ['Уточнения', p.clarify], ['Желаемый результат', p.wish]];
    openModal(`<div class="mh"><h3>Профиль абонента</h3><button class="xbtn" data-close aria-label="Закрыть">${X}</button></div>` +
      rows.map(([k, v]) => `<div class="frow"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`).join('') +
      `<div class="frow tall"><span class="k">Договор</span><span class="v">${esc(contractText)}</span></div><div class="frow tall"><span class="k">Состояние подключения</span><span class="v">${esc(connectionText)}</span></div>` +
      tall.map(([k, v]) => `<div class="frow tall"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>`).join(''), 'prof');
  }

  const newCaseBtn = $('#newCase');
  if (newCaseBtn) {
    newCaseBtn.disabled = true;
    newCaseBtn.title = 'В Core нет endpoint ручного создания обращений';
  }

  /* уведомления: замечания руководителя */
  const refreshBell = App.setBell(() => {
    const reviews = convs.flatMap(c => c.reviews.map(r => ({...r, name:c.name})));
    const html = '<h5>Замечания руководителя</h5>' + (reviews.length ? reviews.map(r => `<div class="it"><b>${esc(r.name)}</b><small>${r.target === 'ai' ? 'AI-ассистент' : 'сотрудник'}</small>${esc(r.comment)}</div>`).join('') : '<div class="it">Нет замечаний</div>');
    return { unread: reviews.length, html, onOpen: () => {} };
  });
  setInterval(() => refresh(), 3000);

  renderChips(); renderList(); if (!selId && visible().length) selId = visible()[0].id; if (selId) { openChatDrawer(); renderChat(); } else closeChatDrawer();
})().catch(e => { console.error(e); alert('CRM: ' + e.message); });
