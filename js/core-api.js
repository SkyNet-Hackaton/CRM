/* Core API adapter; same-origin local proxy, no simulated records. */
(() => {
  window.STATUS = {new:'Новое обращение',waiting:'Ожидает сотрудника',work:'В работе',callback:'Ожидает обратного звонка',pending:'Ожидает решения',done:'Успешно завершено',fail:'Неуспешно завершено',canceled:'Отменено клиентом'};
  window.LIST_BADGE = {new:'Новое',waiting:'Ожидает сотрудника',work:'В работе',callback:'Ожидает обратного звонка',pending:'Ожидает решения',done:'Успешно завершено',fail:'Неуспешно завершено',canceled:'Отменено клиентом'};
  const statusMap = {waiting_employee:'waiting',in_progress:'work',waiting_callback:'callback',waiting_resolution:'pending',resolved:'done',failed:'fail',cancelled:'canceled'};
  const departments = {support:'Техподдержка',billing:'Оплата',sales:'Подключения',business:'Коммерческий отдел',general:'Общая очередь'};
  const categories = {technical:'Техническая проблема',billing:'Оплата',connection:'Подключение интернета',equipment:'Оборудование',commercial:'Коммерческий вопрос',operator:'Связь с оператором',other:'Другой вопрос'};
  const factLabels = {symptom:'Проблема',devices:'Устройства',address:'Адрес',since:'Когда началось',goal:'Цель',payment_status:'Платёж',contract:'Договор'};
  const toText = (v) => v == null || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  const time = (v) => v ? new Date(v).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}) : '—';
  const date = (v) => v ? new Date(v).toLocaleDateString('ru-RU') : '—';
  async function request(path, method='GET', body) {
    const res = await fetch(path, {method,headers:body ? {'Content-Type':'application/json'}:{},body:body ? JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(8000)});
    const data = await res.json().catch(() => null);
    if (!res.ok) throw Error(`Core ${res.status}: ${typeof data?.detail === 'string' ? data.detail : JSON.stringify(data?.detail || data || 'Ошибка API')}`);
    return data;
  }
  const path = id => '/v1/crm/requests/' + encodeURIComponent(id);
  // Core repeats the category before the facts ("техническая проблема — проблема: ...").
  // Show the facts only: the category is already visible as the topic/status.
  function cleanSummary(raw, label) {
    let text = String(raw || '').trim();
    if (label && text.toLowerCase().startsWith(label.toLowerCase())) {
      text = text.slice(label.length).replace(/^\s*—\s*/, '').trim();
    }
    if (!text) return label || 'Обращение';
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  function toConversation(r) {
    const f = r.facts || {}, customer = r.customer || {}, contract = r.contract || {};
    const fact = key => f[key]?.value;
    const summary = cleanSummary(r.summary || categories[r.category], categories[r.category]);
    const knownName = customer.full_name || customer.name || customer.fio;
    const name = knownName || 'Неидентифицированный абонент · ' + r.id.slice(0,8);
    const msgs = [...(r.transcript||[]), ...(r.employee_transcript||[])].map(t=>({from:t.speaker==='assistant'?'ai':t.speaker==='client'?'in':'out',text:toText(t.text),t:time(t.at),date:date(t.at),read:false,at:t.at}));
    for (const t of r.status_history||[]) msgs.push({sys:true,text:(t.note||'Изменён статус')+' · '+(window.STATUS[statusMap[t.to]]||t.to),at:t.at,date:date(t.at)});
    msgs.sort((a,b)=>(a.at||'').localeCompare(b.at||''));
    const clarify = [...Object.entries(f).map(([k,v])=>`${factLabels[k]||k}: ${toText(v.value)}`), ...(r.open_questions||[])].join(' · ') || 'Не указаны';
    const handoffLabel = ({connected:'соединение подтверждено',ready:'готов к передаче',failed:'не удалось соединить'})[r.handoff?.status] || 'не зафиксирован';
    return {id:r.id,name,preview:summary,summary,time:time(r.created_at),createdAt:r.created_at||'',status:statusMap[r.status]||'waiting',department:departments[r.department]||'Общая очередь',online:false,unread:0,badge:true,msgs,sources:r.sources||[],reviews:r.reviews||[],handoffLabel,confirmation:r.confirmation_status==='confirmed'?'подтверждено':'не подтверждено',profile:{fio:knownName||'Не идентифицирован',phone:toText(customer.phone),account:toText(contract.id),address:toText(contract.address||fact('address')),service:toText(contract.service||contract.tariff),contract:toText(contract.id||fact('contract')),connection:toText(r.internal_facts?.connection_status?.value),topic:categories[r.category]||'Обращение',problem:summary,clarify,wish:fact('goal')||summary,secondaryNeed:(r.secondary_needs||[]).map(x=>x.summary||categories[x.category]||x.category).join(' · ')||'Не выявлена',priority:r.priority==='high'?'high':'medium',priorityLabel:r.priority==='high'?'Высокий':'Обычный',urgency:toText(r.priority_evidence?.text||'Причина не указана'),advice:r.recommendation||'Не указана'}};
  }
  window.CoreAPI = {stats:()=>request('/v1/crm/stats'),rules:()=>request('/v1/rules'),review:(id,body)=>request(path(id)+'/reviews','POST',body),propose:body=>request('/v1/rules','POST',body),activate:(id,evidence)=>request('/v1/rules/'+encodeURIComponent(id)+'/activate?'+new URLSearchParams({test_evidence:evidence}),'POST',{}),retire:(id,reason)=>request('/v1/rules/'+encodeURIComponent(id)+'/retire?'+new URLSearchParams({reason}),'POST',{}),requests:()=>request('/v1/crm/requests'),toConversation,status:(id,st,note)=>request(path(id)+'/status','PATCH',{status:Object.keys(statusMap).find(k=>statusMap[k]===st),note}),callback:(id,scheduled_at,note)=>request(path(id)+'/callback','POST',{scheduled_at,note}),employeeTurn:(id,text,event_id)=>request(path(id)+'/employee-turns','POST',{event_id,speaker:'employee',text})};
})();
