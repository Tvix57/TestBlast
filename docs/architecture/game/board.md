# Game: доска

Назначение: сборка и отображение поля, проигрывание шагов хода, блокировка ввода во время анимаций.

## Классы

### BoardView
<a id="board-view"></a>

**Назначение.** Cocos-реализация доски: `cc.Component implements IBoardView, IBoardStage`.

**Принцип работы.** Сам служит сценой (`IBoardStage`), а оркестрацию делегирует внутреннему `BoardController`. События тайлов
(`CLICK`/`SWIPE`) переводятся в вызовы контроллера. Каналы кликов и свайпов держит доска
(`AddHandler`/`AddSwipeHandler`), а не поле-колбэк в тайле; свайп — отдельный канал под жест обмена.

Типы:

- <a id="IBoardView"></a>`IBoardView` — Интерфейс задаёт вид доски для контроллера игры: инициализацию, каналы событий, шаги хода и блокировку ввода.
- <a id="IBoardStage"></a>`IBoardStage` — Интерфейс задаёт сцену доски: она создаёт и возвращает `TileView` через пул узлов, отдаёт размер зоны `GetGridSize` и пишет ошибку `ReportError`.

Поля:

- <a id="board-view-boardNode"></a>`boardNode` — Поле хранит узел поля из префаба. Метод `Init` требует отдельную ноду, а не саму зону.
- <a id="board-view-tilePrefab"></a>`tilePrefab` — Поле хранит префаб тайла. Метод `CreateTileView` создаёт из него узел, когда пул пуст.
- <a id="board-view-_controller"></a>`_controller` — Поле хранит контроллер доски. Метод `Init` создаёт его для переданной доски.
- <a id="board-view-_pool"></a>`_pool` — Поле хранит пул узлов тайлов. Вид берёт из него узлы и возвращает их обратно.
- <a id="board-view-_resizeScheduled"></a>`_resizeScheduled` — Поле хранит признак запланированного пересчёта раскладки.
- <a id="board-view-_onResizeFrame"></a>`_onResizeFrame` — Поле хранит обработчик кадра. Он снимает признак пересчёта и пересчитывает раскладку.

Методы:

- <a id="board-view-onLoad"></a>`onLoad()` — Метод подписывает узел и `boardNode` на событие `SIZE_CHANGED`.
- <a id="board-view-onEnable"></a>`onEnable()` — Метод пересчитывает раскладку поля при включении вида.
- <a id="board-view-onDestroy"></a>`onDestroy()` — Метод снимает подписки и очищает пул узлов тайлов.
- <a id="board-view-Init"></a>`Init(board, animation)` — Метод создаёт `BoardController`. Он проверяет, что `boardNode` — отдельная нода.
- <a id="board-view-AddHandler"></a>`AddHandler(handler)` — Метод добавляет обработчик в канал кликов доски.
- <a id="board-view-RemoveHandler"></a>`RemoveHandler(handler)` — Метод убирает обработчик из канала кликов доски.
- <a id="board-view-AddSwipeHandler"></a>`AddSwipeHandler(handler)` — Метод добавляет обработчик в канал свайпов доски.
- <a id="board-view-RemoveSwipeHandler"></a>`RemoveSwipeHandler(handler)` — Метод убирает обработчик из канала свайпов доски.
- <a id="board-view-SetSelected"></a>`SetSelected(cell)` — Метод подсвечивает выбранную клетку на доске.
- <a id="board-view-Lock"></a>`Lock()` — Метод блокирует ввод доски на время анимаций.
- <a id="board-view-Unlock"></a>`Unlock()` — Метод снимает блокировку ввода доски.
- <a id="board-view-Build"></a>`Build()` — Метод собирает поле и расставляет виды тайлов.
- <a id="board-view-PlaySteps"></a>`PlaySteps(steps)` — Метод проигрывает шаги хода через контроллер доски.
- <a id="board-view-PlayInvalid"></a>`PlayInvalid(cell)` — Метод проигрывает отказ хода для клетки.
- <a id="board-view-CreateTileView"></a>`CreateTileView()` — Метод берёт узел тайла из пула по контракту `IBoardStage`.
- <a id="board-view-ReleaseTileView"></a>`ReleaseTileView(view)` — Метод возвращает узел тайла в пул.
- <a id="board-view-ClearTiles"></a>`ClearTiles()` — Метод убирает виды тайлов с доски.
- <a id="board-view-GetGridSize"></a>`GetGridSize()` — Метод возвращает размер зоны поля для раскладки.
- <a id="board-view-ReportError"></a>`ReportError(message)` — Метод пишет сообщение об ошибке через `cc.error`.
- <a id="board-view-onTileClick"></a>`onTileClick(cell)` — Внутренний метод передаёт клик по клетке контроллеру доски.
- <a id="board-view-onTileSwipe"></a>`onTileSwipe(cell, direction)` — Внутренний метод передаёт свайп по клетке контроллеру доски.
- <a id="board-view-refreshLayout"></a>`refreshLayout()` — Внутренний метод пересчитывает раскладку поля.
- <a id="board-view-onZoneResized"></a>`onZoneResized()` — Внутренний метод запускает отложенный пересчёт раскладки.
- <a id="board-view-disposeController"></a>`disposeController()` — Внутренний метод снимает контроллер доски и его подписки.

