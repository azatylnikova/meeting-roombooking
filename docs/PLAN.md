# План реализации и TDD-промпты: бронирование переговорной

> Источник требований — [SPEC.md](SPEC.md). Этот документ разбивает реализацию на 24 небольших шага. Каждому шагу соответствует один промпт для LLM-генератора кода.

---

## Часть 1. Как получился план

### Раунд 1. Крупные этапы (из SPEC §14)

1. Каркас и деплой
2. Доменный слой
3. Mock API
4. Сетевой слой
5. UI просмотра
6. UI формы
7. Dev-панель
8. Интеграционные тесты и a11y
9. README

**Проблема:** этапы горизонтальные. Домен, моки и API пишутся «впрок», и до этапа 5 их никто не использует: несколько шагов подряд накапливается изолированный код, а тесты UI появляются только в конце.

### Раунд 2. Вертикальные срезы

Порядок перестроен так, чтобы каждый срез доходил до экрана:

| Срез | Что видит пользователь в конце |
|---|---|
| A. Каркас | Страница с шапкой, работает на Vercel |
| B. Дата | Можно листать дни, дата в URL |
| C. Чтение расписания | Сетка слотов с бронями из мока, загрузка, пусто, ошибка |
| D. Правила и создание | Можно создать бронь с полной валидацией |
| E. Конфликт | Dev-панель, корректная обработка 409 |
| F. Редактирование и удаление | Полный CRUD |
| G. Полировка и сдача | Адаптив, a11y, README |

### Раунд 3. Срезы → шаги

Каждый срез разбит на шаги по критериям:
- **размер:** примерно 15–40 минут работы LLM, 1–4 новых файла, тесты пишутся первыми;
- **интеграция:** в конце шага новый код вызывается из уже работающей системы (из UI, из мок-сервера или из следующего слоя, который тоже подключён);
- **риск:** рискованное (MSW в jsdom, относительные URL в Node, деплой MSW в прод) проверяется как можно раньше.

### Раунд 4. Проверка размера

- Слишком крупные шаги разделены: «UI формы» превратился в шаги 14→15→16, правила — в 11→12, редактирование — в 19→20.
- Слишком мелкие объединены: `useNow` и `useDateParam` — в один шаг, `ApiError` и `http` — в один шаг.
- Шагов, после которых код ни к чему не подключён, не осталось (см. колонку «Интеграция» ниже).

### Итоговая карта шагов

| # | Шаг | Интеграция в конце шага |
|---|---|---|
| **A** | | |
| 1 | Каркас, инструменты, layout-заглушка | `main.tsx` → `App`, smoke-тест |
| **B** | | |
| 2 | `domain/time.ts` + константы | Заголовок «Расписание на …» в `App` |
| 3 | `useNow` + `useDateParam` | `App` берёт дату из URL |
| 4 | `DateNavigator` | В шапке `App` |
| **C** | | |
| 5 | `buildDaySlots` + `DayGrid` (только слоты) | Сетка в `<main>` |
| 6 | Мок-хранилище + seed | Используется хендлером в шаге 7 (тот же PR-срез) и тестами |
| 7 | MSW: GET-хендлер, воркер, node-сервер | `main.tsx` запускает воркер; тест `fetch` → хендлер → store |
| 8 | `http.ts`, `ApiError`, `bookingsApi.list` | Тест через MSW node |
| 9 | TanStack Query, `useBookings`, блоки броней, `isBookingLocked` | `DayGrid` показывает брони из API |
| 10 | Состояния сетки: загрузка, пусто, ошибка, обновление | `DayGrid` |
| **D** | | |
| 11 | `validateBooking` ч.1 + POST-хендлер (400) | Мок-сервер валидирует доменом |
| 12 | Пересечения + 409 в POST | Мок-сервер |
| 13 | `bookingsApi.create`, разбор `ApiErrorBody`, `useCreateBooking` | Тест хука через MSW |
| 14 | `getStartOptions` / `getEndOptions`, `BookingPanel`, `BookingForm` (поля), клик по слоту | Панель в `<aside>` |
| 15 | react-hook-form + resolver, ошибки полей, блокировки | Форма |
| 16 | Отправка создания, статус успеха, подсветка, фокус | Полный сценарий создания |
| **E** | | |
| 17 | `dev-controls` + `DevPanel` | Хендлеры + `App` |
| 18 | UI-обработка 409 | Форма + сетка, интеграционный тест |
| **F** | | |
| 19 | PATCH-хендлер, `bookingsApi.update`, `useUpdateBooking` | Мок-сервер + хук |
| 20 | Режимы панели edit / view, 404, «бронь началась» | Панель |
| 21 | DELETE end-to-end + `DeleteConfirm` | Панель |
| 22 | Смена даты: перенос черновика, `UnsavedChangesBanner` | `App` + панель |
| **G** | | |
| 23 | Адаптив, a11y-проход, оставшиеся интеграционные тесты | Весь UI |
| 24 | README, `docs/ai-chat.md`, финальная проверка, деплой | Репозиторий |

---

## Часть 2. Как пользоваться промптами

1. Перед **каждым** промптом добавляй общий преамбульный блок ниже. Он задаёт правила работы.
2. Отправляй промпты строго по порядку. Следующий отправляй, только когда выполнен «Критерий готовности» предыдущего: тесты зелёные, `tsc` и `eslint` чистые.
3. После каждого шага делай коммит (сообщение предложено в промпте).
4. Если LLM отклоняется от SPEC, верни её к соответствующему разделу SPEC и не принимай «улучшения» вне рамок шага.

### Общая преамбула (добавлять перед каждым промптом)

```text
Ты — senior frontend-разработчик. Работаешь в репозитории meeting-room-booking
(React + Vite + TypeScript strict + TanStack Query v5 + react-hook-form + MSW v2 +
CSS Modules + Vitest + Testing Library). Полная спецификация — в файле SPEC.md в корне;
ссылки вида «SPEC §N» указывают на её разделы. Перед началом прочитай нужные разделы SPEC
и текущий код, который затрагивает шаг.

Правила работы:
1. TDD: сначала напиши тесты из раздела «Тесты (сначала)», запусти их и убедись, что они
   падают по ожидаемой причине; затем реализуй минимальный код, чтобы они прошли; затем
   отрефактори без изменения поведения.
2. Делай только то, что описано в этом шаге. Не реализуй функциональность будущих шагов,
   не добавляй зависимостей, не указанных в шаге.
3. Никакого «сиротского» кода: всё новое к концу шага должно использоваться работающей
   системой или тестами следующего слоя, как описано в разделе «Интеграция».
4. Все тексты UI — только через src/i18n,
   строковые литералы UI в компонентах запрещены.
5. TypeScript strict, без any и без non-null assertion (!) без комментария-обоснования.
6. Доменный слой (src/domain) — чистые функции без React, fetch, localStorage и
   вызовов new Date() без аргументов: текущее время приходит параметром.
7. В конце выполни: npm run typecheck && npm run lint && npm test -- --run.
   Всё должно быть зелёным. Покажи краткий отчёт: какие файлы созданы или изменены,
   какие тесты добавлены, и предложенное сообщение коммита.
```

---

## Часть 3. Промпты

---

### Срез A. Каркас

#### Шаг 1. Каркас проекта, инструменты, layout-заглушка

**Контекст.** Закладываем инструменты, без которых TDD невозможен, и структуру папок из SPEC §5. Сразу проверяем деплой на Vercel, чтобы не обнаружить проблемы в конце.

