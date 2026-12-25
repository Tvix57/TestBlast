# Core: конвейер хода — фичи

Назначение: фичи хода — законченные части хода. «Решение можно/нельзя» принимает голова режима
до запуска конвейера; фичи меняют модель и дописывают шаги.

## Классы

### BlastFeature
<a id="blast-feature"></a>

**Назначение.** Взрыв: цепочка супер-тайлов, очки, удаление клеток и появление супер-тайла.

**Принцип работы.** Дописывает один шаг `Blast` и меняет модель в том же порядке, что и вид:
цепочка → очки → снятие клеток → спавн супер-тайла → начисление очков.

Поля:

- <a id="blast-feature-_chain"></a>`_chain` — Поле хранит цепочку супер-тайлов. Конструктор пишет туда переданную цепочку или новую `ChainFeature`.

Методы:

- <a id="blast-feature-constructor"></a>`constructor(chain?)` — Метод задаёт цепочку супер-тайлов. По умолчанию фича создаёт `new ChainFeature()`.
- <a id="blast-feature-Apply"></a>`Apply(context, draft)` — Метод считает цепочку, выбирает тип супер-тайла и очки. Он снимает клетки, ставит супер-тайл и дописывает шаг `Blast`.

### ChainFeature
<a id="chain-feature"></a>

**Назначение.** Цепочка супер-тайлов: порядок снятия клеток.

**Принцип работы.** Снятая клетка со супер-тайлом ставит в очередь свою область эффекта, поэтому
цепная реакция считается в одном проходе без рекурсии. `Chain` — только клетки, добавленные
эффектом (вид показывает их отдельно).

Типы:

- <a id="IChainResult"></a>`IChainResult { Ordered, Chain }` — Тип описывает итог цепочки: поле `Ordered` задаёт порядок снятия, поле `Chain` хранит клетки эффектов без заявленных.

Методы:

- <a id="chain-feature-Resolve"></a>`Resolve(context, seeds)` — Метод строит порядок снятия клеток цепочки. Он возвращает `IChainResult`.
- <a id="chain-feature-keyOf"></a>`keyOf(context, cell)` — Внутренний метод возвращает ключ клетки по `Cell.Key`.

### MovesFeature
<a id="moves-feature"></a>

**Назначение.** Списание хода.

**Принцип работы.** Единственное место, где счётчик ходов уменьшается; стоит ли ход — решает
`ITurnDraft.CostsMove` (голова режима).

Методы:

- <a id="moves-feature-Apply"></a>`Apply(context, draft)` — Метод списывает ход через статический метод `MovesFeature.Spend`.
- <a id="moves-feature-Spend"></a>`static Spend(context, costsMove)` — Метод списывает ход, если флаг `costsMove` истинен. Этот путь бустера идёт без взрыва.

### RefillFeature
<a id="refill-feature"></a>

**Назначение.** Падение и дозаполнение в конце хода.

**Принцип работы.** Не решает, был ли ход принят; дописывает шаги `DropTiles` и `Refill` в том
порядке, в котором их проигрывает `BoardController.PlaySteps`.

Методы:

- <a id="refill-feature-Apply"></a>`Apply(context, draft)` — Метод дописывает шаги `DropTiles` и `Refill`. Он берёт их из `Board.DropTiles` и `Board.Refill`.

### ShuffleFeature
<a id="shuffle-feature"></a>

**Назначение.** Перемешивание поля: доступный ход на старте и восстановление хода после хода.

**Принцип работы.** Режим задаёт только правило «есть ли ход» (`IFieldRules`), поэтому попытки и шаг
`Shuffle` собраны здесь и не дублируются в стратегиях.

Поля:

- <a id="shuffle-feature-_rules"></a>`_rules` — Поле хранит правило «есть ли ход» режима. Методы `HasAvailableMove` и `shuffleUntilAvailable` спрашивают его.

Методы:

- <a id="shuffle-feature-constructor"></a>`constructor(rules)` — Метод задаёт правило «есть ли ход» через класс правил `IFieldRules`.
- <a id="shuffle-feature-HasAvailableMove"></a>`HasAvailableMove(context)` — Метод спрашивает правило `IFieldRules`, есть ли на поле доступный ход.
- <a id="shuffle-feature-TryShuffle"></a>`TryShuffle(context, steps)` — Метод перемешивает поле до первого играбельного состояния и дописывает шаг `Shuffle`.
- <a id="shuffle-feature-EnsureStart"></a>`EnsureStart(context)` — Метод перемешивает поле до доступного хода на старте. Вид шагов не получает.
- <a id="shuffle-feature-shuffleUntilAvailable"></a>`shuffleUntilAvailable(context, steps)` — Внутренний метод перемешивает поле и делает не больше `ShuffleAttempts` попыток.

### BoosterFeature
<a id="booster-feature"></a>

**Назначение.** Бустеры хода: парный (обмен двух клеток) и по клетке (область эффекта).

**Принцип работы.** «Голова» решает, что снимается первым и стоит ли ход; очки, цепочки и
дозаполнение ведёт общий конвейер, совпадения даёт `ISwapMatchRule`. Заряд списывается через
`Boosters.TrySpend`.

Поля:

- <a id="booster-feature-_context"></a>`_context` — Поле хранит контекст хода. Методы `usePair`, `canUsePair`, `useCell` и `finish` читают из него доску, инвентарь и хуки.
- <a id="booster-feature-_pipeline"></a>`_pipeline` — Поле хранит конвейер фич. Метод `run` прогоняет через него шаги хода.
- <a id="booster-feature-_rule"></a>`_rule` — Поле хранит правило совпадений режима. Метод `usePair` ищет через него совпадение после обмена, а метод `finish` доигрывает ход.

Методы:

- <a id="booster-feature-constructor"></a>`constructor(context, pipeline, rule)` — Метод запоминает контекст, конвейер и правило совпадений режима.
- <a id="booster-feature-Use"></a>`Use(type, cells)` — Метод применяет бустер к заданным клеткам. Без бустера или клеток он даёт отказ, иначе зовёт `usePair` или `useCell`.
- <a id="booster-feature-usePair"></a>`usePair(booster, cells)` — Внутренний метод применяет парный бустер. Он проверяет пару клеток через `canUsePair` и списывает заряд. Он обменивает клетки и ищет совпадение через `ISwapMatchRule`. Без совпадения метод списывает ход и зовёт `CheckEndGame`. С совпадением метод гонит конвейер и зовёт `finish`.
- <a id="booster-feature-useCell"></a>`useCell(booster, cells)` — Внутренний метод собирает область эффекта через `EffectArea.Collect`. Он гонит конвейер и зовёт `finish`.
- <a id="booster-feature-canUsePair"></a>`canUsePair(cells)` — Внутренний метод проверяет пару клеток. Он требует две разные клетки с тайлами на доске.
- <a id="booster-feature-finish"></a>`finish(steps)` — Внутренний метод завершает ход. Он зовёт `Continue` и `ResolveTurnEnd` и отдаёт `TurnOutcome.Accepted(steps)`.
- <a id="booster-feature-run"></a>`run(steps, primary, groupSize, perTile, spawnCell, costsMove, shape)` — Внутренний метод прогоняет конвейер и дописывает шаги в начатый список.

## Карта файлов

Прямое: `core/turn/features/*.ts`; тесты `game-booster.test.ts`, `game-shuffle.test.ts`,
`game-super-tile.test.ts`, `board-droptiles.test.ts`, `effects.test.ts`.
Косвенное: `core/turn/TurnPipeline.ts`, `core/turn/TurnContext.ts`, `core/SuperTileSpawner.ts`.
