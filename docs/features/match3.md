# Фича: режим Match-3

<a id="match3-mode"></a>

Назначение: свайп (или два клика) обменивает соседние тайлы; если образуется линия — она снимается,
далее каскад (линии после падения/рефилла). Обмен без линии отклоняется.

Решения: [MATCH3_PLAN.md](../../MATCH3_PLAN.md) §1–3 (полный план и риски).

## Правила

- Действия: `Swap` и `UseBooster`; клик в match-3 не регистрируется (словарь режима).
- Обмен только ортогональных соседей с тайлами (`Cell.IsNeighbor` + играбельность).
- После обмена `Match3Cascade.Collect` ищет линии, задевающие клетки обмена; пусто — откат обмена,
  отказ, ход не тратится.
- Каскад `Match3Cascade.Continue` повторяет «линии → взрыв → падение/рефилл» до `MAX_STEPS = 50`.
- Стартовое поле без готовых линий и с возможным обменом (`Match3StartBoard.Ensure`).
- Супер-тайлы учитывают форму (`SpawnShape`): линия из 4 → бласт по направлению, пересечение → бомба.

## Классы стратегии (core/match3)

Общее устройство — [architecture/core/turn.md](../architecture/core/turn.md).

### Match3TurnResolver
<a id="match3-turn-resolver"></a>

**Назначение.** Стратегия хода match-3: свайп двух соседних тайлов и бустеры.

**Принцип работы.** Клик не регистрируется (словарь `CreateMatch3` его не объявляет). Каскад общий
для свайпа и бустеров; перемешивание — через `ShuffleFeature(Match3FieldRules)`.

Поля:

- <a id="match3-turn-resolver-_context"></a>`_context` — Поле хранит контекст хода. Конструктор собирает его из частей `parts`.
- <a id="match3-turn-resolver-_swap"></a>`_swap` — Поле хранит голову хода: обмен соседних тайлов.
- <a id="match3-turn-resolver-_booster"></a>`_booster` — Поле хранит фичу бустера. Обработчик `UseBooster` вызывает её метод `Use`.
- <a id="match3-turn-resolver-_cascade"></a>`_cascade` — Поле хранит каскад линий. Свайп и бустеры передают ему совпадения.
- <a id="match3-turn-resolver-_start"></a>`_start` — Поле хранит подготовку стартового поля. Метод `EnsureStart` вызывает её метод `Ensure`.
- <a id="match3-turn-resolver-_shuffle"></a>`_shuffle` — Поле хранит фичу перемешивания с правилами `Match3FieldRules`.

Методы:

- <a id="match3-turn-resolver-constructor"></a>`constructor(parts)` — Метод собирает контекст, конвейер, каскад, стартовое поле, голову и бустеры и регистрирует обработчики.
- <a id="match3-turn-resolver-TryShuffle"></a>`TryShuffle(steps)` — Метод перемешивает поле и запускает каскад: перестановка может собрать линии.
- <a id="match3-turn-resolver-EnsureStart"></a>`EnsureStart()` — Метод готовит стартовое поле без линий и с возможным обменом.
- <a id="match3-turn-resolver-HasAvailableMove"></a>`HasAvailableMove()` — Метод спрашивает о доступном ходе фичу `ShuffleFeature`.

### Match3SwapFeature
<a id="match3-swap-feature"></a>

**Назначение.** «Голова» хода match-3: обмен двух соседних тайлов.

**Принцип работы.** Невалидный обмен отклоняется: поле возвращается, ход не тратится, вид показывает
отказ.

Поля:

- <a id="match3-swap-feature-_context"></a>`_context` — Поле хранит контекст хода. Метод `Swap` берёт из него доску и хуки.
- <a id="match3-swap-feature-_cascade"></a>`_cascade` — Поле хранит каскад линий. Метод `Swap` ищет через него совпадения и запускает их.

Методы:

- <a id="match3-swap-feature-constructor"></a>`constructor(context, cascade)` — Метод запоминает контекст хода и каскад режима.
- <a id="match3-swap-feature-Swap"></a>`Swap(first, second)` — Метод обменивает клетки и ищет линии через каскад. Без линий метод откатывает обмен и даёт отказ, иначе пишет шаг `Swap` и запускает каскад.
- <a id="match3-swap-feature-isSwappable"></a>`isSwappable(first, second)` — Внутренний метод проверяет, что клетки соседние и с тайлами.
- <a id="match3-swap-feature-hasTile"></a>`hasTile(cell)` — Внутренний метод отвечает, есть ли тайл в клетке.

### Match3Cascade
<a id="match3-cascade"></a>

**Назначение.** Каскад match-3: линии после обмена и повторные линии после падения/рефилла.

**Принцип работы.** Очки, цепочки и рефилл не дублируются: каждую итерацию ведёт общий
`TurnPipeline`. `MAX_STEPS = 50` — защита от бесконечного каскада.

Константы:

- <a id="match3-cascade-MAX_STEPS"></a>`MAX_STEPS = 50` — Константа задаёт предел шагов каскада. Метод `Continue` останавливается на этом числе.

Поля:

- <a id="match3-cascade-_context"></a>`_context` — Поле хранит контекст хода. Методы `Collect` и `apply` читают из него доску, правила и хуки.
- <a id="match3-cascade-_pipeline"></a>`_pipeline` — Поле хранит общий конвейер фич. Метод `apply` прогоняет через него взрыв линий.

Методы:

- <a id="match3-cascade-constructor"></a>`constructor(context, pipeline)` — Метод запоминает контекст хода и общий конвейер фич.
- <a id="match3-cascade-Collect"></a>`Collect(first, second)` — Метод находит линии, которые задевают клетки обмена.
- <a id="match3-cascade-Run"></a>`Run(steps, matched, costsMove)` — Метод делает первый взрыв линий и запускает `Continue`.
- <a id="match3-cascade-Continue"></a>`Continue(steps)` — Метод взрывает линии, пока поле их даёт, но не больше `MAX_STEPS` шагов.
- <a id="match3-cascade-Merge"></a>`static Merge(runs, columns, preferred?)` — Метод объединяет линии в одно совпадение. Форма задаёт правило супер-тайла.
- <a id="match3-cascade-apply"></a>`apply(steps, matched, costsMove)` — Внутренний метод делает один взрыв каскада.

### Match3FieldRules
<a id="match3-field-rules"></a>

**Назначение.** Правила match-3: линии подряд идущих тайлов и обмен, который такую линию собирает.

**Принцип работы.** Поле и физика — в `Board`, здесь только поиск совпадений режима.

Методы:

- <a id="match3-field-rules-FindRuns"></a>`FindRuns(board, minSize)` — Метод находит линии длиной от `minSize`: сначала строки, затем столбцы.
- <a id="match3-field-rules-WouldFormRun"></a>`WouldFormRun(board, row, col, type, minSize)` — Метод отвечает, образовал бы тайл `type` в пустой клетке линию.
- <a id="match3-field-rules-HasPossibleSwap"></a>`HasPossibleSwap(board, minSize)` — Метод отвечает, есть ли обмен, который даёт линию.
- <a id="match3-field-rules-HasAvailableMove"></a>`HasAvailableMove(board, minGroupSize)` — Метод отвечает, есть ли ход по контракту `IFieldRules`: ходом служит возможный обмен.
- <a id="match3-field-rules-FindPossibleSwap"></a>`FindPossibleSwap(board, minSize)` — Внутренний метод находит первый обмен, который даёт линию.
- <a id="match3-field-rules-rowLine"></a>`rowLine(board, row)` — Внутренний метод собирает список клеток строки.
- <a id="match3-field-rules-columnLine"></a>`columnLine(board, col)` — Внутренний метод собирает список клеток столбца.
- <a id="match3-field-rules-normalizeRunSize"></a>`normalizeRunSize(minSize)` — Внутренний метод поднимает размер линии до минимума в 2 клетки.
- <a id="match3-field-rules-matchableTile"></a>`matchableTile(cell)` — Внутренний метод проверяет, что в клетке обычный тайл.
- <a id="match3-field-rules-scanLine"></a>`scanLine(runs, minSize, line)` — Внутренний метод разбивает линию на отрезки одинаковых тайлов.
- <a id="match3-field-rules-pushRun"></a>`pushRun(runs, run, minSize)` — Внутренний метод добавляет в список отрезок не короче `minSize`.
- <a id="match3-field-rules-countRun"></a>`countRun(board, row, col, rowStep, colStep, type)` — Внутренний метод считает, сколько тайлов идут подряд.
- <a id="match3-field-rules-sameTypeAt"></a>`sameTypeAt(board, row, col, type)` — Внутренний метод проверяет, что в клетке тайл того же типа.
- <a id="match3-field-rules-hasRunThrough"></a>`hasRunThrough(board, row, col, minSize)` — Внутренний метод отвечает, проходит ли линия через клетку.
- <a id="match3-field-rules-swapGivesMatch"></a>`swapGivesMatch(board, rowA, colA, rowB, colB, minSize)` — Внутренний метод делает пробный обмен и ищет линию.

### Match3StartBoard
<a id="match3-start-board"></a>

**Назначение.** Стартовое поле match-3: без готовых линий и хотя бы с одним возможным обменом.

**Принцип работы.** Цвет клетки перебирается, пока не соберёт линию; нет обменов — поле
перезаполняется. Вырожденная палитра: после `MAX_TILE_TRIES` попыток `pickTile` оставляет
последний цвет. Генератор общий на сессию — старт детерминирован сидом.

Константы:

- <a id="match3-start-board-MAX_TILE_TRIES"></a>`MAX_TILE_TRIES = 24` — Константа задаёт число попыток подобрать цвет клетки. После них метод `pickTile` оставляет последний цвет.
- <a id="match3-start-board-MAX_BOARDS"></a>`MAX_BOARDS = 50` — Константа задаёт число перезаполнений поля. Метод `Ensure` останавливается на этом числе.

Поля:

- <a id="match3-start-board-_context"></a>`_context` — Поле хранит контекст хода. Методы `Ensure` и `pickTile` читают из него доску и правила.

Методы:

- <a id="match3-start-board-constructor"></a>`constructor(context)` — Метод запоминает контекст хода для сборки стартового поля.
- <a id="match3-start-board-Ensure"></a>`Ensure()` — Метод перезаполняет поле до `MAX_BOARDS` раз, пока не найдёт возможный обмен.
- <a id="match3-start-board-fill"></a>`fill(board)` — Внутренний метод заполняет поле тайлами без линий.
- <a id="match3-start-board-pickTile"></a>`pickTile(board, row, col)` — Внутренний метод подбирает цвет клетки без линии.

## Карта файлов

Прямое: `core/match3/*`; тесты `match3-turn.test.ts`, `match3-field-rules.test.ts`,
`match3-super-tile.test.ts`, `match3-booster.test.ts`.
Косвенное: `core/turn/*`, `game/GameController.ts` (свайп/clickSwap), `game/tile/TileSwipe.ts`,
конфиг `game-config.json`.
