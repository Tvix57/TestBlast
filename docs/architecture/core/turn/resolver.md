# Core: конвейер хода — резолвер

Назначение: стратегия хода режима — единственное место, где живёт алгоритм одного хода. Отказ
режима выражается отсутствием обработчика, а не кодом.

## Классы и интерфейсы

### TurnResolver
<a id="turn-resolver"></a>

**Назначение.** Стратегия хода режима: единственное место, где живёт алгоритм одного хода.

**Принцип работы.** База — реестр обработчиков, наполняемый режимом через `Register`; `Register`
принимает только типы из словаря `Interactions`, поэтому словарь и код стратегии не расходятся.
Отказ режима выражается отсутствием обработчика, а не кодом.

Типы:

- <a id="ITurnResolverSetupParts"></a>`ITurnResolverSetupParts` — Тип описывает части хода, известные сборке.
  Поле `Interactions` задаёт словарь взаимодействий режима: обработчик для отсутствующего типа не регистрируется.
- <a id="ITurnResolverParts"></a>`ITurnResolverParts` — Тип описывает полный набор частей хода и добавляет порт `Hooks`.
- <a id="ITurnIntentHandler"></a>`ITurnIntentHandler { (intent) => ITurnOutcome }` — Тип задаёт сигнатуру обработчика намерения. Обработчик принимает намерение и возвращает итог хода.
- <a id="ITurnResolver"></a>`ITurnResolver { Execute, EnsureStart, HasAvailableMove, TryShuffle }` — Интерфейс задаёт стратегию хода. Метод `Execute` выполняет ход, `EnsureStart` готовит старт поля, `HasAvailableMove` и `TryShuffle` управляют перемешиванием.
- <a id="ITurnResolverFactory"></a>`ITurnResolverFactory { CreateResolver(hooks) }` — Интерфейс задаёт фабрику стратегии хода. Метод `CreateResolver` создаёт стратегию с портом `Hooks`.

Поля:

- <a id="turn-resolver-_allowed"></a>`_allowed` — Поле хранит словарь взаимодействий режима. Метод `Register` не выходит за его пределы.
- <a id="turn-resolver-_handlers"></a>`_handlers` — Поле хранит обработчики по типу взаимодействия. Метод `Execute` берёт обработчик из этой карты.

Методы (`abstract class TurnResolver`):

- <a id="turn-resolver-constructor"></a>`constructor(interactions?)` — Метод копирует словарь взаимодействий режима для реестра обработчиков.
- <a id="turn-resolver-Register"></a>`Register(type, handler)` — Метод регистрирует обработчик намерения. Тип вне словаря режима метод игнорирует.
- <a id="turn-resolver-Execute"></a>`Execute(intent)` — Метод передаёт намерение обработчику своего типа. Пустой реестр или пустые клетки дают `REJECTED_OUTCOME`.
- <a id="turn-resolver-HasAvailableMove"></a>`HasAvailableMove()` — Метод возвращает `true` по умолчанию: режиму не нужно перемешивание.
- <a id="turn-resolver-TryShuffle"></a>`TryShuffle(steps)` — Метод возвращает `false` по умолчанию и не перемешивает поле.
- <a id="turn-resolver-EnsureStart"></a>`EnsureStart()` — Метод ничего не делает по умолчанию: старт поля режиму не нужен.

## Карта файлов

Прямое: `core/turn/TurnResolver.ts`; тест `game-session-processors.test.ts`.
Косвенное: `core/blast/BlastTurnResolver.ts`, `core/match3/Match3TurnResolver.ts`,
`core/GameSession.ts`, `core/GameSessionBuilder.ts`.