```text
Шаг 1/24 — каркас проекта.

Задача: создать проект Vite + React + TypeScript и настроить инструменты.

Сделай:
1. Vite-шаблон react-ts в текущей папке (SPEC.md уже лежит в корне, не удаляй его).
   tsconfig: "strict": true, "noUncheckedIndexedAccess": true.
2. Зависимости:
   - runtime: @tanstack/react-query, react-hook-form, msw (msw пока только поставить);
   - dev: vitest, jsdom, @testing-library/react, @testing-library/user-event,
     @testing-library/jest-dom, eslint + typescript-eslint, eslint-plugin-react-hooks,
     eslint-plugin-jsx-a11y, prettier, eslint-config-prettier.
3. Скрипты package.json: dev, build, preview, typecheck (tsc --noEmit -p .),
   lint (eslint .), test (vitest), format (prettier --write .).
4. Vitest: environment jsdom, globals: true, setupFiles: src/test/setup.ts
   (подключи @testing-library/jest-dom/vitest), css.modules для тестов.
5. Пустые папки (с .gitkeep, где нужно) по SPEC §5: src/app, src/domain, src/api,
   src/features/bookings, src/mocks, src/dev-panel, src/shared/hooks, src/i18n, src/styles.
6. src/i18n/ru.ts — объект `ru` (as const) с группой common: { appTitle: 'Переговорная' }.
   Экспортируй тип Messages = typeof ru.
7. src/styles/tokens.css — CSS-переменные: цвета (фон, текст, приглушённый текст, акцент,
   свободно, занято, прошло, ошибка, успех; контраст текста ≥ 4.5:1), отступы, радиусы,
   ширина фокус-рамки. src/styles/global.css — reset, шрифт system-ui, :focus-visible
   (outline 2px var(--focus)), правило prefers-reduced-motion, отключающее анимации,
   класс .visually-hidden.
8. src/app/App.tsx + App.module.css — layout из SPEC §9.1:
   <header> с <h1>{ru.common.appTitle}</h1>, <main> (пока пустой),
   <aside aria-labelledby="panel-title"> с <h2 id="panel-title"> (временный текст
   «Новая бронь» тоже через ru). Grid-раскладка: ≥900px — две колонки
   (1fr / minmax(320px, 380px)), <900px — одна колонка, aside под main.
9. index.html: <html lang="ru">, <title>Переговорная</title>.
10. main.tsx рендерит App в StrictMode, подключает tokens.css и global.css.
11. README.md — заглушка с заголовком и командами запуска (полный README в шаге 24).

Тесты (сначала):
- src/app/App.test.tsx: рендерит App; есть heading level 1 «Переговорная»;
  есть landmarks banner, main, complementary (aside с доступным именем «Новая бронь»).

Интеграция: main.tsx → App; тест проходит.

Критерий готовности: typecheck, lint, test зелёные; npm run build проходит.
В отчёте напомни мне вручную: создать публичный репозиторий на GitHub, запушить,
импортировать проект в Vercel (Framework preset: Vite) и проверить, что демо открывается.

Коммит: "chore: scaffold vite react-ts app with tooling and base layout"
```

---

### Срез B. Дата

#### Шаг 2. Время и константы домена

**Контекст.** Первый доменный модуль. Сразу используем его в UI (заголовок расписания), чтобы он не остался сиротой.

```text
Шаг 2/24 — доменные константы и работа со временем.

Прочитай SPEC §3 (константы), §6 (time.ts), §2 п.2 (локальный часовой пояс).

Сделай:
1. src/domain/constants.ts — WORK_DAY_START, WORK_DAY_END, SLOT_STEP_MIN,
   MIN_DURATION_MIN, MAX_DURATION_MIN, TITLE_MAX_LENGTH ровно как в SPEC §3,
   плюс производные WORK_DAY_START_MIN = 540, WORK_DAY_END_MIN = 1080, SLOTS_PER_DAY = 18.
2. src/domain/time.ts:
   - toMinutes(hhmm: string): number
   - fromMinutes(min: number): string        // с ведущими нулями
   - isValidTime(s: string): boolean         // строго /^([01]\d|2[0-3]):[0-5]\d$/
   - isValidDate(s: string): boolean         // формат YYYY-MM-DD И реальная дата
   - formatLocalDate(d: Date): string        // getFullYear/getMonth/getDate, НЕ toISOString
   - addDays(date: string, n: number): string
   - compareDates(a: string, b: string): -1 | 0 | 1
   - nowMinutes(now: Date): number
   - parseLocalDate(date: string): Date      // полночь локального времени, для форматирования
3. src/shared/format.ts — formatDayTitle(date: string): string, например «17 декабря»,
   через Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }) и parseLocalDate.
4. В i18n/ru.ts добавь grid.scheduleTitle: (day: string) => `Расписание на ${day}`.

Тесты (сначала), src/domain/time.test.ts и src/shared/format.test.ts:
- toMinutes/fromMinutes: '00:00', '09:00', '10:30', '23:59'; туда и обратно.
- isValidTime: '9:00', '24:00', '10:60', 'abc' → false.
- isValidDate: '2026-02-30', '2026-13-01', '2026-1-01', '' → false; '2024-02-29' → true.
- formatLocalDate(new Date(2026, 11, 17, 23, 30)) === '2026-12-17';
  formatLocalDate(new Date(2026, 0, 1, 0, 5)) === '2026-01-01'.
- addDays: '2026-12-31' +1 → '2027-01-01'; '2026-03-01' -1 → '2026-02-28'; 0 → то же.
- compareDates: все три исхода.
- nowMinutes(new Date(2026, 11, 17, 10, 10, 59)) === 610.
- formatDayTitle('2026-12-17') === '17 декабря'.

Интеграция: в App внутри <main> добавь <section aria-labelledby="schedule-title">
с <h2 id="schedule-title"> = ru.grid.scheduleTitle(formatDayTitle(formatLocalDate(new Date()))).
Обнови App.test: с vi.useFakeTimers({ toFake: ['Date'] }) и
vi.setSystemTime(new Date(2026, 11, 17, 10, 0)) виден заголовок «Расписание на 17 декабря».

Коммит: "feat(domain): add time helpers and working day constants"
```

#### Шаг 3. `useNow` и `useDateParam`

```text
Шаг 3/24 — хуки текущего времени и даты из URL.

Прочитай SPEC §9.2 (useDateParam) и §9.8 (useNow).

Сделай:
1. src/shared/hooks/useNow.ts — useNow(): Date.
   Первый setTimeout до начала следующей минуты, затем setInterval(60_000).
   Очистка таймеров при unmount.
2. src/shared/hooks/useDateParam.ts —
   useDateParam(getToday: () => string): [date: string, setDate: (d: string) => void].
   - Читает ?date= из window.location.search.
   - Если параметра нет или он не проходит isValidDate → today, и URL исправляется
     через history.replaceState (остальные query-параметры сохраняются).
   - setDate делает history.pushState и обновляет состояние; невалидные значения
     игнорируются.
   - Подписка на popstate обновляет состояние; отписка при unmount.

Тесты (сначала):
- useNow.test.ts (vi.useFakeTimers() полностью): system time 10:00:30 → начальное
  значение 10:00:30; через 29.9 с значение не изменилось; через 30 с → 10:01:00;
  ещё через 60 с → 10:02:00; после unmount таймеров нет (vi.getTimerCount() === 0).
- useDateParam.test.ts (renderHook):
  - без параметра → today, URL стал ?date=today через replaceState;
  - ?date=2026-12-20 → '2026-12-20';
  - ?date=2026-13-45 → today, URL исправлен;
  - setDate('2026-12-18') → значение и location.search обновились, history.length вырос;
  - pushState другой даты + dispatchEvent(new PopStateEvent('popstate')) → значение
    обновилось.
  Перед каждым тестом сбрасывай URL через history.replaceState({}, '', '/').

Интеграция: App использует useNow() и
useDateParam(() => formatLocalDate(new Date())). Заголовок расписания показывает
дату из URL. Добавь в App.test кейс: при ?date=2026-12-20 заголовок
«Расписание на 20 декабря».

Коммит: "feat: add useNow and useDateParam hooks, wire selected date into App"
```

