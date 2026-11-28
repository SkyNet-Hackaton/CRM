# SkyNet CRM — прототип интерфейса

Рабочий кликабельный прототип двух рабочих пространств CRM (дизайн из макетов Figma сохранён 1:1, размеры 1440×1024):

- `index.html` — **оператор**: очереди обращений, карточка клиента, чат, профиль абонента.
- `manager.html` — **руководитель**: статистика, таблица «Обращения о контроле», разбор обращений.

Чистый HTML/CSS/JS, без сборки и зависимостей. Откройте `index.html` в браузере.
Переключение ролей — выпадающий список «Оператор / Руководитель» в шапке.

## Что работает

**Оператор**
- фильтры «Все / Новое / В работе» и поиск по контактам; счётчики пересчитываются
- выбор обращения, сводка агента, история диалога, отправка сообщений (Enter), эмодзи, вложение
- клик по статусу обращения → меню: взять в работу, назначить обратный звонок, ожидает решения, завершить успешно / неуспешно, отменено клиентом (с фиксацией результата)
- «Открыть профиль» — карточка абонента; «Новое обращение» — создание вручную
- колокольчик — замечания руководителя

**Руководитель**
- периоды в карточках статистики, поиск, фильтр, период, сортировка по столбцам, выбор строк, пагинация
- клик по строке — разбор обращения: диалог клиента, AI и сотрудника; «Отметить ошибку»
  - ошибка сотрудника → замечание (приходит оператору в уведомления)
  - ошибка AI → предложение правила → «Утвердить и применить» / «Отклонить»
- «Действия → История замечаний и правил AI», «Экспорт отчёта» (CSV)

Данные демонстрационные, персональные данные вымышлены. Состояние хранится в `localStorage`
(сброс: меню аватара → «Сбросить демо-данные»).

## Публикация
Репозиторий уже содержит workflow для GitHub Pages: Settings → Pages → Source: *GitHub Actions*.

## UI update — demo requirements pass

- Employee workspace now includes department queue filters (Technical support, Payments, Connections, Commercial, General queue).
- Contact profile shows demo contract and connection status.
- AI structured insights panel: primary/secondary needs, priority, urgency rationale.
- Employee next-step recommendations and demo knowledge/documentation panels.
- Client, AI assistant, and employee messages are visually labeled and differentiated.
- Manager table prioritizes problem/unsuccessful cases; statuses split into successful/unsuccessful completion.
- Department filters/stat cards include Commercial and General queue.
- Existing AI rules can be revised and sent for review; approval controls and change history are available.
- Demo data only; API/backend integration remains intentionally out of scope.
