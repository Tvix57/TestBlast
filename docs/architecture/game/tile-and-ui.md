# Game: тайл, раскладка, сцены, UI

Назначение: вид тайла и его анимации, чистая математика раскладки, менеджер сцен и UI-утилиты.

## Классы

### TileBody / TileAnimator / TileSwipe
<a id="tile-body"></a>

**Назначение.** Не-компоненты вида тайла: показ кадра/размера, анимации и жест. (Префаб не меняется —
`body`/`atlas` остаются свойствами `TileView`.)

- `TileBody` — класс хранит атлас, кадр и размер тайла. Ниже перечислены методы и поля класса.
  - <a id="tile-body-Bind"></a>`Bind(node, sprite, atlas)` — Метод привязывает узел, спрайт и атлас к телу тайла.
  - <a id="tile-body-ApplyFrame"></a>`ApplyFrame(tile)` — Метод ставит кадр по типу через `TileUtil.FrameName`. Если кадра нет, метод пишет только `cc.warn`.
  - <a id="tile-body-Resize"></a>`Resize(cellSize)` — Метод задаёт размер под клетку. Арт-размер метод фиксирует по первому замеру.
  - <a id="tile-body-resolveAtlas"></a>`resolveAtlas()` — Внутренний метод возвращает атлас тайла.
  - <a id="tile-body-captureArtSize"></a>`captureArtSize()` — Внутренний метод запоминает арт-размер тайла.
  - <a id="tile-body-_atlasWarned"></a>`_atlasWarned` — Поле хранит признак уже выданного предупреждения об атласе. Второй кадр без атласа предупреждение не повторяет.
  - <a id="tile-body-_node"></a>`_node` — Поле хранит узел тайла. Метод `Bind` пишет его, а `Resize` меняет размер узла.
  - <a id="tile-body-_sprite"></a>`_sprite` — Поле хранит спрайт тайла. Метод `ApplyFrame` пишет в него кадр.
  - <a id="tile-body-_atlas"></a>`_atlas` — Поле хранит атлас тайла из префаба. Метод `resolveAtlas` возвращает его.
  - <a id="tile-body-_artSize"></a>`_artSize` — Поле хранит арт-размер тайла. Метод `captureArtSize` запоминает его по первому замеру.
- <a id="tile-animator"></a>`TileAnimator` — класс даёт единый вход анимаций тайла. Ниже перечислены методы и поля класса.
  - <a id="tile-animator-Bind"></a>`Bind(node)` — Метод привязывает узел к аниматору тайла.
  - <a id="tile-animator-Node"></a>`Node` — Метод возвращает узел аниматора тайла.
  - <a id="tile-animator-IsValid"></a>`IsValid` — Метод отвечает, жив ли узел аниматора.
  - <a id="tile-animator-Run"></a>`Run(animation, params)` — Метод запускает кадр анимации. Без привязанного узла кадр не стартует.
  - <a id="tile-animator-PlayTween"></a>`PlayTween(build)` — Метод проигрывает твин узла тайла.
  - <a id="tile-animator-PlaceAt"></a>`PlaceAt(x, y)` — Метод ставит узел тайла в точку `x, y`.
  - <a id="tile-animator-SelectNode"></a>`SelectNode(selected)` — Метод показывает или снимает выделение узла.
  - <a id="tile-animator-Reset"></a>`Reset()` — Метод сбрасывает визуал узла тайла.
  - <a id="tile-animator-Cancel"></a>`Cancel()` — Метод отменяет твины узла тайла.
  - <a id="tile-animator-_node"></a>`_node` — Поле хранит узел тайла. Метод `Bind` пишет его, а `Node` отдаёт.
