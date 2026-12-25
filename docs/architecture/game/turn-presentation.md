# Game: проигрывание шагов хода

Назначение: отыгрывание готовых шагов модели (`ITurnStep[]`) на видах доски. `BoardController.PlaySteps`
идёт по шагам и для каждого резолвит презентер из реестра.

## Классы и интерфейсы

### ITurnStepPresenter
<a id="turn-step-presenter"></a>

**Назначение.** Презентер шага: отыгрывает готовый шаг модели на видах доски.

Типы:

- <a id="IStepsAnimationConfig"></a>`IStepsAnimationConfig { tiles, blast }` — Интерфейс задаёт секции оформления шагов: тайлы и взрыв.
- <a id="IStepScene"></a>`IStepScene { Tiles, Animation, Epoch }` — Интерфейс задаёт то, что презентеру нужно от доски.
  Поле `Epoch` хранит метку эпохи действий: после смены метки шаг отменён и не трогает виды.
- <a id="ITurnStepPresenter"></a>`ITurnStepPresenter { Present(step, scene): Promise<void> }` — Интерфейс задаёт презентер шага. Метод `Present` отыгрывает шаг на видах доски.

### StepScene
<a id="step-scene"></a>

**Назначение.** Сцена шага: её держит `BoardController`, презентеры получают её в `Present`.

**Принцип работы.** Делит `ActionEpoch` с `BoardActivityMachine` — шкала у доски одна. Секции оформления
шагов (`tiles`/`blast`) приходят из общей сцены доски, которую собирает `BoardController`.

Поля:

- <a id="step-scene-Tiles"></a>`Tiles` — Поле хранит виды тайлов доски. Презентеры двигают и снимают через него тайлы.
- <a id="step-scene-Animation"></a>`Animation` — Поле хранит секции оформления шагов: тайлы и взрыв.
- <a id="step-scene-_epoch"></a>`_epoch` — Поле хранит метку эпохи действий. Методы `Epoch`, `Begin` и `IsCurrent` работают через неё.

Методы:

- <a id="step-scene-constructor"></a>`constructor(tiles, animation, epoch?)` — Метод запоминает виды тайлов, оформление и эпоху действий.
- <a id="step-scene-Epoch"></a>`Epoch` — Метод возвращает текущую метку эпохи действий.
- <a id="step-scene-Begin"></a>`Begin()` — Метод начинает новую эпоху и отменяет цепочки прежней эпохи.
- <a id="step-scene-IsCurrent"></a>`IsCurrent(token)` — Метод отвечает, актуальна ли ещё эта метка эпохи.

### StepPresenterRegistry
<a id="step-presenter-registry"></a>

**Назначение.** Реестр презентеров: тип шага → презентер.

Поля:

- <a id="step-presenter-registry-_presenters"></a>`_presenters` — Поле хранит презентеры по типу шага. Метод `Register` пишет в эту карту, а `Resolve` читает из неё.

Методы:

- <a id="step-presenter-registry-Default"></a>`static Default()` — Метод создаёт реестр со всеми пятью шагами хода.
- <a id="step-presenter-registry-Register"></a>`Register(type, presenter)` — Метод добавляет или заменяет презентер. Он возвращает реестр для цепочки вызовов.
- <a id="step-presenter-registry-Resolve"></a>`Resolve(type)` — Метод возвращает презентер по типу шага или `null`.

### Презентеры шагов
<a id="step-presenters"></a>

**Назначение.** Отыгрывание каждого шага модели на видах.

| Шаг | Презентер | Что делает |
| --- | --- | --- |
| `Blast` | `BlastStepPresenter` | проигрывает волну `Primary` и цепочку, затем спавн супер-тайла |
| `DropTiles` | `DropTilesStepPresenter` | двигает вид тайла на клетку из модели |
| `Refill` | `RefillStepPresenter` | создаёт вид тайла и проигрывает падение с верхней строки |
| `Shuffle` | `ShuffleStepPresenter` | переводит виды тайлов на новые клетки |
| `Swap` | `SwapStepPresenter` | меняет два вида тайлов клетками навстречу |

Методы презентеров:

- <a id="blast-step-presenter-Present"></a>`BlastStepPresenter.Present(step, scene)` — Метод проигрывает волну и цепочку, затем спавн супер-тайла.
- <a id="blast-step-presenter-blastCells"></a>`BlastStepPresenter.blastCells(scene, cells, startDelay, token)` — Внутренний метод проигрывает взрыв клеток волны.
- <a id="blast-step-presenter-spawnSuper"></a>`BlastStepPresenter.spawnSuper(scene, spawn)` — Внутренний метод проигрывает спавн супер-тайла.
- <a id="drop-tiles-step-presenter-Present"></a>`DropTilesStepPresenter.Present(step, scene)` — Метод двигает вид тайла на клетку из модели.
- <a id="refill-step-presenter-Present"></a>`RefillStepPresenter.Present(step, scene)` — Метод создаёт вид тайла и проигрывает его падение.
- <a id="shuffle-step-presenter-Present"></a>`ShuffleStepPresenter.Present(step, scene)` — Метод переводит виды тайлов на новые клетки.
- <a id="swap-step-presenter-Present"></a>`SwapStepPresenter.Present(step, scene)` — Метод меняет два вида тайлов клетками навстречу.

## Карта файлов

Прямое: `game/controllers/steps/*`; тесты `step-presenters/step-presenter-registry.test.ts`,
`board-step-presenters.test.ts`.
Косвенное: `game/controllers/BoardController.ts`, `game/controllers/TileStage.ts`,
`game/TileView.ts`, `core/turn/TurnResult.d.ts`.