### TileView
<a id="tile-view"></a>

**Назначение.** Вид тайла: `cc.Component`, фасад над `TileBody` (кадр/размер) и `TileAnimator`
(кадры анимаций).

**Принцип работы.** Держит инстансы анимаций (`Appear`, `Blast`, `Move`, `Select`, `Shake`,
`Shuffle`, `SpawnFall`, `SuperSpawn`) и жест `TileSwipe`. Короткое касание даёт событие `CLICK`, длинное — `SWIPE`; подписывается доска, полей-колбэков в тайле нет.

Константы:

- <a id="tile-view-CLICK"></a>`CLICK = 'tile-click'` — Константа задаёт имя события короткого касания. Событие несёт клетку `(cell)`.
- <a id="tile-view-SWIPE"></a>`SWIPE = 'tile-swipe'` — Константа задаёт имя события свайпа. Событие несёт клетку и направление `(cell, direction)`.

Поля:

- <a id="tile-view-body"></a>`body` — Поле хранит спрайт тайла из префаба. Помощник `TileBody` пишет в него спрайт типа.
- <a id="tile-view-atlas"></a>`atlas` — Поле хранит атлас спрайтов тайлов из префаба.
- <a id="tile-view-_cell"></a>`_cell` — Поле хранит клетку, в которой стоит вид. Метод `Bind` пишет её.
- <a id="tile-view-_tile"></a>`_tile` — Поле хранит модель тайла. Метод `Bind` пишет её.
- <a id="tile-view-_body"></a>`_body` — Поле хранит помощник отрисовки: он выбирает спрайт типа тайла.
- <a id="tile-view-_animator"></a>`_animator` — Поле хранит проигрыватель анимаций узла. Анимации тайла играют через него.
- <a id="tile-view-_appear"></a>`_appear` — Поле хранит анимацию появления тайла.
- <a id="tile-view-_blast"></a>`_blast` — Поле хранит анимацию взрыва тайла.
- <a id="tile-view-_move"></a>`_move` — Поле хранит анимацию переноса тайла в другую клетку.
- <a id="tile-view-_select"></a>`_select` — Поле хранит анимацию выделения тайла.
- <a id="tile-view-_shake"></a>`_shake` — Поле хранит анимацию отказа: тряску тайла.
- <a id="tile-view-_shuffle"></a>`_shuffle` — Поле хранит анимацию перемешивания поля.
- <a id="tile-view-_spawnFall"></a>`_spawnFall` — Поле хранит анимацию падения супер-тайла в клетку.
- <a id="tile-view-_superSpawn"></a>`_superSpawn` — Поле хранит анимацию появления супер-тайла.
- <a id="tile-view-_swipe"></a>`_swipe` — Поле хранит распознавание свайпа по касанию тайла.

Методы:

- <a id="tile-view-Cell"></a>`Cell` — Метод возвращает клетку, привязанную к виду тайла.
- <a id="tile-view-Tile"></a>`Tile` — Метод возвращает тайл, привязанный к виду.
- <a id="tile-view-onLoad"></a>`onLoad()` — Метод привязывает `TileBody` и `TileAnimator` и подписывает касания.
- <a id="tile-view-onDestroy"></a>`onDestroy()` — Метод отписывает касания и отменяет анимации.
- <a id="tile-view-CancelAnimations"></a>`CancelAnimations()` — Метод отменяет текущие твины вида тайла.
- <a id="tile-view-ResetVisual"></a>`ResetVisual()` — Метод сбрасывает визуал тайла к исходному.
- <a id="tile-view-SetTile"></a>`SetTile(tile, cell)` — Метод привязывает тайл и клетку к виду.
- <a id="tile-view-SetCellSize"></a>`SetCellSize(cellSize)` — Метод задаёт размер тайла под размер клетки.
- <a id="tile-view-SetCell"></a>`SetCell(cell)` — Метод привязывает клетку к виду тайла.
- <a id="tile-view-PlaceAt"></a>`PlaceAt(x, y)` — Метод ставит узел тайла в точку `x, y`.
- <a id="tile-view-ClearBinding"></a>`ClearBinding()` — Метод снимает привязки тайла и клетки.
- <a id="tile-view-MoveTo"></a>`MoveTo(x, y, duration, easing?)` — Метод перемещает узел тайла в точку за время `duration`.
- <a id="tile-view-PlayBlast"></a>`PlayBlast(duration, delay, scaleUp, growEasing?, shrinkEasing?)` — Метод проигрывает анимацию взрыва тайла.
- <a id="tile-view-PlaySpawnFall"></a>`PlaySpawnFall(x, y, duration, delay, easing?)` — Метод проигрывает анимацию падения нового тайла в клетку.
- <a id="tile-view-PlayAppear"></a>`PlayAppear(duration, delay, easing?)` — Метод проигрывает анимацию появления тайла.
- <a id="tile-view-PlayInvalid"></a>`PlayInvalid(duration, offset)` — Метод проигрывает встряску тайла при отказе хода.
- <a id="tile-view-PlayShuffleMove"></a>`PlayShuffleMove(x, y, duration, easing?)` — Метод проигрывает переезд тайла при перемешивании поля.
- <a id="tile-view-PlaySuperSpawn"></a>`PlaySuperSpawn(duration, growEasing?, shrinkEasing?)` — Метод проигрывает анимацию появления супер-тайла.
- <a id="tile-view-PlaySelected"></a>`PlaySelected(selected)` — Метод показывает или снимает выделение тайла.
- <a id="tile-view-onTouchStart"></a>`onTouchStart(event)` — Внутренний метод запоминает начало касания.
- <a id="tile-view-onTouchEnd"></a>`onTouchEnd(event)` — Внутренний метод распознаёт клик или свайп по касанию.

### TileStage
<a id="tile-stage"></a>

**Назначение.** Виды тайлов по клеткам поля: создание, перенос, поиск, уничтожение и подсветка.

**Принцип работы.** Держит индекс `(TileView|null)[][]` по клеткам и `Map` по `Tile.Id`; вид из
индекса отдаётся только живым (`isValid`), уничтоженный узел анимировать нельзя.

Поля:

- <a id="tile-stage-_stage"></a>`_stage` — Поле хранит сцену доски. Через неё виды тайлов создаются и уничтожаются.
- <a id="tile-stage-_views"></a>`_views` — Поле хранит индекс видов тайлов по строкам и столбцам.
- <a id="tile-stage-_byTileId"></a>`_byTileId` — Поле хранит виды по номеру тайла `Tile.Id`.
- <a id="tile-stage-_metrics"></a>`_metrics` — Поле хранит размеры раскладки: размер клетки, шаг и габариты поля.
- <a id="tile-stage-_rows"></a>`_rows` — Поле хранит число строк сетки.
- <a id="tile-stage-_columns"></a>`_columns` — Поле хранит число столбцов сетки.
- <a id="tile-stage-_selected"></a>`_selected` — Поле хранит выбранную клетку. Метод `Select` снимает подсветку с прежней клетки.

Методы:

- <a id="tile-stage-constructor"></a>`constructor(stage, rows?, columns?)` — Метод запоминает сцену и размеры сетки.
- <a id="tile-stage-Reset"></a>`Reset(rows, columns)` — Метод строит новый индекс под доску и очищает сцену.
- <a id="tile-stage-Discard"></a>`Discard()` — Метод забывает виды без очистки сцены: так работает `Dispose`.
- <a id="tile-stage-SetMetrics"></a>`SetMetrics(metrics)` — Метод задаёт метрики раскладки для позиций тайлов.
- <a id="tile-stage-Select"></a>`Select(cell)` — Метод выделяет одну клетку и снимает прежнее выделение.
- <a id="tile-stage-Position"></a>`Position(row, col)` — Метод считает координату клетки по раскладке `BoardLayout`.
- <a id="tile-stage-Get"></a>`Get(cell)` — Метод возвращает вид тайла по клетке.
- <a id="tile-stage-FindByTile"></a>`FindByTile(tile)` — Метод находит вид тайла по значению тайла.
- <a id="tile-stage-Spawn"></a>`Spawn(tile, cell, fromRow)` — Метод создаёт вид тайла и ставит его в индекс.
- <a id="tile-stage-Move"></a>`Move(view, cell)` — Метод переносит вид тайла на другую клетку.
- <a id="tile-stage-Place"></a>`Place(view)` — Метод ставит вид тайла в позицию его клетки.
- <a id="tile-stage-PlaceAll"></a>`PlaceAll()` — Метод расставляет все виды тайлов по их клеткам.
- <a id="tile-stage-Destroy"></a>`Destroy(view)` — Метод снимает вид тайла и возвращает узел в пул.
- <a id="tile-stage-createIndex"></a>`createIndex(rows, columns)` — Внутренний метод строит пустой индекс видов по размерам.
- <a id="tile-stage-highlight"></a>`highlight(cell, selected)` — Внутренний метод показывает или снимает подсветку клетки.
- <a id="tile-stage-alive"></a>`alive(view)` — Внутренний метод возвращает живой вид тайла или `null`.
- <a id="tile-stage-remove"></a>`remove(cell, view)` — Внутренний метод убирает вид тайла из индекса клеток.
- <a id="tile-stage-set"></a>`set(cell, view)` — Внутренний метод записывает вид тайла в индекс.
- <a id="tile-stage-isInside"></a>`isInside(cell)` — Внутренний метод проверяет, лежит ли клетка в границах.

### BoardController
<a id="board-controller"></a>

**Назначение.** Оркестратор доски: сборка поля, проигрывание шагов хода и блокировки ввода.

**Принцип работы.** Держит `TileStage` (виды), `StepScene` (сцена шагов), `BoardActivityMachine`
(активность) и реестр презентеров. Одна `ActionEpoch` на доску: активность и сцена шагов делят её.
Оформление доски одно (`_animation`): появление поля и отказ хода; шаги берут свои секции из сцены.

Поля:

- <a id="board-controller-_stage"></a>`_stage` — Поле хранит сцену доски. Виды тайлов создаются через неё.
- <a id="board-controller-_board"></a>`_board` — Поле хранит модель доски. Контроллер читает из неё размеры и тайлы.
- <a id="board-controller-_tiles"></a>`_tiles` — Поле хранит виды тайлов по клеткам поля.
- <a id="board-controller-_scene"></a>`_scene` — Поле хранит сцену шагов. Презентеры получают её в `Present`.
- <a id="board-controller-_animation"></a>`_animation` — Поле хранит оформление доски: появление поля и отказ хода.
- <a id="board-controller-_presenters"></a>`_presenters` — Поле хранит реестр презентеров шагов. Метод `PlaySteps` берёт из него презентер по типу шага.
- <a id="board-controller-_epoch"></a>`_epoch` — Поле хранит общую эпоху действий доски. Активность и сцена шагов делят её.
- <a id="board-controller-_activity"></a>`_activity` — Поле хранит машину активности доски. Методы `Lock` и `Unlock` переводят её состояние.
- <a id="board-controller-_swipes"></a>`_swipes` — Поле хранит канал свайпов. Методы `AddSwipeHandler` и `RemoveSwipeHandler` подписывают и отписывают обработчики.

Методы:

- <a id="board-controller-constructor"></a>`constructor(stage, board, animation)` — Метод собирает зависимости контроллера доски. Эпоха действий на доску одна: активность и сцена шагов делят её, поэтому метка тоже одна.
- <a id="board-controller-Lock"></a>`Lock()` — Метод переводит доску в активность `Playing`.
- <a id="board-controller-Unlock"></a>`Unlock()` — Метод выводит доску из активности `Playing`.
- <a id="board-controller-SetSelected"></a>`SetSelected(cell)` — Метод подсвечивает выбранную клетку на поле.
- <a id="board-controller-OnTileClick"></a>`OnTileClick(cell)` — Метод обрабатывает клик по клетке. Занятая доска клик не принимает.
- <a id="board-controller-AddSwipeHandler"></a>`AddSwipeHandler(handler)` — Метод добавляет обработчик в канал свайпов доски.
- <a id="board-controller-RemoveSwipeHandler"></a>`RemoveSwipeHandler(handler)` — Метод убирает обработчик из канала свайпов доски.
- <a id="board-controller-OnTileSwipe"></a>`OnTileSwipe(cell, direction)` — Метод переводит свайп в соседнюю клетку.
- <a id="board-controller-neighbour"></a>`neighbour(cell, direction)` — Внутренний метод возвращает соседнюю клетку по направлению свайпа.
- <a id="board-controller-Dispose"></a>`Dispose()` — Метод сбрасывает активность, снимает обработчики и забывает виды тайлов.
- <a id="board-controller-Build"></a>`Build()` — Метод собирает поле и проигрывает появление тайлов.
- <a id="board-controller-PlaySteps"></a>`PlaySteps(steps)` — Метод проигрывает шаги хода презентерами из реестра. Новая эпоха обрывает и цепочку шагов, и незавершённые анимации.
- <a id="board-controller-PlayInvalid"></a>`PlayInvalid(cell)` — Метод проигрывает отказ хода для клетки. Сбой тряски не оставляет доску занятой: завершение одно и то же при успехе и при ошибке.
- <a id="board-controller-RefreshLayout"></a>`RefreshLayout()` — Метод пересчитывает метрики и позиции видов тайлов.
- <a id="board-controller-start"></a>`start(activity)` — Внутренний метод входит в анимацию и берёт метку эпохи.
- <a id="board-controller-complete"></a>`complete(token)` — Внутренний метод завершает анимацию, если метка эпохи актуальна.
- <a id="board-controller-playStep"></a>`playStep(step)` — Внутренний метод находит презентер шага и запускает его.
- <a id="board-controller-updateMetrics"></a>`updateMetrics()` — Внутренний метод подгоняет раскладку через `BoardLayout.Fit`.

