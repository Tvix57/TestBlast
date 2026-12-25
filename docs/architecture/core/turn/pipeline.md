# Core: конвейер хода — конвейер и контекст

Назначение: порядок применения фич, неподвижный контекст хода и типы шагов/итогов.

## Классы и типы

### TurnPipeline
<a id="turn-pipeline"></a>

**Назначение.** Конвейер хода: набор фич в порядке применения и общий список шагов.

**Принцип работы.** «Голова» лишь описывает замысел (`ITurnDraft`), поэтому очки, ход, цепочки,
падение и дозаполнение не размазаны по стратегиям режимов.

Поля:

- <a id="turn-pipeline-_features"></a>`_features` — Поле хранит фичи хода в порядке применения. Метод `Run` вызывает их по очереди.

Методы:

- <a id="turn-pipeline-constructor"></a>`constructor(features)` — Метод запоминает фичи хода в порядке их применения.
- <a id="turn-pipeline-Default"></a>`static Default()` — Метод создаёт стандартный конвейер из `BlastFeature`, `MovesFeature` и `RefillFeature`.
- <a id="turn-pipeline-Run"></a>`Run(context, draft)` — Метод применяет все фичи по очереди и возвращает `draft.Steps`.

### TurnContext
<a id="turn-context"></a>

**Назначение.** Контекст хода: неподвижный набор частей сессии, который получают фичи.

**Принцип работы.** Собирается один раз при создании стратегии; сам ход живёт в `ITurnDraft`,
поэтому контекст не меняется от хода к ходу. `Spawner` создаётся здесь.

Типы:

- <a id="ITurnSetupParts"></a>`ITurnSetupParts` — Тип описывает части хода, готовые в сборке конвейера.
- <a id="ITurnContextParts"></a>`ITurnContextParts` — Тип описывает полный набор частей контекста и добавляет порт `Hooks`.

Поля:

- <a id="turn-context-Board"></a>`Board` — Поле хранит доску сессии. Фичи читают по ней клетки и тайлы.
- <a id="turn-context-TurnRules"></a>`TurnRules` — Поле хранит правила хода: правила счёта, минимальную группу и попытки перемешивания.
- <a id="turn-context-Rules"></a>`Rules` — Поле хранит каталог бустеров и супер-тайлов.
- <a id="turn-context-Score"></a>`Score` — Поле хранит счётчик очков. Фичи прибавляют через него очки.
- <a id="turn-context-Moves"></a>`Moves` — Поле хранит счётчик ходов. Фичи списывают через него ход и читают число сделанных ходов.
- <a id="turn-context-Boosters"></a>`Boosters` — Поле хранит инвентарь бустеров. Фича бустера списывает через него заряд.
- <a id="turn-context-Hooks"></a>`Hooks` — Поле хранит порт хуков сессии. Фичи сообщают через него о конце хода и проверяют конец матча.
- <a id="turn-context-Spawner"></a>`Spawner` — Поле хранит спавнер супер-тайлов. Конструктор передаёт ему доску, каталог и `Random` из частей хода.

Члены:

- <a id="turn-context-constructor"></a>`constructor(parts)` — Метод раскладывает части сессии по полям контекста.
- <a id="turn-context-MinGroupSize"></a>`MinGroupSize` — Поле хранит минимальный размер группы из правил хода.

### TurnOutcome
<a id="turn-outcome"></a>

**Назначение.** Итог хода для вида: принят ли ход и какие шаги проигрывать.

**Принцип работы.** Головы режима возвращают только эти два исхода, поэтому отказ везде выглядит
одинаково (замороженный `REJECTED_OUTCOME` без шагов).

Методы:

- <a id="turn-outcome-Accepted"></a>`static Accepted(steps)` — Метод создаёт принятый итог хода с переданными шагами.
- <a id="turn-outcome-Rejected"></a>`static Rejected()` — Метод возвращает общий пустой итог отказа `REJECTED_OUTCOME`.

### TurnStepType
<a id="turn-step-type"></a>

**Назначение.** Дискриминатор шага хода.

Типы:

- <a id="TurnStepType"></a>`enum TurnStepType { Blast, DropTiles, Refill, Shuffle, Swap }` — Тип перечисляет виды шагов хода: взрыв, падение, дозаполнение, перемешивание и обмен.

### TurnResult
<a id="turn-result"></a>

**Назначение.** Типы шагов хода и итог для вида.

Типы:

- <a id="ISuperSpawn"></a>`ISuperSpawn { Cell, Tile, Type }` — Тип описывает новый супер-тайл: клетку, тайл и тип.
- <a id="IBlastStep"></a>`IBlastStep { Type, Primary, Chain, Points, Spawned }` — Тип описывает шаг взрыва: заявленные клетки, клетки цепочки, очки и новый супер-тайл.
- <a id="IDropTilesStep"></a>`IDropTilesStep { Type, Moves }` — Тип описывает шаг падения: список перемещений `ITileMove`.
- <a id="IRefillStep"></a>`IRefillStep { Type, Spawns }` — Тип описывает шаг дозаполнения: список новых тайлов `ITileSpawn`.
- <a id="IShuffleStep"></a>`IShuffleStep { Type, Placements }` — Тип описывает шаг перемешивания: новое положение тайлов `ITilePlacement`.
- <a id="ISwapStep"></a>`ISwapStep { Type, First, Second }` — Тип описывает шаг обмена: две обменянные клетки.
- <a id="ITurnStep"></a>`type ITurnStep` — Тип объединяет все виды шагов хода в один псевдоним.
- <a id="ITurnOutcome"></a>`ITurnOutcome { Steps, Accepted }` — Тип описывает итог хода: шаги и признак принятия.
- <a id="ITurnResult"></a>`ITurnResult extends ITurnOutcome { Score, MovesLeft, TimeLeft, Result }` — Тип расширяет итог хода очками, остатком ходов, временем и исходом.

### TurnFeature
<a id="turn-feature"></a>

**Назначение.** Замысел хода и фича хода.

Типы:

- <a id="ITurnDraft"></a>`ITurnDraft { Primary, GroupSize, PerTile, SpawnCell, Shape?, CostsMove, Steps }` — Тип описывает
  замысел хода: что снимается первым, по какой цене считаются очки и куда может встать супер-тайл.
  Поле `Shape` задаёт форму совпадения, от неё зависит правило супер-тайла: линия, пересечение или
  группа. Поле `CostsMove` решает «голова» режима, а списывает ход `MovesFeature`. Поле `Steps`
  хранит общий список шагов.
- <a id="ITurnFeature"></a>`ITurnFeature { Apply(context, draft) }` — Тип описывает одну законченную часть хода. Метод `Apply`
  меняет модель и дописывает свои шаги.

## Карта файлов

Прямое: `core/turn/TurnPipeline.ts`, `TurnContext.ts`, `TurnOutcome.ts`, `TurnStepType.ts`,
`TurnResult.d.ts`, `TurnFeature.d.ts`.
Косвенное: `core/turn/features/*`, `core/blast/*`, `core/match3/*`, `game/controllers/steps/*`.