#### Шаг 4. `DateNavigator`

```text
Шаг 4/24 — компонент навигации по датам.

Прочитай SPEC §9.2, §11.

Сделай src/features/bookings/components/DateNavigator/DateNavigator.tsx
(+ .module.css):
- Props: { date: string; today: string; onChange(date: string): void }.
- Элементы:
  кнопка «←» с aria-label ru.dateNav.prev («Предыдущий день»);
  <label> «Дата» + <input type="date" value={date}> (min не задавать);
  кнопка «Сегодня» (disabled, если date === today);
  кнопка «→» с aria-label ru.dateNav.next («Следующий день»).
- onChange вызывается с addDays(date, ±1), с today или со значением input.
  Пустое или невалидное значение input игнорируется.
- Элементы touch-friendly (min 44×44px), обёрнуты в <nav aria-label={ru.dateNav.label}>.
- Все тексты — в ru.dateNav.

Тесты (сначала), DateNavigator.test.tsx (user-event):
- prev/next вызывают onChange с соседними датами, включая переход месяца;
- «Сегодня» вызывает onChange(today) и disabled, когда date === today;
- изменение input вызывает onChange с новым значением;
- очистка input не вызывает onChange;
- у всех кнопок есть доступные имена.

Интеграция: DateNavigator в <header> App (справа от h1, при узкой ширине переносится
вниз), связан с useDateParam. В App.test кейс: клик «Следующий день» меняет заголовок
расписания и location.search.

Коммит: "feat(ui): add DateNavigator with prev/today/next and URL sync"
```

---

### Срез C. Чтение расписания

#### Шаг 5. Слоты дня и пустая сетка

```text
Шаг 5/24 — построение слотов и сетка без броней.

Прочитай SPEC §6 (slots.ts, buildDaySlots), §9.3, §11.

Сделай:
1. src/domain/types.ts — Booking (SPEC §4.1), SlotStatus = 'free' | 'past',
   DaySlot = { start; end; status }.
2. src/domain/slots.ts — buildDaySlots(date: string, now: Date): DaySlot[]:
   18 слотов 09:00–09:30 … 17:30–18:00. status 'past', если date < today(now), или
   date === today(now) и toMinutes(start) <= nowMinutes(now). Иначе 'free'.
3. src/features/bookings/components/DayGrid/DayGrid.tsx (+ .module.css):
   - Props: { date: string; now: Date; onSlotSelect(start: string): void }.
   - CSS Grid: колонка меток времени + колонка содержимого,
     grid-template-rows: repeat(18, minmax(44px, auto)).
   - Каждая строка: метка времени (<span>, aria-hidden) и
     - для free: <button> с текстом ru.grid.free («Свободно») и
       aria-label ru.grid.freeSlotLabel(start, end) («Свободно 10:00–10:30. Выбрать как начало»);
     - для past: <div> с текстом ru.grid.past («Прошло»), приглушённый стиль.
   - Позиционирование через grid-row, вычисленный из toMinutes (понадобится для броней
     в шаге 9). Вынеси хелпер getGridRow(start, end) в DayGrid/grid-position.ts.

Тесты (сначала):
- slots.test.ts (фиксированный now = 2026-12-17 10:10):
  18 слотов; первый 09:00–09:30, последний 17:30–18:00;
  для 2026-12-17 слоты 09:00…10:00 — past, 10:30 — free;
  для вчера все past; для завтра все free;
  граница: now = 10:00 → слот 10:00 past.
- grid-position.test.ts: ('09:00','09:30') → '1 / span 1'; ('10:00','11:30') → '3 / span 3';
  ('17:30','18:00') → '18 / span 1'.
- DayGrid.test.tsx: при now = 10:10 сегодня 15 кнопок «Свободно …» и 3 текста «Прошло»;
  клик по 10:30 вызывает onSlotSelect('10:30').

Интеграция: DayGrid внутри <section> расписания в App. onSlotSelect пока
сохраняет выбранный start в состоянии App: оно будет передано в форму в шаге 14.
Не выводи его в UI ради «использования».

Коммит: "feat: build day slots and render slot grid"
```

#### Шаг 6. Хранилище мока и seed

```text
Шаг 6/24 — хранилище мок-сервера.

Прочитай SPEC §7.2, §7.3.

Сделай:
1. src/mocks/seed.ts — createSeed(today: string): Booking[] по SPEC §7.3:
   today−1: 10:00–11:00 «Планёрка», 14:00–15:30 «Ретро»;
   today: 09:30–10:30 «Стендап команды», 12:00–13:00 «Обед с клиентом»,
          15:00–16:00 (без title), 16:30–18:00 «Демо спринта»;
   today+1: 10:00–11:00 «Синк по дизайну», 11:00–12:00 «Интервью».
   id детерминированные: 'seed-1' … 'seed-8'.
2. src/mocks/store.ts — createStore(storage: Storage, getToday: () => string):
   STORAGE_KEY = 'mrb:bookings:v1'.
   Методы: listByDate(date) — отсортировано по start; getById(id); insert(input) → Booking
   (id через crypto.randomUUID()); update(id, patch) → Booking | undefined;
   remove(id) → boolean; reset() — записать createSeed(getToday()).
   При первом чтении, если ключа нет, автоматически вызывается reset().
   Каждая операция читает и пишет storage заново, без кэша в памяти (нужно для
   сценария с двумя вкладками). Повреждённый JSON → reset().
3. Экспорт по умолчанию для приложения:
   export const bookingStore = createStore(window.localStorage, () => formatLocalDate(new Date())).

Тесты (сначала), store.test.ts (на свежем объекте Storage: используй
window.localStorage с clear() в beforeEach):
- первый listByDate(today) возвращает 4 seed-брони, отсортированные по start;
- insert → listByDate содержит новую бронь, id — строка;
- update меняет поля и возвращает обновлённую; для неизвестного id — undefined;
- remove → true и бронь исчезла; повторно → false;
- данные, записанные «другой вкладкой» напрямую в localStorage, сразу видны в listByDate;
- битый JSON в ключе → listByDate возвращает seed;
- reset() возвращает seed после изменений.
seed.test.ts: все брони кратны 30 минутам, в пределах 09:00–18:00, длительностью
от 30 до 120 минут, без пересечений внутри дня. Пиши проверку инлайн, не импортируя
ещё не существующий validateBooking.

Интеграция: store используется в шаге 7 GET-хендлером. Этот шаг и шаг 7 — один срез,
поэтому коммит можно сделать после шага 7, если удобнее.

Коммит: "feat(mocks): add localStorage-backed booking store with relative seed"
```

#### Шаг 7. MSW: GET-хендлер, воркер, node-сервер

**Контекст.** Самый рискованный инфраструктурный шаг: MSW в браузере, в jsdom и в продакшене.