- <a id="tile-swipe"></a>`TileSwipe` — класс ведёт жест «точка старта → направление». Ниже перечислены методы и поля класса.
  - <a id="tile-swipe-THRESHOLD"></a>`THRESHOLD = 24` — Константа задаёт порог смещения в пикселях. Меньшее смещение даёт клик, а не свайп.
  - <a id="tile-swipe-Begin"></a>`Begin(x, y)` — Метод запоминает точку старта жеста.
  - <a id="tile-swipe-Finish"></a>`Finish(x, y)` — Метод возвращает направление свайпа или `null` при клике.
  - <a id="tile-swipe-Reset"></a>`Reset()` — Метод сбрасывает точку старта и состояние жеста.
  - <a id="tile-swipe-Started"></a>`Started` — Метод отвечает, идёт ли жест сейчас.
  - <a id="tile-swipe-_startX"></a>`_startX` — Поле хранит координату X точки старта жеста.
  - <a id="tile-swipe-_startY"></a>`_startY` — Поле хранит координату Y точки старта жеста.
  - <a id="tile-swipe-_started"></a>`_started` — Поле хранит признак идущего жеста. Метод `Begin` ставит его, а `Reset` снимает.
  - <a id="ISwipeVector"></a>`ISwipeVector { dx, dy }` — Интерфейс задаёт направление свайпа двумя осями.

### Анимации тайла
<a id="tile-animations"></a>

**Назначение.** Кадры анимаций тайла.

**Принцип работы.** <a id="ITileAnimation"></a>`ITileAnimation<T>` = `{ Name, Play(animator, params) }`; узел тайла берётся из
аниматора, поэтому вторым аргументом он не передаётся.

Типы (параметры кадров):

- <a id="ITileAnimationParams"></a>`ITileAnimationParams` — Интерфейс задаёт общую часть параметров кадров анимации.
- <a id="IAppearAnimationParams"></a>`IAppearAnimationParams` — Интерфейс задаёт параметры кадра появления тайла.
- <a id="IBlastAnimationParams"></a>`IBlastAnimationParams` — Интерфейс задаёт параметры кадра взрыва тайла.
- <a id="IMoveAnimationParams"></a>`IMoveAnimationParams` — Интерфейс задаёт параметры кадра перемещения тайла.
- <a id="ISelectAnimationParams"></a>`ISelectAnimationParams` — Интерфейс задаёт параметры кадра выделения тайла.
- <a id="IShakeAnimationParams"></a>`IShakeAnimationParams` — Интерфейс задаёт параметры кадра дрожания тайла.
- <a id="IShuffleAnimationParams"></a>`IShuffleAnimationParams` — Интерфейс задаёт параметры кадра перемешивания тайла.
- <a id="ISpawnFallAnimationParams"></a>`ISpawnFallAnimationParams` — Интерфейс задаёт параметры кадра падения нового тайла.
- <a id="ISuperSpawnAnimationParams"></a>`ISuperSpawnAnimationParams` — Интерфейс задаёт параметры кадра появления супер-тайла.

Поля параметров (умолчание берётся из константы кадра, если поле не передано):

| Параметр | Кадры | Смысл | По умолчанию |
| --- | --- | --- | --- |
| `duration` | все, кроме `select` | длительность твина | — |
| `delay` | `appear`, `blast`, `spawnFall` | пауза перед стартом | — |
| `x`, `y` | `move`, `shuffle`, `spawnFall` | точка переезда | — |
| `easing` | `appear`, `move`, `shuffle`, `spawnFall` | кривая движения | `backOut` / `quadOut` / `quadInOut` / `quadIn` |
| `startScale` | `appear`, `shuffle`, `spawnFall` | масштаб до старта: появление из точки, сжатие при перемешивании, размер во время задержки падения | `0` / `0.9` / `0.85` |
| `scaleUp` | `blast` | во сколько раз тайл раздувается перед схлопыванием | — |
| `growShare` | `blast`, `superSpawn` | доля длительности на раздувание, остаток — на схлопывание/возврат | `0.35` / `0.6` |
| `endScale` | `blast` | масштаб в конце схлопывания | `0.05` |
| `growEasing`, `shrinkEasing` | `blast`, `superSpawn` | кривые раздувания и схлопывания | `quadOut` / `quadIn` |
| `overshoot` | `superSpawn` | во сколько раз тайл перерастает полный размер перед возвратом | `1.2` |
| `offset` | `shake` | амплитуда дрожания в пикселях | — |
| `selected` | `select` | включить или снять подсветку | — |

