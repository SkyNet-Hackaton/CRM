/* Рабочее место руководителя: контроль качества */
(async function () {
  const { $, esc, Store, toast, openPop, closePop, openModal, closeModal, X, CHECK, SEARCH } = App;
  App.init({ title: 'Контроль качества', role: 'mgr', home: 'manager.html', onHome: () => { reset(); toast('Фильтры сброшены'); } });
  $('#sIc').innerHTML = SEARCH('#130F26').replace('width="17" height="17"', 'width="15" height="15"');
  $('#icF').innerHTML = icon('funnel'); $('#icC').innerHTML = icon('cal');
  $('#icD').innerHTML = icon('chev').replace('class="ic', 'style="width:8px;height:4px" class="ic').replace(/width="\d+" height="\d+"/, 'width="9" height="5"');

  /* ---------- данные ---------- */
  const api = window.CoreAPI;
  let ROWS = [], rules = [], snapshot = '', busy = false, stats = null;
  const badge = document.createElement('span');
  badge.style.cssText = 'font-size:12px;margin-left:12px;color:#666';
  document.querySelector('#top h1').append(badge);
  const label = t => badge.textContent = ' · '+t;
  const rowOf = r => {
    const c=api.toConversation(r);
    return {id:r.id,name:c.name,issue:r.summary||c.preview,dept:c.department,date:new Date(r.created_at).toLocaleDateString('ru-RU'),created:r.created_at,owner:'Не назначен',status:STATUS[c.status],control:r.status==='failed'||(r.reviews||[]).length?'Проблема':'Не проверено',raw:r};
  };
  async function refresh(force=false) {
    if(busy){if(!force)return;while(busy)await new Promise(resolve=>setTimeout(resolve,50));}
    busy=true;
    try {
      const [rows, rr, ss] = await Promise.all([api.requests(),api.rules(),api.stats()]);
      const next=JSON.stringify([rows,rr,ss]);
      label('Core API подключён');
      if(next===snapshot&&!force)return;
      snapshot=next;ROWS=rows.map(rowOf);rules=rr;stats=ss;
      st.sel=new Set([...st.sel].filter(id=>ROWS.some(r=>r.id===id)));
      const pos=$('.kanban-board')?.scrollLeft||0;
      renderStats();render();if($('.kanban-board'))$('.kanban-board').scrollLeft=pos;refreshBell();
    } catch(e){label('Core API недоступен');if(force)toast(e.message);}
    finally{busy=false;}
  }
  const PCLS = { 'Ожидает решения': 'y', 'В работе': 'b', 'Ожидает звонка': 'r', 'Успешно завершено': 'g', 'Неуспешно завершено': 'r', 'Завершено': 'g', 'Проблема': 'r', 'Норма': 'g' };

  /* ---------- статистика ---------- */
  const PERIODS = {'Весь период':0,'Месяц':30,'Неделя':7,'Сегодня':1};
  const departments=['Техподдержка','Оплата','Подключения','Коммерческий отдел','Общая очередь'];
  function dateMatches(r,key){
    const d=new Date(r.created),start=new Date();start.setHours(0,0,0,0);
    const days=PERIODS[key];if(!days)return true;start.setDate(start.getDate()-days+1);return d>=start&&d<=new Date();
  }
  function periodStats(key){
    const rows=ROWS.filter(r=>dateMatches(r,key));
    if(key==='Весь период'&&stats)return {t:stats.total,ok:stats.successful,bad:stats.unsuccessful,d:['support','billing','sales','business','general'].map(k=>stats.by_department[k]||0),u:'',dn:''};
    return {t:rows.length,ok:rows.filter(r=>r.raw.status==='resolved').length,bad:rows.filter(r=>r.raw.status==='failed').length,d:departments.map(d=>rows.filter(r=>r.dept===d).length),u:'',dn:''};
  }
  const per = ['Весь период', 'Весь период'];
  const nf = (n) => n.toLocaleString('en-US');
  function renderStats() {
    const a = periodStats(per[0]), b = periodStats(per[1]);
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
  const st = { q: '', sort: null, dir: 1, page: 1, per: 10, sel: new Set(), f: { status: new Set(), dept: new Set(), control: new Set() }, period: 'all' };
  const PER_OPTS = {all:'Весь период',today:'Сегодня',week:'Неделя',month:'Месяц'};
  const dnum = s => {const [d,m,y]=s.split('.').map(Number);return Date.UTC(y,m-1,d);};
  const inPeriod = r => dateMatches(r,PER_OPTS[st.period]);
  const COLS = [['name', 'Абонент'], ['issue', 'Обращение'], ['dept', 'Подразделение'], ['date', 'Дата'], ['owner', 'Ответственный'], ['status', 'Статус'], ['control', 'Контроль']];
  function ctrl(r) { return r.control; }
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
    const isProblem = r => ctrl(r) === 'Проблема';
    const cardHTML = (r) => {
      const c = ctrl(r);
      return `<article class="kanban-card ${st.sel.has(r.id)?'selected':''}" data-id="${r.id}"><div class="kanban-top"><button class="cb ${st.sel.has(r.id)?'on':''}" data-cb="${r.id}" aria-label="Выбрать">${CHECK}</button><span class="p ${PCLS[c]||'o'}">${c}</span></div><strong>${esc(r.name)}</strong><div class="kanban-issue">${esc(r.issue)}</div><div class="kanban-meta"><span>${esc(r.dept)}</span><span>${r.date}</span></div><div class="kanban-owner">${esc(r.owner)}${isProblem(r)?' · '+esc(r.status):''}</div></article>`;
    };
    const groups = [];
    const problems = v.filter(isProblem);
    if (problems.length) groups.push(`<section class="stage stage-control"><header class="stage-head"><span>Требует контроля</span><b>${problems.length}</b></header><div class="stage-list">${problems.map(cardHTML).join('')}</div></section>`);
    STAGES.forEach((stage) => {
      const cards = v.filter(r => !isProblem(r) && (STATUS_MAP[r.status] || r.status) === stage);
      groups.push(`<section class="stage"><header class="stage-head"><span>${stage}</span><b>${cards.length}</b></header><div class="stage-list">${cards.map(cardHTML).join('') || '<div class="stage-empty">Нет обращений</div>'}</div></section>`);
    });
    $('#thead').innerHTML = '';
    $('#tbody').innerHTML = `<div class="board-wrap"><button class="board-arrow prev" aria-label="Прокрутить влево" data-board-scroll="-1">‹</button><div class="kanban-board">${groups.join('')}</div><button class="board-arrow next" aria-label="Прокрутить вправо" data-board-scroll="1">›</button></div>`;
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
    if (cb) { const id = cb.dataset.cb; st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); render(); return; }
    const r = e.target.closest('[data-id]'); if (r) openCase(r.dataset.id);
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
    const p = openPop(e.currentTarget, grp('status', 'Статус', STAGES) + grp('dept', 'Подразделение', ['Техподдержка', 'Оплата', 'Подключения', 'Коммерческий отдел', 'Общая очередь']) + grp('control', 'Контроль', ['Проблема', 'Не проверено']) + '<div class="sep"></div><button data-reset>Сбросить фильтры</button>', { align: 'left' });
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
    const t = [h].concat(rows.map((r) => [r.name, r.issue, r.dept, r.date, r.owner, r.status, ctrl(r)])).map((l) => l.map((c) => '"' + String(c).replace(/^[=+@\-\t\r]/, x=>"'"+x).replace(/"/g, '""') + '"').join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv;charset=utf-8' })); a.download = `skynet_${name}_${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
    toast(`Отчёт сохранён: ${rows.length} обращений`);
  }

  /* ---------- реальные диалоги и контроль качества ---------- */
  const fields={technical:['symptom','devices','address','since','goal','urgency'],billing:['payment_status','goal','contract'],connection:['address','goal'],equipment:['goal'],commercial:['goal'],operator:['goal'],other:['goal']};
  const labels={symptom:'Симптом',devices:'Устройства',address:'Адрес',since:'Когда началось',goal:'Цель',urgency:'Срочность',payment_status:'Статус платежа',contract:'Договор'};
  const format=v=>v?new Date(v).toLocaleString('ru-RU'):'—';
  const allReviews=()=>ROWS.flatMap(r=>(r.raw.reviews||[]).map(v=>({...v,caseName:r.name,issue:r.issue,category:r.raw.category})));
  const ruleStatus={draft:'Черновик',active:'Активно',retired:'Снято'};
  function reviewHTML(v){return `<div class="hi"><div class="top"><b>${v.target==='ai'?'Замечание AI':'Замечание сотруднику'}</b><small>${esc(format(v.at))}</small></div><p>${esc(v.comment)}</p><div class="meta">${esc(v.caseName||'')} · ${esc(v.issue||'')}</div></div>`;}
  function ruleHTML(v){return `<div class="hi" data-rule="${esc(v.id)}"><div class="top"><b>${esc(labels[v.required_fact]||v.required_fact)} · ${esc(v.category)}</b><span class="tag ${v.status==='active'?'g':v.status==='retired'?'r':'y'}">${esc(ruleStatus[v.status]||v.status)}</span></div><p>${esc(v.reason)}</p><div class="meta">Создано: ${esc(format(v.created_at))}${v.test_evidence?' · Проверка: '+esc(v.test_evidence):''}${v.retire_reason?' · Снятие: '+esc(v.retire_reason):''}</div>${v.status==='draft'?'<label class="field"><span>Результат проведённой проверки</span><textarea class="evidence" placeholder="Укажите фактический результат тестирования"></textarea></label><button class="btn grn" data-activate>Активировать</button>':v.status==='active'?'<label class="field"><span>Причина снятия</span><input class="reason"></label><button class="btn sec" data-retire>Снять правило</button>':''}</div>`;}
  const currentRow=id=>ROWS.find(r=>r.id===id);
  async function mutate(button,fn,after){
    if(button.disabled)return;button.disabled=true;
    try{await fn();toast('Сохранено в Core');await refresh(true);after();}catch(e){toast(e.message);}finally{button.disabled=false;}
  }
  function bindRuleActions(m,after){
    m.addEventListener('click',e=>{
      const b=e.target.closest('[data-activate],[data-retire]');if(!b)return;
      const el=b.closest('[data-rule]'),id=el.dataset.rule;
      const activate=b.hasAttribute('data-activate'),v=el.querySelector(activate?'.evidence':'.reason').value.trim();
      if(!v){toast('Заполните обязательное поле');return;}
      mutate(b,()=>activate?api.activate(id,v):api.retire(id,v),after);
    });
  }
  function openCase(id){
    if(!currentRow(id))return;
    const m=openModal('','wide');let tab='dlg',selected='',ruleReview='';
    function paint(){
      const r=currentRow(id);if(!r)return;const raw=r.raw;
      const turns=[...(raw.transcript||[]),...(raw.employee_transcript||[])].sort((a,b)=>(a.at||'').localeCompare(b.at||''));
      const reviews=(raw.reviews||[]), related=rules.filter(v=>reviews.some(x=>x.id===v.review_id));
      m.innerHTML=`<div class="mh"><h3>${esc(r.issue)} · ${esc(r.name)}</h3><button class="xbtn" data-close>${X}</button></div><div class="chips-row"><span class="p o">${esc(r.dept)}</span><span class="p o">${esc(r.status)}</span><span class="p o">${esc(r.control)}</span></div><div class="tabs"><button data-tab="dlg" class="${tab==='dlg'?'on':''}">Диалог</button><button data-tab="rec" class="${tab==='rec'?'on':''}">Замечания и правила (${reviews.length+related.length})</button></div>`+
      (tab==='dlg'?`<div class="dlg">${turns.map(t=>{const who=t.speaker==='assistant'?'ai':t.speaker==='employee'?'employee':'client';return `<div class="dm ${who} ${reviews.some(v=>v.turn_id===t.turn_id)?'bad':''}"><div class="who"><span>${{ai:'AI-ассистент',employee:'Сотрудник',client:'Клиент'}[who]} · ${esc(format(t.at))}</span>${who!=='client'?`<button class="flag" data-flag="${esc(t.turn_id)}">Отметить ошибку</button>`:''}</div>${esc(t.text)}${selected===t.turn_id?`<div class="errform"><label class="field"><span>Комментарий</span><textarea id="reviewComment" rows="3" maxlength="2000"></textarea></label><button class="btn pri" data-review="${esc(t.turn_id)}" data-target="${who}">Сохранить замечание</button> <button class="btn sec" data-cancel>Отмена</button></div>`:''}</div>`;}).join('')}</div>`:`<div class="hist">${reviews.map(v=>reviewHTML(v)+(v.target==='ai'?`<button class="btn sec" data-draft="${esc(v.id)}">Предложить правило</button>`:'')).join('')||'<div class="note">Замечаний пока нет</div>'}${ruleReview?`<div class="hi"><label class="field"><span>Обязательное уточнение для категории ${esc(raw.category)}</span><select id="requiredFact">${(fields[raw.category]||[]).map(f=>`<option value="${f}">${esc(labels[f])}</option>`).join('')}</select></label><label class="field"><span>Обоснование правила</span><textarea id="ruleReason" maxlength="1000"></textarea></label><button class="btn pri" data-propose>Создать черновик</button></div>`:''}<h4>Связанные правила</h4>${related.map(ruleHTML).join('')||'<div class="note">Правил пока нет</div>'}</div>`)+`<div class="actions"><button class="btn sec" data-close>Закрыть</button></div>`;
    }
    m.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.tab){tab=b.dataset.tab;paint();}
      else if(b.dataset.flag){selected=b.dataset.flag;paint();}
      else if(b.hasAttribute('data-cancel')){selected='';paint();}
      else if(b.dataset.review){const comment=$('#reviewComment',m).value.trim();if(!comment)return toast('Введите комментарий');mutate(b,()=>api.review(id,{target:b.dataset.target,turn_id:b.dataset.review,comment}),()=>{selected='';tab='rec';paint();});}
      else if(b.dataset.draft){ruleReview=b.dataset.draft;paint();}
      else if(b.hasAttribute('data-propose')){const required_fact=$('#requiredFact',m).value,reason=$('#ruleReason',m).value.trim();if(!reason||!required_fact)return toast('Заполните правило');mutate(b,()=>api.propose({category:currentRow(id).raw.category,required_fact,reason,review_id:ruleReview}),()=>{ruleReview='';paint();});}
    });
    bindRuleActions(m,paint);paint();
  }
  function history(tab='rem'){
    const m=openModal('','wide');
    function paint(){const reviews=allReviews();m.innerHTML=`<div class="mh"><h3>История замечаний и правил AI</h3><button class="xbtn" data-close>${X}</button></div><div class="tabs"><button data-tab="rem" class="${tab==='rem'?'on':''}">Замечания (${reviews.length})</button><button data-tab="rule" class="${tab==='rule'?'on':''}">Правила (${rules.length})</button></div><div class="hist">${(tab==='rem'?reviews.map(reviewHTML):rules.map(ruleHTML)).join('')||'<div class="note">Нет записей</div>'}</div>`;}
    m.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;paint();}});bindRuleActions(m,paint);paint();
  }
  const refreshBell=App.setBell(()=>({unread:rules.filter(v=>v.status==='draft').length,html:'<h5>Правила AI</h5><button class="it" data-open-hist>Открыть историю правил</button>',onOpen:pop=>pop.addEventListener('click',e=>{if(e.target.closest('[data-open-hist]')){closePop();history('rule');}})}));
  await refresh(true);setInterval(()=>refresh(),3000);
  renderStats(); render();
})().catch(e=>{console.error(e);alert("CRM: "+e.message);});