```text
Шаг 7/24 — MSW и эндпоинт GET /api/bookings.

Прочитай SPEC §4.2, §7.1, §7.5.

Сделай:
1. src/api/types.ts — ApiErrorCode, ApiErrorBody (SPEC §4.1; поле reason пока
   типизируй как string: доменные коды появятся в шаге 11, тогда сузишь тип).
2. src/mocks/handlers.ts — createHandlers(store) возвращает массив хендлеров;
   экспорт handlers = createHandlers(bookingStore).
   GET /api/bookings: date из query; если её нет или !isValidDate →
   400 { code: 'VALIDATION_ERROR', field: 'date', message }. Иначе 200
   store.listByDate(date). Любое исключение → 500 { code: 'INTERNAL' }.
   Хелпер errorResponse(status, body: ApiErrorBody) — для всех будущих ошибок.
3. src/mocks/browser.ts — setupWorker(...handlers).
4. src/mocks/node.ts — setupServer(...handlers).
5. src/test/setup.ts: server.listen({ onUnhandledRequest: 'error' }) в beforeAll;
   server.resetHandlers() и localStorage.clear() в afterEach; server.close() в afterAll.
6. npx msw init public --save; закоммить public/mockServiceWorker.js.
7. main.tsx: async-функция enableMocking(): если import.meta.env.VITE_USE_MOCKS !== 'false',
   то await worker.start({ onUnhandledRequest: 'bypass', quiet: true }).
   Рендер — только после неё. Мок включён и в продакшене (SPEC §7.1).
   Добавь src/vite-env.d.ts с типами VITE_USE_MOCKS и VITE_API_BASE_URL.

Тесты (сначала), src/mocks/handlers.test.ts:
- fetch('http://localhost/api/bookings?date=<today>') → 200, массив из 4 seed-броней;
- без date → 400, body.code === 'VALIDATION_ERROR', body.field === 'date';
- date=2026-02-30 → 400.
Используй абсолютный URL с location.origin: Node fetch не понимает относительные пути.

Интеграция: main.tsx запускает воркер; node-сервер подключён ко всем тестам.
Вручную: npm run dev → в DevTools Network запрос GET /api/bookings?date=… через
fetch в консоли возвращает seed. Попроси меня сделать npm run build && npm run preview
и проверить то же самое (MSW в проде), потом запушить и проверить на Vercel.

Коммит: "feat(mocks): add MSW worker/server and GET /api/bookings handler"
```

#### Шаг 8. Сетевой слой: `http`, `ApiError`, `bookingsApi.list`

```text
Шаг 8/24 — сетевой слой.

Прочитай SPEC §8.1–§8.3, §5 (правила зависимостей: api не знает про mocks и UI).

Сделай:
1. src/api/api-error.ts — class ApiError (SPEC §8.1): status, code
   (ApiErrorCode | 'NETWORK_ERROR' | 'UNKNOWN'), body?; геттеры isConflict и isNotFound.
   Правильный name и прототип (Object.setPrototypeOf), чтобы instanceof работал.
2. src/api/http.ts — request<T>(path: string, init?: RequestInit & { signal?: AbortSignal }):
   - URL: new URL(path, import.meta.env.VITE_API_BASE_URL || window.location.origin);
   - заголовок Content-Type: application/json при наличии body;
   - fetch бросил TypeError (не AbortError) → ApiError(0, 'NETWORK_ERROR');
     AbortError пробрасывается как есть;
   - !ok → пытаемся разобрать JSON как ApiErrorBody (минимальная проверка: есть
     строковые code и message) → ApiError(status, body.code, body); иначе
     ApiError(status, 'UNKNOWN');
   - 204 → undefined.
3. src/api/bookings-api.ts — interface BookingsApi (SPEC §8.3). Реализация
   bookingsApi с одним методом list(date, signal). create, update и remove добавятся
   в шагах 13, 19 и 21. Не заглушки: интерфейс расширяется постепенно.

Тесты (сначала), src/api/http.test.ts и bookings-api.test.ts (через MSW node,
server.use для переопределения):
- list(today) возвращает seed-брони;
- 400 от сервера → ApiError, status 400, code 'VALIDATION_ERROR', body.field 'date';
- server.use(http.get(..., () => HttpResponse.error())) → ApiError status 0,
  code 'NETWORK_ERROR';
- ответ 500 с не-JSON телом → ApiError code 'UNKNOWN';
- отменённый через AbortController запрос → reject с AbortError, а не ApiError;
- instanceof ApiError === true.

Интеграция: bookingsApi.list будет вызываться из useBookings в шаге 9 (тот же срез C).

Коммит: "feat(api): add http client, ApiError and bookingsApi.list"
```

#### Шаг 9. TanStack Query, `useBookings`, брони в сетке

```text
Шаг 9/24 — загрузка и отображение броней.

Прочитай SPEC §8.4, §9.3 (блоки броней), §3 R8.

Сделай:
1. src/domain/booking-rules.ts — пока только isBookingLocked(b: Booking, now: Date): boolean
   (R8: date < today или date === today && toMinutes(start) <= nowMinutes(now)) и
   getBookingTimeState(b, now): 'past' | 'ongoing' | 'upcoming'.
2. src/app/providers.tsx — createQueryClient() с настройками SPEC §8.4
   (retry: false, staleTime: 15_000, refetchOnWindowFocus: true, mutations retry: false)
   и <AppProviders>. Используй его в main.tsx.
3. src/features/bookings/queries.ts — bookingKeys, useBookings(date) =
   useQuery({ queryKey: bookingKeys.byDate(date), queryFn: ({ signal }) =>
   bookingsApi.list(date, signal) }). Без placeholderData.
4. DayGrid получает bookings: Booking[] и onBookingSelect(id).
   - Бронь рендерится одним <button> с style={{ gridRow: getGridRow(start, end) }}
     во второй колонке. Внутри время «10:00–11:30» и title или ru.grid.untitled
     (многоточие через CSS). Полный title — в атрибуте title.
   - aria-label: ru.grid.bookingLabel(start, end, title, state) по SPEC §9.3
     (upcoming: «… Редактировать», past/ongoing: «… Прошедшая/Идёт, только просмотр»).
   - Для past/ongoing — модификатор --locked и видимый текст «Прошло» или «Идёт».
   - Свободные и прошедшие слоты, которые покрыты бронью, НЕ рендерятся.
     Вычисли множество занятых строк.
5. src/test/utils.tsx — renderApp({ url?, now? }): ставит URL, фейковую дату
   (vi.useFakeTimers({ toFake: ['Date'] }) + setSystemTime), свежий QueryClient
   (retry: false), рендерит <App/> в провайдерах. Используй его во всех интеграционных
   тестах дальше.

Тесты (сначала):
- booking-rules.test.ts: isBookingLocked и getBookingTimeState для вчерашней, идущей,
  будущей сегодняшней и завтрашней брони; граница start === now → locked.
- DayGrid.test.tsx: при bookings [10:00–11:30] нет кнопок свободных слотов 10:00, 10:30, 11:00;
  есть кнопка брони с правильным aria-label и style grid-row '3 / span 3';
  клик вызывает onBookingSelect(id).
- src/features/bookings/booking-page.test.tsx (renderApp, now 2026-12-17 10:10):
  после загрузки видны 4 seed-брони сегодняшнего дня; «Стендап команды» помечена «Идёт»;
  «Следующий день» показывает 2 брони завтрашнего дня.

Интеграция: App: const { data } = useBookings(date) → DayGrid. onBookingSelect пока
сохраняет id в состоянии App (используется в шаге 20; по тем же правилам, что
onSlotSelect в шаге 5).

Коммит: "feat: load bookings via TanStack Query and render booking blocks in grid"
```

#### Шаг 10. Состояния сетки