### BoardActivityMachine
<a id="board-activity-machine"></a>

**Назначение.** Активность доски: какой асинхронный процесс владеет вводом.

**Принцип работы.** <a id="BoardActivity"></a>`enum BoardActivity { Idle, Building, Playing, Invalid }`. Метка `Enter`/`Renew` —
единственный признак актуальности завершения анимации: любой новый процесс делает прежние
завершения недействительными.

Поля:

- <a id="board-activity-machine-_activity"></a>`_activity` — Поле хранит текущую активность доски: простой, сборка, игра или отказ.
- <a id="board-activity-machine-_epoch"></a>`_epoch` — Поле хранит эпоху действий доски. Метод `Renew` выдаёт в ней новую метку.

Методы:

- <a id="board-activity-machine-constructor"></a>`constructor(epoch?)` — Метод задаёт эпоху действий доски.
- <a id="board-activity-machine-Activity"></a>`Activity` — Метод возвращает текущую активность доски.
- <a id="board-activity-machine-IsBusy"></a>`IsBusy` — Метод отвечает, занята ли доска. Ввод идёт только в `Idle`.
- <a id="board-activity-machine-Enter"></a>`Enter(activity)` — Метод входит в процесс и возвращает метку завершения.
- <a id="board-activity-machine-Renew"></a>`Renew()` — Метод выдаёт новую метку в той же активности.
- <a id="board-activity-machine-IsCurrent"></a>`IsCurrent(token)` — Метод отвечает, актуальна ли метка завершения.
- <a id="board-activity-machine-Reset"></a>`Reset()` — Метод возвращает доску в простой режим.
- <a id="board-activity-machine-TryExit"></a>`TryExit(activity)` — Метод выводит доску из указанного процесса.

### ActionEpoch
<a id="action-epoch"></a>

**Назначение.** Эпоха асинхронных действий: метка показывает, актуально ли ещё завершение.

**Принцип работы.** Одна эпоха на доску: любое новое действие (`NextEpoch`) делает прежние метки
недействительными, поэтому сборка поля, шаги хода и подсветка отказа меряются одной шкалой. Лежит в
`core/state/`, используется доской.

Поля:

- <a id="action-epoch-_value"></a>`_value` — Поле хранит текущую метку эпохи. Метод `NextEpoch` увеличивает её на единицу.

Методы:

- <a id="action-epoch-Current"></a>`Current` — Метод возвращает текущую метку эпохи.
- <a id="action-epoch-NextEpoch"></a>`NextEpoch()` — Метод начинает новую эпоху и возвращает её метку.
- <a id="action-epoch-IsCurrent"></a>`IsCurrent(token)` — Метод отвечает, актуальна ли переданная метка.

## Карта файлов

Прямое: `game/BoardView.ts`, `game/TileView.ts`, `game/controllers/TileStage.ts`,
`game/controllers/BoardController.ts`, `game/controllers/BoardActivityMachine.ts`,
`game/IBoardView.ts`, `game/IBoardStage.ts`, `core/state/ActionEpoch.ts`; тесты
`board-controller.test.ts`, `board-step-presenters.test.ts`, `board-activity-machine.test.ts`.

Косвенное: `game/GameController.ts`, `game/controllers/steps/*`, `game/tile/*`.