Прозрачность: пик взрыва — `PEAK_OPACITY = 220`, вспышка супер-тайла — мигание прозрачностью
(`FLASH_OPACITY = 150`), белого кадра в атласе нет.

Кадры (метод `Play` у каждого):

- <a id="appear-animation-Play"></a>`AppearAnimation.Play(animator, params)` — Метод проигрывает появление тайла из точки в полный размер с отскоком.
- <a id="blast-animation-Play"></a>`BlastAnimation.Play(animator, params)` — Метод проигрывает раздувание с потерей прозрачности и схлопывание в точку.
- <a id="move-animation-Play"></a>`MoveAnimation.Play(animator, params)` — Метод проигрывает перемещение тайла. Нулевая длительность даёт мгновенный перенос.
- <a id="select-animation-Play"></a>`SelectAnimation.Play(animator, params)` — Метод проигрывает подсветку тайла изменением масштаба.
- <a id="shake-animation-Play"></a>`ShakeAnimation.Play(animator, params)` — Метод проигрывает дрожание тайла на месте.
- <a id="shuffle-animation-Play"></a>`ShuffleAnimation.Play(animator, params)` — Метод проигрывает переезд тайла с уменьшением масштаба.
- <a id="spawn-fall-animation-Play"></a>`SpawnFallAnimation.Play(animator, params)` — Метод проигрывает падение тайла сверху с ростом масштаба.
- <a id="super-spawn-animation-Play"></a>`SuperSpawnAnimation.Play(animator, params)` — Метод проигрывает рост тайла с перелётом и вспышку.

Константы кадров:

- <a id="appear-animation-NAME"></a>`AppearAnimation.NAME = 'appear'` — Константа задаёт имя кадра появления.
- <a id="appear-animation-START_SCALE"></a>`AppearAnimation.START_SCALE = 0` — Константа задаёт масштаб тайла до старта появления.
- <a id="appear-animation-EASING"></a>`AppearAnimation.EASING = 'backOut'` — Константа задаёт кривую появления по умолчанию.
- <a id="blast-animation-NAME"></a>`BlastAnimation.NAME = 'blast'` — Константа задаёт имя кадра взрыва.
- <a id="blast-animation-GROW_SHARE"></a>`BlastAnimation.GROW_SHARE = 0.35` — Константа задаёт долю длительности на раздувание. Остаток идёт на схлопывание.
- <a id="blast-animation-END_SCALE"></a>`BlastAnimation.END_SCALE = 0.05` — Константа задаёт масштаб в конце схлопывания.
- <a id="blast-animation-PEAK_OPACITY"></a>`BlastAnimation.PEAK_OPACITY = 220` — Константа задаёт прозрачность в пике взрыва.
- <a id="blast-animation-GROW_EASING"></a>`BlastAnimation.GROW_EASING = 'quadOut'` — Константа задаёт кривую раздувания.
- <a id="blast-animation-SHRINK_EASING"></a>`BlastAnimation.SHRINK_EASING = 'quadIn'` — Константа задаёт кривую схлопывания.
- <a id="move-animation-NAME"></a>`MoveAnimation.NAME = 'move'` — Константа задаёт имя кадра перемещения.
- <a id="move-animation-DEFAULT_EASING"></a>`MoveAnimation.DEFAULT_EASING = 'quadOut'` — Константа задаёт кривую перемещения по умолчанию.
- <a id="select-animation-NAME"></a>`SelectAnimation.NAME = 'select'` — Константа задаёт имя кадра выделения.
- <a id="shake-animation-NAME"></a>`ShakeAnimation.NAME = 'shake'` — Константа задаёт имя кадра дрожания.
- <a id="shuffle-animation-NAME"></a>`ShuffleAnimation.NAME = 'shuffle'` — Константа задаёт имя кадра перемешивания.
- <a id="shuffle-animation-START_SCALE"></a>`ShuffleAnimation.START_SCALE = 0.9` — Константа задаёт масштаб тайла в начале переезда.
- <a id="shuffle-animation-EASING"></a>`ShuffleAnimation.EASING = 'quadInOut'` — Константа задаёт кривую переезда по умолчанию.
- <a id="spawn-fall-animation-NAME"></a>`SpawnFallAnimation.NAME = 'spawnFall'` — Константа задаёт имя кадра падения.
- <a id="spawn-fall-animation-START_SCALE"></a>`SpawnFallAnimation.START_SCALE = 0.85` — Константа задаёт масштаб тайла на задержке падения.
- <a id="spawn-fall-animation-EASING"></a>`SpawnFallAnimation.EASING = 'quadIn'` — Константа задаёт кривую падения по умолчанию.
- <a id="super-spawn-animation-NAME"></a>`SuperSpawnAnimation.NAME = 'superSpawn'` — Константа задаёт имя кадра появления супер-тайла.
- <a id="super-spawn-animation-OVERSHOOT"></a>`SuperSpawnAnimation.OVERSHOOT = 1.2` — Константа задаёт перелёт масштаба перед возвратом к полному размеру.
- <a id="super-spawn-animation-GROW_SHARE"></a>`SuperSpawnAnimation.GROW_SHARE = 0.6` — Константа задаёт долю длительности на рост. Остаток идёт на возврат и вспышку.
- <a id="super-spawn-animation-GROW_EASING"></a>`SuperSpawnAnimation.GROW_EASING = 'quadOut'` — Константа задаёт кривую роста.
- <a id="super-spawn-animation-SHRINK_EASING"></a>`SuperSpawnAnimation.SHRINK_EASING = 'quadIn'` — Константа задаёт кривую возврата.
- <a id="super-spawn-animation-FLASH_OPACITY"></a>`SuperSpawnAnimation.FLASH_OPACITY = 150` — Константа задаёт прозрачность вспышки супер-тайла.