```text
Шаг 10/24 — состояния загрузки, пустоты и ошибки.

Прочитай SPEC §9.4, §10 (строка «Ошибка GET»), §11.

Сделай в DayGrid (или в обёртке ScheduleSection, если DayGrid разрастается):
- isPending: скелетон из 18 строк, контейнер aria-busy="true", visually-hidden текст
  ru.grid.loading.
- isError: блок role="alert" с текстом ru.errors[error.code] (словарь ru.errors по
  ApiErrorCode + NETWORK_ERROR + UNKNOWN, SPEC §10) и кнопка ru.common.retry → refetch().
- Успех и пустой список: обычная сетка + заметка ru.grid.empty («На эту дату
  бронирований нет»), а для прошлой даты — ru.grid.emptyPast.
- isFetching && !isPending: рядом с заголовком расписания индикатор ru.grid.refreshing
  в элементе role="status".
- Хелпер getErrorMessage(error: unknown): string в src/features/bookings/error-messages.ts:
  ApiError → ru.errors[code]; иначе ru.errors.UNKNOWN. Используй его и дальше для всех
  ошибок.

Тесты (сначала), в booking-page.test.tsx (через server.use):
- во время загрузки есть элемент с aria-busy="true" и текстом загрузки
  (хендлер с await delay(50));
- 500 → role="alert" с текстом ru.errors.INTERNAL; клик «Повторить» после
  server.resetHandlers() → брони отображаются;
- HttpResponse.error() → текст ru.errors.NETWORK_ERROR;
- дата без броней (через 3 дня) → видна заметка «На эту дату бронирований нет»
  и 18 свободных слотов;
- error-messages.test.ts: маппинг всех кодов и неизвестной ошибки.

Интеграция: состояния видны в App.

Коммит: "feat(ui): add loading, empty, error and refreshing states to schedule"
```

---

### Срез D. Правила и создание

#### Шаг 11. `validateBooking`, часть 1, и POST-хендлер

```text
Шаг 11/24 — бизнес-правила (без пересечений) и создание брони в мок-сервере.

Прочитай SPEC §3 (R0–R5, R7, R10, порядок приоритета), §6 (booking-rules.ts),
§4.2 (POST), §7.5.

Сделай:
1. В src/domain/booking-rules.ts:
   - ValidationIssueCode (полный union из SPEC §6), ValidationIssue, BookingDraft;
   - normalizeTitle(t?: string): string | undefined;
   - validateBooking(draft, { existing, now, editingId? }): ValidationIssue[] — пока
     правила R0, R1, R2, R3, R4, R5, R7, R10 (без OVERLAP: шаг 12). Возвращает все
     нарушения с привязкой к полям по SPEC §6. Если формат start или end невалиден,
     правила R1–R5 для этого поля не проверяются (без каскада бессмысленных ошибок).
   - Сузь тип ApiErrorBody.reason до ValidationIssueCode.
2. src/mocks/issue-to-response.ts — issueToResponse(issue): { status, body: ApiErrorBody }:
   PAST_DATE, PAST_TIME, BOOKING_LOCKED → 400 PAST_TIME; OVERLAP → 409 CONFLICT
   (+ conflictWith); остальное → 400 VALIDATION_ERROR. reason = issue.code, field = issue.field.
   Хендлер выбирает первое нарушение по приоритету SPEC §3: формат → прошлое →
   R1–R5/R10 → пересечение.
3. POST /api/bookings: разобрать JSON (невалидный JSON → 400 VALIDATION_ERROR) →
   validateBooking(draft, { existing: store.listByDate(draft.date), now: new Date() }) →
   при ошибке — ответ из issueToResponse, иначе store.insert({ ...draft,
   title: normalizeTitle(title) }) → 201.

Тесты (сначала):
- booking-rules.test.ts (now = 2026-12-17 10:10), по одному it на кейс из SPEC §13.1
  для R1, R2, R3, R4/R5, R7, R10 и «несколько нарушений вместе»;
  normalizeTitle('  a  ') === 'a', normalizeTitle('   ') === undefined.
- issue-to-response.test.ts: маппинг каждой группы.
- handlers.test.ts: POST валидной брони на завтра → 201, затем GET содержит её;
  POST 10:15–11:00 → 400 VALIDATION_ERROR reason NOT_ALIGNED field start;
  POST на вчера → 400 PAST_TIME reason PAST_DATE;
  POST с title из 101 символа → 400 reason TITLE_TOO_LONG;
  POST с title '  Тест  ' → сохранён 'Тест'.

Интеграция: мок-сервер валидирует доменным модулем.

Коммит: "feat(domain): add booking validation rules and POST /api/bookings"
```

#### Шаг 12. Пересечения и 409

```text
Шаг 12/24 — пересечения броней.

Прочитай SPEC §3 (R6, R9), §6 (isOverlapping).

Сделай:
1. isOverlapping(a, b): строгое aStart < bEnd && bStart < aEnd (в минутах).
2. В validateBooking — правило OVERLAP: среди existing с той же date и id !== editingId
   найти первую пересекающуюся (по start). Issue { code: 'OVERLAP', field: 'start',
   conflictWith }. Проверять только если start и end по отдельности валидны
   (формат, кратность, порядок).
3. POST-хендлер автоматически отдаёт 409 CONFLICT с conflictWith через issueToResponse.
   Проверь, что приоритет соблюдён: OVERLAP только если нет других нарушений.

Тесты (сначала):
- isOverlapping: внутри, охватывает, частично слева и справа, совпадает → true;
  касание слева и справа → false.
- validateBooking: каждый вид пересечения → OVERLAP с правильным conflictWith;
  10:00–11:00 при наличии 11:00–12:00 и 09:00–10:00 → нет OVERLAP;
  бронь другой даты игнорируется;
  editingId: бронь не конфликтует сама с собой (R9), но конфликтует с соседней.
- handlers.test.ts: POST поверх seed-брони завтра 10:00–11:00 → 409,
  body.code CONFLICT, body.conflictWith.id === 'seed-7'; POST 11:30–12:30 поверх
  11:00–12:00 → 409; POST 12:00–13:00 (касание) → 201.

Интеграция: мок-сервер возвращает 409.

Коммит: "feat(domain): detect booking overlaps and return 409 from POST"
```

#### Шаг 13. `bookingsApi.create` и `useCreateBooking`

```text
Шаг 13/24 — мутация создания.

Прочитай SPEC §8.3, §8.4.

Сделай:
1. bookingsApi.create(input: CreateBookingInput): Promise<Booking> — POST через request.
   Расширь интерфейс BookingsApi.
2. useCreateBooking() в queries.ts: useMutation({ mutationFn: bookingsApi.create,
   onSettled: (_d, _e, vars) => queryClient.invalidateQueries({ queryKey:
   bookingKeys.byDate(vars.date) }) }). Без оптимистичных обновлений.

Тесты (сначала):
- bookings-api.test.ts: create валидной брони → Booking с id; create конфликтной →
  ApiError, isConflict, body.conflictWith определён; create на прошлое → ApiError 400
  code PAST_TIME.
- queries.test.tsx (renderHook с QueryClientProvider): после успешного mutateAsync
  запрос bookings для даты инвалидирован (useBookings в том же wrapper перезапросил
  данные и содержит новую бронь); после 409 данные тоже перезапрошены (onSettled).

Интеграция: хук используется формой в шаге 16. Шаги 13–16 — один срез; если хочешь
избежать временно неиспользуемого хука, сделай коммит после шага 16.

Коммит: "feat(api): add bookingsApi.create and useCreateBooking"
```

#### Шаг 14. Варианты времени, панель и поля формы

