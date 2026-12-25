# Фича: режим Blast («Взрыв тайлов»)

<a id="blast-mode"></a>

Назначение: клик по связной группе одного цвета снимает группу; клик по супер-тайлу — его область
эффекта. Очки, списание хода, падение и рефилл — общий конвейер.

Решения: [MATCH3_PLAN.md](../../MATCH3_PLAN.md) §1, [REFACTOR_PLAN.md](../../REFACTOR_PLAN.md)
(«Устройство»), [MERGE_PLAN.md](../../MERGE_PLAN.md) (бустеры Merge работают «как в blast»).

## Правила

- Клик по обычному тайлу берёт связную группу того же цвета (`BlastFieldRules.FindGroup`);
  группа меньше `MinGroupSize` — отказ (`PlayInvalid`), ход не тратится.
- Клик по супер-тайлу — `EffectArea.Collect` по его эффекту (`superTiles.effects`), очки по
  `scorePerTile` эффекта.
- Совпадение после обмена/парного бустера — связные группы вокруг двух клеток (`GroupSwapRule`).
- Кликабельный супер-тайл = доступный ход (`HasClickableSuper`); иначе группа ≥ `minGroupSize`.

## Классы стратегии (core/blast)

Устройство общих частей — [architecture/core/turn.md](../architecture/core/turn.md) и
[architecture/core/model.md](../architecture/core/model.md).

### BlastTurnResolver
<a id="blast-turn-resolver"></a>

**Назначение.** Стратегия хода blast: «голова» режима и общий конвейер фич.

**Принцип работы.** Правил хода здесь нет: очки, цепочки супер-тайлов, снятие клеток и дозаполнение
живут в фичах, поэтому match-3 переиспользует тот же конвейер. Регистрирует `Click` и `UseBooster`;
перемешивание — через `ShuffleFeature(BlastFieldRules)`.

Поля:

- <a id="blast-turn-resolver-_context"></a>`_context` — Поле хранит контекст хода. Конструктор собирает его из частей `parts`.
- <a id="blast-turn-resolver-_click"></a>`_click` — Поле хранит фичу клика. Обработчик `Click` вызывает её метод `Click`.
- <a id="blast-turn-resolver-_booster"></a>`_booster` — Поле хранит фичу бустера. Обработчик `UseBooster` вызывает её метод `Use`.
- <a id="blast-turn-resolver-_shuffle"></a>`_shuffle` — Поле хранит фичу перемешивания с правилами `BlastFieldRules`.

Методы:

- <a id="blast-turn-resolver-constructor"></a>`constructor(parts)` — Метод собирает контекст, конвейер `TurnPipeline.Default()`, голову и бустеры и регистрирует обработчики.
- <a id="blast-turn-resolver-TryShuffle"></a>`TryShuffle(steps)` — Метод передаёт перемешивание фиче `ShuffleFeature`.
- <a id="blast-turn-resolver-EnsureStart"></a>`EnsureStart()` — Метод передаёт подготовку старта фиче `ShuffleFeature`.
- <a id="blast-turn-resolver-HasAvailableMove"></a>`HasAvailableMove()` — Метод спрашивает о доступном ходе фичу `ShuffleFeature`.

### BlastClickFeature
<a id="blast-click-feature"></a>

**Назначение.** «Голова» blast-клика: какая группа снимается первой.

**Принцип работы.** Клик по обычному тайлу берёт группу того же цвета (`BlastFieldRules.FindGroup`),
клик по супер-тайлу — его область эффекта; очки, ход, падение и рефилл выполняет общий конвейер.

Поля:

- <a id="blast-click-feature-_context"></a>`_context` — Поле хранит контекст хода. Метод `Click` читает из него доску, правила и хуки.
- <a id="blast-click-feature-_pipeline"></a>`_pipeline` — Поле хранит конвейер фич. Метод `Click` прогоняет через него шаги хода.

Методы:

- <a id="blast-click-feature-constructor"></a>`constructor(context, pipeline)` — Метод запоминает контекст хода и конвейер фич.
- <a id="blast-click-feature-Click"></a>`Click(cell)` — Метод строит `ITurnDraft` с группой или областью и очками и прогоняет конвейер. Группа меньше `MinGroupSize` даёт отказ.

### BlastFieldRules
<a id="blast-field-rules"></a>

**Назначение.** Правила blast: связные группы одного цвета и кликабельные супер-тайлы.

**Принцип работы.** Поле и физика — в `Board`, здесь только поиск совпадений режима, поэтому правка
blast не задевает match-3.

Методы:

- <a id="blast-field-rules-FindGroup"></a>`FindGroup(board, row, col)` — Метод находит связную группу того же цвета заливкой по ортогональным соседям.
- <a id="blast-field-rules-HasAvailableMove"></a>`HasAvailableMove(board, minGroupSize)` — Метод отвечает, есть ли готовая группа нужного размера или кликабельный супер-тайл.
- <a id="blast-field-rules-HasClickableSuper"></a>`HasClickableSuper(board)` — Метод отвечает, есть ли на доске кликабельный супер-тайл.
- <a id="blast-field-rules-HasGroup"></a>`HasGroup(board, minGroupSize)` — Внутренний метод отвечает, есть ли группа нужного размера.
- <a id="blast-field-rules-pushNeighbour"></a>`pushNeighbour(board, queue, visited, row, col)` — Внутренний метод ставит соседа в очередь заливки.

### GroupSwapRule
<a id="group-swap-rule"></a>

**Назначение.** Совпадения blast после обмена (парный бустер/свайп).

**Принцип работы.** Связные группы того же цвета вокруг двух клеток; каскада нет — `Continue`
наследуется пустым из `SwapMatchRuleBase`. Реализует `ISwapMatchRule`, чтобы общий `turn` не зависел
от режима.

Поля:

- <a id="group-swap-rule-_context"></a>`_context` — Поле хранит контекст хода. Метод `Collect` читает из него доску.

Методы:

- <a id="group-swap-rule-constructor"></a>`constructor(context)` — Метод запоминает контекст хода для правил совпадений.
- <a id="group-swap-rule-Collect"></a>`Collect(first, second)` — Метод сливает группы обеих клеток через `MatchGroups.Merge` в `IMatchResult`.
- <a id="group-swap-rule-collectGroups"></a>`collectGroups(first, second)` — Внутренний метод собирает группы двух клеток обмена.
- <a id="group-swap-rule-groupAt"></a>`groupAt(cell)` — Внутренний метод возвращает группу клетки, если она доросла до минимума.
- <a id="group-swap-rule-contains"></a>`contains(group, cell)` — Внутренний метод отвечает, входит ли клетка в группу.

## Карта файлов

Прямое: `core/blast/*`; тесты `game-blast.test.ts`, `blast-field-rules.test.ts`,
`group-swap-rule.test.ts`.
Косвенное: `core/turn/*` (конвейер), `game/GameController.ts` (клик), конфиг `game-config.json`
(`board.minGroupSize`, `score`).