Поля кадров:

- <a id="appear-animation-Name"></a>`AppearAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.
- <a id="blast-animation-Name"></a>`BlastAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.
- <a id="move-animation-Name"></a>`MoveAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.
- <a id="select-animation-Name"></a>`SelectAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.
- <a id="shake-animation-Name"></a>`ShakeAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.
- <a id="shuffle-animation-Name"></a>`ShuffleAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.
- <a id="spawn-fall-animation-Name"></a>`SpawnFallAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.
- <a id="super-spawn-animation-Name"></a>`SuperSpawnAnimation.Name` — Поле хранит имя кадра из константы `NAME`. Интерфейс `ITileAnimation` требует это поле.

### BoardLayout
<a id="board-layout"></a>

**Назначение.** Чистая математика раскладки поля (без `cc`, покрыта Jest).

Типы:

- <a id="IBoardMetrics"></a>`IBoardMetrics { cellSize, step, boardWidth, boardHeight }` — Тип описывает метрики поля: размер клетки, шаг, ширину и высоту.
- <a id="IBoardZoneSize"></a>`IBoardZoneSize { width, height }` — Тип описывает размер зоны поля: ширину и высоту.
- <a id="IBoardLayoutOptions"></a>`IBoardLayoutOptions { gapRatio, paddingRatio, innerPaddingRatio, frameBorderRatio, hasFrame, hasInner }` — Тип описывает опции раскладки: зазор, внешний отступ, внутренний отступ и рамку.
- <a id="IBoardPosition"></a>`IBoardPosition { x, y }` — Тип описывает позицию клетки на поле двумя координатами.

Методы:

- <a id="board-layout-Metrics"></a>`Metrics(rows, columns, zone, options)` — Метод считает размер клетки, шаг и размер поля по зоне, зазорам и рамке.
- <a id="board-layout-Fit"></a>`Fit(rows, columns, zone, gapRatio)` — Метод считает упрощённые метрики без рамок для поля в игре.
- <a id="board-layout-Position"></a>`Position(rows, columns, step, row, col)` — Метод считает координату клетки с центром сетки в точке (0, 0).
- <a id="board-layout-SafeRatio"></a>`SafeRatio(value)` — Внутренний метод зажимает коэффициент и отсекает нечисловые значения.

### SceneManager / ISceneManager
<a id="scene-manager"></a>

**Назначение.** Менеджер сцен: стек префабов сцен.

Типы:

- <a id="SceneType"></a>`enum SceneType` — Тип перечисляет сцены игры. Сейчас в нём только `MainScene`.
- <a id="SCENE_LAYOUTS"></a>`SCENE_LAYOUTS` — Константа хранит раскладки сцен по умолчанию.
- `SceneLayouts` — Тип описывает раскладку сцены по умолчанию.
- <a id="ISceneManager"></a>`ISceneManager { OpenScene, CloseScene, CloseAllScenes, GetCurrentSceneType, GetCurrentSceneNode }` — Интерфейс задаёт менеджер сцен: открытие, закрытие и чтение верхней сцены.

Класс `SceneManagerComponent` (`cc.Component`):

Поля:

- <a id="scene-manager-component-scenePrefabs"></a>`scenePrefabs` — Поле хранит префабы сцен из префаба. Индекс префаба равен значению `SceneType`.
- <a id="scene-manager-component-startScene"></a>`startScene` — Поле хранит тип стартовой сцены из префаба. Метод `start` открывает эту сцену.
- <a id="scene-manager-component-startLayout"></a>`startLayout` — Поле хранит раскладку стартовой сцены из префаба. Метод `start` передаёт её в `OpenScene`.
- <a id="scene-manager-component-_sceneStack"></a>`_sceneStack` — Поле хранит стек открытых сцен: тип, раскладку и узел каждой.

- <a id="scene-manager-component-start"></a>`start()` — Метод открывает стартовую сцену игры.
- <a id="scene-manager-component-onDestroy"></a>`onDestroy()` — Метод закрывает все открытые сцены.
- <a id="scene-manager-component-OpenScene"></a>`OpenScene(sceneType, layout)` — Метод создаёт префаб сцены и закрывает сцены той же или нижней раскладки.
- <a id="scene-manager-component-CloseScene"></a>`CloseScene()` — Метод снимает верхнюю сцену со стека и уничтожает её.
- <a id="scene-manager-component-CloseAllScenes"></a>`CloseAllScenes()` — Метод закрывает все сцены из стека.
- <a id="scene-manager-component-GetCurrentSceneType"></a>`GetCurrentSceneType()` — Метод возвращает тип верхней сцены стека.
- <a id="scene-manager-component-GetCurrentSceneNode"></a>`GetCurrentSceneNode()` — Метод возвращает узел верхней сцены стека.
- <a id="scene-manager-component-closeByLayout"></a>`closeByLayout(layout)` — Внутренний метод закрывает сцены указанной раскладки и ниже.

`SceneLayouts`:

- <a id="scene-layouts-Default"></a>`Default(sceneType)` — Метод возвращает раскладку сцены по умолчанию для типа.

### UI-утилиты
<a id="ui-utils"></a>

**Назначение.** Твины, удаление узлов и кадры/размеры тайлов.

- `AnimationUtil` — твины (амплитуды окна — константы, как и кадры тайлов, в конфиг не выносятся):
  - <a id="animation-util-DIALOG_PANEL_OPEN_SCALE"></a>`DIALOG_PANEL_OPEN_SCALE = 0.85` — Константа задаёт масштаб панели в начале открытия.
  - <a id="animation-util-DIALOG_PANEL_CLOSE_SCALE"></a>`DIALOG_PANEL_CLOSE_SCALE = 0.9` — Константа задаёт масштаб панели в начале закрытия.
  - <a id="animation-util-DIALOG_PANEL_SCALE"></a>`DIALOG_PANEL_SCALE = 1` — Константа задаёт рабочий масштаб панели.
  - <a id="animation-util-DIALOG_DEFAULTS"></a>`DIALOG_DEFAULTS` — Константа задаёт запасные параметры окна, если вид открыт без конфига
    (`maskFade`, `openDuration`, …). Значения совпадают с `game-config.json`.
  - <a id="animation-util-SELECTED_SCALE"></a>`SELECTED_SCALE = 1.08` — Константа задаёт масштаб выделенного узла.
  - <a id="animation-util-SELECTED_DURATION"></a>`SELECTED_DURATION = 0.12` — Константа задаёт длительность твина выделения.
  - <a id="animation-util-DIALOG_VISIBLE_OPACITY"></a>`DIALOG_VISIBLE_OPACITY = 255` — Константа задаёт прозрачность видимого окна.
  - <a id="animation-util-IsPending"></a>`IsPending(node)` — Метод отвечает, идёт ли у узла незавершённый твин.
  - <a id="animation-util-Begin"></a>`Begin(node, resolve)` — Метод запоминает функцию завершения твина для узла.
  - <a id="animation-util-Finish"></a>`Finish(node)` — Метод завершает твин узла и зовёт запомненную функцию.
  - <a id="animation-util-Cancel"></a>`Cancel(node)` — Метод останавливает твины узла и зовёт функцию завершения.
  - <a id="animation-util-Play"></a>`Play(node, build)` — Метод запускает твин узла по построителю `build`.
  - <a id="animation-util-Select"></a>`Select(node, selected)` — Метод показывает выделение узла изменением масштаба.
  - <a id="animation-util-Float"></a>`Float(node, duration, rise)` — Метод проигрывает всплывающее число над узлом.
  - <a id="animation-util-ShowDialog"></a>`ShowDialog(mask, panel, maskOpacity, animation?)` — Метод проигрывает показ окна с маской и панелью.
  - <a id="animation-util-HideDialog"></a>`HideDialog(panel, animation, onHidden)` — Метод проигрывает скрытие окна и зовёт `onHidden`.
  - <a id="animation-util-Shake"></a>`Shake(node, offset, duration)` — Метод строит твин дрожания узла.
  - <a id="animation-util-PlayShake"></a>`PlayShake(node, offset, duration)` — Метод проигрывает дрожание узла по амплитуде и длительности.
  - <a id="animation-util-_pending"></a>`_pending` — Поле-таблица хранит функции завершения твинов по узлу. Метод `Begin` пишет их, а `Finish` вызывает.
- <a id="node-util-Destroy"></a>`NodeUtil.Destroy(node)` — Метод отвязывает узел от родителя и уничтожает его.
- `TileUtil`:
  - <a id="ITileSize"></a>`ITileSize { width, height }` — Интерфейс задаёт размер тайла: ширину и высоту.
  - <a id="tile-util-FrameName"></a>`FrameName(tile)` — Метод возвращает имя кадра по типу тайла.
  - <a id="TILE_FRAMES"></a>`TILE_FRAMES` — Константа хранит карту кадров атласа `game_obj` для обычных цветов и супер-тайлов.
  - <a id="tile-util-Fit"></a>`Fit(art, cellSize)` — Метод считает масштаб арта под размер клетки.
  - <a id="tile-util-SafeSize"></a>`SafeSize(value)` — Внутренний метод отсекает размеры не больше нуля.

## Карта файлов

Прямое: `game/tile/*`, `game/tile/animations/*`, `game/layout/BoardLayout.ts`, `game/scenes/*`,
`game/ui/*`, `game/TileUtil.ts`; тесты `board-layout.test.ts`, `tile-animations.test.ts`,
`tile-swipe.test.ts`, `tile-body.test.ts`, `tile-util.test.ts`, `animation-util.test.ts`,
`node-util.test.ts`, `scene-manager.test.ts`.
Косвенное: `game/BoardView.ts`, `game/controllers/TileStage.ts`, конфиг `game-config.json`
(`animation.*`).