```text
Шаг 14/24 — панель с формой (без отправки) и клик по слоту.

Прочитай SPEC §6 (getStartOptions, getEndOptions), §9.3 (клик по свободному слоту),
§9.5 (поля, предупреждение о сохранении значения).

Сделай:
1. В src/domain/slots.ts:
   - getStartOptions(date, existing, now, editingId?): string[];
   - getEndOptions(start, date, existing, now, editingId?): string[] (SPEC §6).
     Для невалидного или пустого start — [].
2. src/features/bookings/components/BookingForm/BookingForm.tsx — пока на контролируемом
   локальном состоянии формы (react-hook-form подключится в шаге 15, не раньше):
   - <select> «Начало» (пустой вариант «— выберите —» + getStartOptions);
   - <select> «Окончание» (disabled без start; getEndOptions);
   - <input> «Название», maxLength 100, счётчик «N/100»;
   - helper withCurrentValue(options, value): если value не пусто и не входит в options,
     добавить его с подписью ru.form.unavailable («(недоступно)»), отсортировав по времени.
     Применять к обоим select (SPEC §9.5 ⚠️);
   - смена start: сохранить end, если он в новых вариантах, иначе start+30 или первый вариант.
   - Императивный handle (forwardRef + useImperativeHandle):
     selectStart(start: string) — выставляет start и end по тому же правилу, затем
     фокусирует select «Окончание».
3. src/features/bookings/components/BookingPanel/BookingPanel.tsx — <h2 id="panel-title"
   tabIndex={-1}> ru.panel.createTitle + BookingForm. Создать и передать ref.
   Кнопка «Забронировать» пока disabled. Обработчик отправки — в шаге 16.

Тесты (сначала):
- slots.test.ts (now 2026-12-17 10:10, existing сегодня — seed):
  getEndOptions('13:00') → ['13:30','14:00','14:30','15:00'] (ограничение бронью в 15:00);
  getEndOptions('17:00') → ['17:30','18:00'];
  getEndOptions('11:00') при отсутствии броней → ограничение 2 часами;
  getEndOptions для редактируемой брони не ограничен ею самой;
  getStartOptions исключает прошедшие и занятые значения, а в режиме редактирования
  включает собственные слоты.
- BookingForm.test.tsx:
  варианты «Окончание» зависят от start; при смене start end пересчитывается по правилу;
  withCurrentValue: значение вне списка остаётся выбранным и подписано «(недоступно)»;
  счётчик символов.
- booking-page.test.tsx: клик по свободному слоту 13:00 → select «Начало» = 13:00,
  «Окончание» = 13:30, фокус на «Окончание».

Интеграция: BookingPanel в <aside> App получает date, now и bookings.
DayGrid.onSlotSelect → panelRef.selectStart. Временное состояние выбранного start
из шага 5 удали.

Коммит: "feat(ui): add booking panel with time options and slot selection"
```

#### Шаг 15. react-hook-form и валидация в форме

```text
Шаг 15/24 — валидация формы.

Прочитай SPEC §9.5 (react-hook-form, блокировка кнопки, прошедшая дата), §6
(привязка полей), §12.

Сделай:
1. src/features/bookings/form/booking-resolver.ts —
   bookingResolver: Resolver<BookingFormValues, BookingFormContext>.
   Context: { date, existing, now, editingId? }. Вызывает validateBooking и превращает
   issues в FieldErrors: первая ошибка на поле; ошибки без поля попадают в root.
   Сообщения: ru.validation[code] (заполни словарь для всех ValidationIssueCode).
   Для OVERLAP — сообщение с временем conflictWith.
2. src/features/bookings/form/use-booking-form.ts — обёртка над useForm({ mode: 'onChange',
   resolver, context, defaultValues: { start: '', end: '', title: '' } }).
3. Переведи BookingForm на useBookingForm (register или Controller), сохранив поведение
   шага 14 (пересчёт end, withCurrentValue, selectStart).
4. Отображение ошибок: под полем элемент с id, связанный через aria-describedby,
   aria-invalid у поля. Ошибки видны только после взаимодействия с полем или попытки
   отправки (touchedFields / isSubmitted).
5. Кнопка «Забронировать» disabled, если: !isValid, нет данных расписания (загрузка
   или ошибка), дата в прошлом. Для прошлой даты все поля disabled и показано
   ru.form.pastDate. Для загрузки — ru.form.waitForSchedule.

Тесты (сначала):
- booking-resolver.test.ts: валидные значения → нет ошибок; TOO_LONG → errors.end;
  OVERLAP → errors.start с текстом, где есть время конфликтующей брони;
  TITLE_TOO_LONG → errors.title.
- BookingForm.test.tsx: без выбора кнопка disabled; выбор валидного интервала → enabled;
  ввод 101 символа в title невозможен из-за maxLength, поэтому TITLE_TOO_LONG проверь
  через resolver, а в UI — что счётчик показывает «100/100».
- booking-page.test.tsx: ?date=вчера → поля disabled, видно «Нельзя бронировать на
  прошедшую дату»; во время загрузки кнопка disabled с подсказкой.

Интеграция: форма в панели валидируется доменом.

Коммит: "feat(form): validate booking form via domain rules with react-hook-form"
```

#### Шаг 16. Отправка создания

```text
Шаг 16/24 — создание брони из UI.

Прочитай SPEC §9.5 (submitting), §9.7, §10 (строки 500 и сеть).

Сделай:
1. BookingPanel: onSubmit → useCreateBooking().mutate({ date, start, end,
   title: normalizeTitle(title) }).
   - Pending: кнопка с текстом ru.form.saving, у формы aria-busy, поля readOnly
     (select: disabled + скрытый input, чтобы значение не терялось — выбери простое
     корректное решение и объясни его в комментарии).
   - Успех: reset() формы, статус ru.status.created(start, end) в role="status"
     aria-live="polite" (скрывается через 4 с), фокус на h2 панели, onHighlight(id).
   - Ошибка: блок role="alert" в панели с getErrorMessage(error). Значения формы
     НЕ сбрасываются. Алерт скрывается при изменении любого поля или новой отправке.
     Обработку 409 и 404 оставь общей: специальное поведение — в шагах 18 и 20.
2. DayGrid: проп highlightedId → модификатор --highlight на 2 с (таймер в App).
   Анимация отключается при prefers-reduced-motion (уже в global.css).

Тесты (сначала), booking-page.test.tsx:
- сценарий SPEC §13.2 №2: клик по слоту → выбор конца → ввод названия → «Забронировать»
  → статус «Бронь 13:00–14:00 создана», бронь видна в сетке с названием, форма пуста,
  фокус на h2;
- 500 при POST (server.use) → алерт ru.errors.INTERNAL, значения start, end и title
  сохранены;
- сетевая ошибка при POST → алерт ru.errors.NETWORK_ERROR, значения сохранены;
- во время отправки (POST с delay) кнопка показывает «Сохранение…» и disabled.
- Для таймеров статуса и подсветки используй vi.advanceTimersByTime с
  shouldAdvanceTime или проверяй только появление, чтобы не связываться с фейковыми
  таймерами в связке с MSW.

Интеграция: пользователь создаёт бронь end-to-end.
Ручная проверка: npm run dev, создать бронь, перезагрузить страницу → бронь на месте
(localStorage).

Коммит: "feat: create bookings from the panel with success and error feedback"
```

---

### Срез E. Конфликт

#### Шаг 17. `dev-controls` и `DevPanel`

```text
Шаг 17/24 — демо-контролы.

Прочитай SPEC §7.4.

Сделай:
1. src/mocks/dev-controls.ts — createDevControls(storage) и экземпляр devControls:
   state { delayMs: 0 | 500 | 2000; failNext500: boolean; failNextNetwork: boolean;
   conflictNext: boolean }; subscribe(listener), getSnapshot() (иммутабельные снапшоты
   для useSyncExternalStore), сеттеры, consume-методы (consumeFail500(): boolean и т.д.),
   reset() (только флаги). delayMs по умолчанию 500, хранится в localStorage
   'mrb:dev:delay'; флаги живут только в памяти.
2. Хендлеры (обязательно через createHandlers(store, controls)):
   - в начале каждого: await delay(controls.delayMs);
   - затем consumeFailNetwork → HttpResponse.error(); consumeFail500 → 500 INTERNAL;
   - в POST (и в PATCH, когда он появится в шаге 19): если запрос прошёл
     validateBooking и consumeConflict() === true → store.insert({ date, start,
     end: fromMinutes(toMinutes(start) + 30), title: 'Занято другим пользователем' })
     и 409 CONFLICT с conflictWith = эта бронь.
   - В тестах controls создаются с delayMs 0 (src/test/setup.ts: devControls.setDelay(0)
     и reset() в afterEach).
3. src/dev-panel/DevPanel.tsx — <details> в правом нижнем углу (position: fixed),
   <summary> ru.devPanel.title («Demo controls») + бейдж с количеством активных
   флагов. Внутри <select> задержки, три checkbox с <label>, кнопка «Сбросить данные»
   (bookingStore.reset() + queryClient.invalidateQueries({ queryKey: bookingKeys.all })).
   Состояние через useSyncExternalStore.

Тесты (сначала):
- dev-controls.test.ts: consume-флаг срабатывает ровно один раз; delay сохраняется
  в storage; subscribe уведомляет.
- handlers.test.ts: failNext500 → один ответ 500, следующий 200; failNextNetwork →
  fetch reject; conflictNext + валидный POST → 409 и чужая бронь появилась в store;
  conflictNext + невалидный POST → обычный 400, флаг не израсходован.
- DevPanel.test.tsx: переключение checkbox меняет devControls; бейдж показывает число
  активных флагов; «Сбросить данные» возвращает seed (после изменения store).

Интеграция: DevPanel рендерится в App всегда, включая прод (SPEC §7.4).

Коммит: "feat(dev): add demo controls for latency, errors and conflicts"
```

#### Шаг 18. Обработка 409 в UI

**Контекст.** Ключевое требование ТЗ (правило 8).

```text
Шаг 18/24 — корректная обработка конфликта.

Прочитай SPEC §10 (строка 409), §9.3 (модификатор --conflict), §9.5 ⚠️, §13.2 №3.

Сделай:
1. BookingPanel: в onError мутации, если error instanceof ApiError && error.isConflict:
   - НЕ трогать значения формы;
   - показать role="alert" ru.errors.conflict(conflictWith) — «Это время только что
     заняли: 10:00–10:30 «Занято другим пользователем». Выберите другое время.»
     (без conflictWith — общий текст);
   - передать conflictWith.id наверх (onConflict) → DayGrid получает conflictId →
     модификатор --conflict (видимая рамка + текст «Конфликт» для скринридера);
   - вызвать trigger() формы после обновления данных, чтобы клиентская валидация
     показала OVERLAP (контекст resolver уже содержит новые existing после refetch
     благодаря onSettled-инвалидации).
2. Сброс conflictId и алерта при изменении start или end.
3. Убедись, что select-ы показывают сохранённые значения с пометкой «(недоступно)»
   там, где это применимо (withCurrentValue из шага 14).

Тесты (сначала), booking-page.test.tsx — сценарий SPEC §13.2 №3 полностью:
- devControls.setConflictNext(true) → клик по слоту 13:00 → конец 14:00 → название
  «Важная встреча» → «Забронировать»;
- ожидается: role="alert" содержит «только что заняли» и «13:00–13:30»;
  «Начало» = 13:00, «Окончание» = 14:00, название = «Важная встреча»;
  в сетке появилась бронь «Занято другим пользователем» с пометкой конфликта;
  кнопка «Забронировать» disabled; под «Начало» ошибка пересечения;
- после выбора «Начало» = 14:00 алерт и пометка конфликта исчезают, кнопка enabled
  (если интервал валиден).
Плюс сценарий «две вкладки»: вставить бронь напрямую в store (как будто из другой
вкладки) → отправить пересекающуюся → тот же результат без dev-флага.

Интеграция: полный сценарий правила 8 работает в UI.
Ручная проверка на dev-сервере через Demo controls.

Коммит: "feat: handle 409 conflicts preserving form input and highlighting the clash"
```

---

### Срез F. Редактирование и удаление

#### Шаг 19. PATCH end-to-end на уровне данных

```text
Шаг 19/24 — обновление брони: сервер, API, хук.

Прочитай SPEC §4.2 (PATCH), §3 (R8, R9), §7.5.

Сделай:
1. PATCH /api/bookings/:id в createHandlers:
   delay → флаги ошибок → найти бронь (нет → 404 NOT_FOUND) →
   isBookingLocked → 400 PAST_TIME reason BOOKING_LOCKED →
   тело содержит date → 400 VALIDATION_ERROR field date →
   merged = { ...current, ...patch } → validateBooking(merged, { existing, now, editingId: id })
   → issueToResponse | conflictNext (как в POST) | store.update → 200.
   Вынеси общую логику POST и PATCH (валидация + conflictNext) в функцию,
   без дублирования.
2. bookingsApi.update(id, patch) + useUpdateBooking():
   onSettled — инвалидация bookingKeys.byDate(date). date передаётся в переменных
   мутации: { id, date, patch }.

Тесты (сначала):
- handlers.test.ts: PATCH завтрашней брони на свободное время → 200 и GET отражает
  изменение; PATCH без изменения времени → 200 (R9); PATCH на пересечение с соседней
  → 409 с conflictWith; PATCH неизвестного id → 404; PATCH вчерашней → 400
  BOOKING_LOCKED; PATCH с date → 400; conflictNext работает и для PATCH.
- bookings-api.test.ts: update → Booking; 404 → ApiError isNotFound.
- queries.test.tsx: useUpdateBooking инвалидирует дату.

Интеграция: используется панелью в шаге 20 (один срез).

Коммит: "feat: add PATCH /api/bookings/:id, bookingsApi.update and useUpdateBooking"
```

#### Шаг 20. Режимы панели edit и view

```text
Шаг 20/24 — редактирование и просмотр брони в панели.

Прочитай SPEC §9.5 (таблица режимов), §9.8 (бронь началась), §10 (404 при PATCH,
400 BOOKING_LOCKED).

Сделай:
1. Состояние панели (в App или в хуке usePanelState):
   { mode: 'create' } | { mode: 'edit'; bookingId } | { mode: 'view'; bookingId }.
   DayGrid.onBookingSelect(id): isBookingLocked → view, иначе → edit.
   Временное состояние id из шага 9 удали.
2. Режим edit: заголовок ru.panel.editTitle; форма с defaultValues брони;
   resolver context с editingId; кнопки «Сохранить» (useUpdateBooking),
   «Отмена» (→ create, пустая форма). Клик по свободному слоту в edit меняет start
   (selectStart). DayGrid помечает редактируемую бронь --editing.
   Успех: ru.status.saved, → create, подсветка, фокус на h2.
3. Режим view: заголовок ru.panel.viewTitle; read-only описание (время, название),
   пояснение ru.panel.lockedHint, кнопка «Закрыть» (→ create).
4. Ошибки сохранения:
   - 409 — как в шаге 18 (переиспользуй ту же логику: вынеси обработку в хук
     useMutationErrorHandling или аналог, без копипасты);
   - 404 → алерт ru.errors.deletedWhileEditing, режим → create С ТЕКУЩИМИ значениями
     формы (SPEC §10);
   - 400 BOOKING_LOCKED → алерт ru.errors.bookingLocked, режим → view.
5. useNow: если в edit бронь стала isBookingLocked(now) → view +
   статус ru.panel.becameLocked.

Тесты (сначала), booking-page.test.tsx:
- клик по завтрашней брони → заголовок «Редактирование брони», поля заполнены;
  меняем конец → «Сохранить» → статус «Бронь сохранена», сетка обновлена, режим create;
- клик по вчерашней или идущей брони → режим view, полей ввода нет;
- сценарий §13.2 №4: открыть бронь → удалить её через bookingStore.remove →
  «Сохранить» → алерт «уже удалена», заголовок «Новая бронь», start, end и title
  сохранены;
- «Отмена» → create, пустая форма;
- 409 при PATCH (conflictNext) → значения сохранены, алерт, конфликт подсвечен.

Интеграция: edit и view работают из сетки.

Коммит: "feat: edit upcoming bookings and view locked ones in the side panel"
```

#### Шаг 21. Удаление end-to-end

```text
Шаг 21/24 — удаление брони.

Прочитай SPEC §4.2 (DELETE), §9.6, §10 (404 при DELETE).

Сделай:
1. DELETE /api/bookings/:id: delay → флаги → нет → 404; locked → 400 BOOKING_LOCKED;
   иначе remove → 204.
2. bookingsApi.remove(id) + useDeleteBooking() (переменные { id, date }, onSettled-инвалидация).
3. src/features/bookings/components/DeleteConfirm/DeleteConfirm.tsx: в режиме edit
   кнопка «Удалить» → инлайн-блок ru.deleteConfirm.question(start, end) + «Да, удалить»
   + «Отмена». При открытии фокус на «Отмена». Esc или «Отмена» закрывают блок,
   фокус возвращается на «Удалить». Во время запроса текст ru.deleteConfirm.deleting,
   кнопки disabled.
4. Панель: успех → статус ru.status.deleted, → create, фокус на h2;
   404 → статус (не алерт) ru.status.alreadyDeleted, → create с пустой формой;
   400 BOOKING_LOCKED → как в шаге 20; 500 и сеть → алерт, остаёмся в edit.

Тесты (сначала):
- handlers.test.ts: DELETE → 204, GET без брони; 404; вчерашняя → 400.
- DeleteConfirm.test.tsx: фокус на «Отмена» при открытии; Esc закрывает и возвращает
  фокус; подтверждение вызывает onConfirm.
- booking-page.test.tsx (§13.2 №6): открыть бронь → «Удалить» → «Да, удалить» →
  «Бронь удалена», брони нет в сетке, режим create; DELETE уже удалённой → «Бронь уже
  была удалена».

Интеграция: полный CRUD работает.

Коммит: "feat: delete bookings with inline confirmation"
```

#### Шаг 22. Смена даты при заполненной форме

```text
Шаг 22/24 — поведение формы при смене даты.

Прочитай SPEC §9.5 (раздел «Смена даты»).

Сделай:
1. Центральная функция в App: requestDateChange(nextDate) вместо прямого setDate
   из DateNavigator.
   - create: применить дату; title сохранить; start и end сохранить, если
     validateBooking на новой дате (с данными новой даты, когда они загрузятся)
     не даёт ошибок по времени, иначе очистить. Реализуй через эффект в BookingPanel,
     срабатывающий при смене date и успешной загрузке данных новой даты:
     перевалидировать и очистить невалидные start и end.
   - edit без isDirty → применить дату, режим create с пустой формой.
   - edit с isDirty → не применять, показать UnsavedChangesBanner (role="alert"):
     ru.unsaved.message + «Перейти» (применить, create с пустой формой) и «Остаться»
     (отмена; DateNavigator показывает прежнюю дату).
   - view → применить, create.
2. popstate (кнопки браузера) применяется без подтверждения → create (ограничение
   описано в SPEC; добавь комментарий в коде).
3. isDirty панель получает от формы через колбэк onDirtyChange.

Тесты (сначала), booking-page.test.tsx:
- create: выбран 13:00–14:00 + title → «Следующий день» → title сохранён; start и end
  сохранены, если завтра это время свободно, и очищены, если занято (подбери данные
  через store);
- create на сегодня → «Предыдущий день» → поля disabled, title сохранён;
- edit без изменений → смена даты → режим create;
- edit с изменением → смена даты → баннер; «Остаться» → дата и режим прежние,
  значения на месте; «Перейти» → новая дата, режим create.
- UnsavedChangesBanner.test.tsx: кнопки и роли.

Интеграция: навигация по датам учитывает состояние формы.

Коммит: "feat: carry draft across dates and guard unsaved edits"
```

---

### Срез G. Полировка и сдача

#### Шаг 23. Адаптив, доступность, оставшиеся тесты

```text
Шаг 23/24 — адаптив, a11y и проверка покрытия сценариев.

Прочитай SPEC §11 (чек-лист), §13.2 (сценарии 1–7), §16.

Сделай:
1. Пройди чек-лист SPEC §11 по каждому пункту и исправь найденное. Отчёт оформи
   таблицей «пункт → где реализовано / что исправлено».
2. Вёрстка: 320px без горизонтального скролла (длинные названия, DateNavigator
   переносится, DevPanel не перекрывает кнопку отправки: добавь нижний отступ
   страницы); 768px; 1280px. Touch-цели ≥ 44px.
3. eslint-plugin-jsx-a11y в режиме recommended: 0 ошибок.
4. Сверь booking-page.test.tsx со сценариями SPEC §13.2 №1–7 и допиши недостающие.
5. Добавь a11y-smoke-тест: у каждого интерактивного элемента в App есть доступное имя
   (getAllByRole('button') … toHaveAccessibleName()), у каждого поля есть label.
6. Убери мёртвый код, неиспользуемые экспорты и ключи ru, которые нигде не используются.
   Для поиска неиспользуемых экспортов можно один раз прогнать npx ts-prune или knip,
   не добавляя их в зависимости.

Тесты: перечисленные выше; весь набор зелёный.

Интеграция: без новых модулей, только улучшения.
Ручная проверка: DevTools device toolbar 320/768/1280; прохождение сценария
«создать → конфликт → исправить → сохранить → удалить» только с клавиатуры.

Коммит: "chore: responsive and accessibility pass, complete integration tests"
```

#### Шаг 24. README, экспорт переписки, финальная проверка

```text
Шаг 24/24 — подготовка к сдаче.

Прочитай SPEC §15, §16, §2.

Сделай:
1. README.md (на русском) строго по структуре SPEC §15:
   ссылки на демо и репозиторий (оставь плейсхолдеры, я подставлю);
   запуск и переменные окружения; что сделано; пошаговая инструкция
   «Как проверить конфликт» (Demo controls + две вкладки); архитектура (дерево src
   с одной строкой на папку + правила зависимостей + как переключиться на реальный API);
   допущения и решения (SPEC §2 + retry: false, без оптимистичных апдейтов, ограничение
   popstate); что не сделано и что бы доделала; время — таблица по срезам A–G
   с плейсхолдерами для часов.
2. docs/ai-chat.md — создай файл с заголовком и пометкой, куда я вставлю экспорт
   переписки.
3. Финальная проверка по SPEC §16 (Definition of Done): пройди каждый пункт и отметь
   в отчёте, чем он подтверждён (команда, тест, файл).
4. npm run typecheck && npm run lint && npm test -- --run && npm run build.

Интеграция: репозиторий готов к сдаче.
Напомни мне: запушить, проверить демо на Vercel в режиме инкогнито (seed появляется
при первом входе, Demo controls работают), вставить ссылки и часы в README,
экспортировать переписку в docs/ai-chat.md.

Коммит: "docs: add README with setup, decisions and known limitations"
```

---

## Часть 4. Контрольные точки

| После шага | Что проверить вручную | Почему важно |
|---|---|---|
| 1 | Демо открывается на Vercel | Ранняя проверка деплоя |
| 7 | `npm run preview` и Vercel: GET `/api/bookings` отвечает из MSW | MSW в проде — главный инфраструктурный риск |
| 10 | Скелетон, пустое состояние и ошибка видны глазами | Требование ТЗ про состояния UI |
| 16 | Бронь создаётся и переживает перезагрузку | Минимально жизнеспособный продукт |
| 18 | Конфликт через Demo controls и через две вкладки | Правило 8 — ядро оценки |
| 21 | Полный CRUD | Функциональный объём ТЗ закрыт |
| 23 | Прохождение только с клавиатуры, ширина 320px | Доступность и адаптивность |

**Если время на исходе:** шаги 1–18 обязательны. Затем 19–21 (CRUD). Шаг 22 и часть шага 23 можно урезать, честно описав это в README (шаг 24 обязателен).
