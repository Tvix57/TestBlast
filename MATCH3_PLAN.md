# План внедрения режима Match-3

## 1. Что уже сделано в этом шаге

- `GameMode` — enum (`Blast`, `Match3`); каталог пунктов меню вынесен в UI-слой (`GameModeOptions`).
- `GameSession` не создаётся в `GameContext` заранее: сессию создаёт `GameSessionFactory` только после выбора режима в главном меню.
- `GameSession` реализована как контейнер инструкций (Processor): хранит наборы способов взаимодействия с тайлами, целей, условий победы/проигрыша и проверки доступности хода.
- `GameSessionFactory` по `GameMode` собирает `IGameSessionInstructions` и помещает их в `GameSession`; режим нигде дальше не хранится.
- `GameContext` не хранит `GameMode` и не управляет уровнями: `NextLevel`, `RestartLevel`, `LoadField` — методы `GameSession`.
- Главное меню (`MainMenuDialog`) с выбором режима; оба режима доступны.
- Стартовый диалог открывается после выбора режима и знает, для какого режима показывает правила.
- Пауза (`PauseDialog`) открывается кнопкой в правом верхнем углу игрового поля (`MainScene.prefab` → `PauseButton`).
- На стартовом, паузном и финальном диалогах есть кнопка «В ГЛАВНОЕ МЕНЮ».
- Возврат в меню создаёт новый `GameSession` (после победы — следующий уровень, иначе — тот же уровень с новым вариантом поля) и снова показывает меню.
- `Match-3` есть в каталоге (`GameModeOptions`) с `Available: true`: кнопка запускает матч, описание режима
  больше не содержит пометки «Скоро!».

### Что добавлено к механике match-3

- Стратегия хода `Match3TurnResolver` реализована: клик отклоняется, `SwapCells` идёт через общий
  `TurnPipeline`, бустеры работают только там, где режим их объявляет.
- Различие режимов вынесено в правило матча `ISwapMatchRule`: blast — связные группы (`GroupSwapRule`),
  match-3 — линии (`Match3Cascade`). Конвейер (`BlastFeature`, `MovesFeature`, `RefillFeature`) общий.
- `Match3SwapInstruction`: обмен ортогональных соседей → проверка линий → каскад (снять линии, очки,
  падение, рефилл, повтор) с лимитом шагов. Обмен без линии **отклоняется** (`PlayInvalid`), поле
  возвращается, ход не тратится; вид не получает пары `Swap`-шагов.
- `Match3StartBoard`: поле заполняется без готовых линий и с возможным обменом.
- `ShuffleFeature` различает «доступный ход»: blast — готовая группа (`HasAvailableMove`),
  match-3 — обмен, дающий линию (`Board.HasPossibleSwap`).
- Ввод свайпа: `TileSwipe` (порог и ось без `cc`) → `TileView.SWIPE` → канал `ISwipeHandler` в
  `BoardController` (направление → соседняя клетка) → `GameController.OnSwipe` → `GameSession.SwapCells`.
  Клик в match-3 обменивает тайлы парами (`GameController.clickSwap`): первый клик выделяет тайл,
  клик по соседу вызывает тот же `GameSession.SwapCells`, клик по той же клетке снимает выделение,
  по несоседней — переносит его. Соседство описано один раз — `Cell.IsNeighbor`. Свайп в blast
  работает как клик по исходному тайлу.
- Супер-тайлы учитывают форму совпадения (`SpawnShape`): горизонтальная линия из 4 даёт
  `horizontal_blast`, вертикальная — `vertical_blast`, пересечение линий (L/T) — `bomb` в клетке
  пересечения. Связная группа blast остаётся без формы и правила линий не подхватывает.
- Бустеры в match-3 идут через общий `BoosterFeature` с правилом режима (`ISwapMatchRule`): парный
  бустер проверяет линии (`Match3Cascade.Collect`), после бустера по клетке доигрывается каскад
  (`Match3Cascade.Continue`), очки и цепочки не дублируются.

Сущности поля (`Board`, `Tile`, `Cell`, `GameSession`, бустеры, `BoardView`, `TileView`) остаются общими. Меняется только стратегия хода.

## 2. Целевая механика Match-3

- Клик по тайлу **не убирает** тайлы. Клик может только выделить тайл (подсказка для игрока).
- Свайп соседнего тайла меняет их местами.
- Тот же обмен делается двумя кликами (как парный бустер в blast): первый клик выделяет тайл,
  второй — по ортогональному соседу — меняет их местами; клик по несоседнему тайлу переносит выделение.
- Свайп разрешён только между ортогонально соседними клетками (не по диагонали).
- Если после обмена нет линии из `minGroupSize`+ одинаковых тайлов:
  - тайлы возвращаются на место;
  - ход не тратится;
  - проигрывается анимация «неверного» хода.
- Если линия есть:
  - тратится ход;
  - все тайлы линий удаляются, начисляются очки;
  - выполняются падение и рефилл;
  - каскад повторяется, пока на поле есть линии;
  - после каскада проверяются условия победы/поражения.
- Если на поле больше нет возможного обмена, поле перемешивается (как сейчас для blast), иначе поражение.
- На стартовом поле не должно быть готовых линий.

## 3. Архитектура: режим как стратегия хода

### 3.1. `GameSession` + стратегия хода (Strategy + Dispatcher)

`GameSession` не знает режим: правила приходят данными (`IGameSessionInstructions`), а механику хода задаёт стратегия режима.

```ts
export interface IGameSessionInstructions {
    Interactions: TileInteractionType[];   // словарь допустимых взаимодействий
    Goals: IWinGoalInstruction[];
    WinConditions: IWinConditionInstruction[];
    LoseConditions: ILoseConditionInstruction[];
}
```

- `Interactions` — данные режима: чего в словаре нет, то `GameSession.Interact` отклоняет ещё до стратегии.
- Сами действия (`Click` / `Swap` / `UseBooster`, позже `Merge`) реализует `ITurnResolver` режима:
  `GameSession.Interact(intent)` → `ITurnResolver.Execute(intent)` → шаги для вида.
- `IWinGoalInstruction` / `IWinConditionInstruction` / `ILoseConditionInstruction` — цели и условия (очки, ходы, таймер).
- Доступность хода и перемешивание — методы стратегии (`HasAvailableMove`, `TryShuffle`, `EnsureStart`), отдельных инструкций для них нет.
- `IInstructionsFactory` по режиму отдаёт и правила (`Create`), и стратегию (`CreateResolver`); реестр режимов — `GameModeFactories`.
- `GameSession` не хранит `GameMode`; переходы уровня — `NextLevel`, `RestartLevel`, `LoadField` через `GameSessionBuilder.CreateLike(...)`.
- `Match3TurnResolver` реализован: свайп идёт через общий конвейер, клик отклоняется, `TryShuffle` и
  `EnsureStart` работают через правило линий (п. 3.3, 3.4).

### 3.2. `Board`: линии вместо flood-fill

Для blast-режима `FindGroup` (заливка по соседям) остаётся без изменений. Для match-3 добавляются отдельные методы:

```ts
FindRuns(): ICell[][];                  // горизонтальные и вертикальные линии 3+
FindMatches(minSize: number): ICell[];  // объединение линий, пересечения без дублей
HasMatch(minSize: number): boolean;
HasPossibleSwap(minSize: number): boolean;
```

- Горизонтальный проход по каждой строке и вертикальный по каждому столбцу.
- Учитываются только `Tile.IsMatchable` (супер-тайлы в линии не входят).
- Пересечения (L/T) объединяются в один набор клеток, но удаляются один раз.
- `HasPossibleSwap` перебирает соседние пары, временно меняет тайлы, проверяет `HasMatch`, возвращает поле обратно.

Важно: `FindGroup` не менять, иначе сломаются blast и парный бустер.

### 3.3. `Match3SwapInstruction` по шагам

1. Проверить, что обе клетки внутри поля, `Cell.CanHoldTile`, содержат тайлы и являются ортогональными соседями.
2. Поменять тайлы через `Board.Swap`.
3. Проверить линии, затрагивающие `first`/`second` (или все линии поля).
4. Если линии нет:
   - вернуть тайлы обратно через `Board.Swap`;
   - вернуть `Accepted: false`: вид проигрывает `PlayInvalid` на клетке свайпа, поле остаётся прежним,
     ход не тратится. Решение принято в пользу отказа — пара `Swap`-шагов «туда и обратно» показывала
     ложное движение и требовала отдельной анимации возврата;
5. Если линии есть:
   - добавить в шаги `Swap`;
   - списать ход через `MovesFeature` (`core/turn/features/MovesFeature.ts`): `TurnPipeline.Default()` = `[BlastFeature,
     MovesFeature, RefillFeature]`, «стоит ли ход» — флаг `ITurnDraft.CostsMove`; свой вызов `MovesCounter.Spend()`
     в свайпе не заводить;
   - запустить каскад: удалить все линии, начислить очки, при необходимости создать супер-тайл, выполнить `DropTiles` + `Refill`;
   - повторять поиск линий после рефилла (с защитой от бесконечного цикла, например 50 итераций);
   - вызвать `resolveTurnEnd` и вернуть `Accepted: true`.

Очки, супер-тайлы и цепочки должны использовать существующие `ScoreCalculator`, `SuperTileSpawner` и `applyBlast`, чтобы не дублировать формулы.

### 3.4. Стартовое поле и перемешивание

- `EnsureStartBoard`: заполнить поле и перегенерировать его, пока `HasMatch` истинно.
- Затем проверить `HasPossibleSwap`; если обменов нет — `Shuffle`, повторяя до лимита `shuffle.maxAttempts`.
- `GameSession.Start` для match-3 вызывает `EnsureStartBoard` вместо `EnsureGroup`.
- `GameSession.resolveTurnEnd` для match-3 использует `HasPossibleSwap`, а не `HasAvailableMove` (который для blast ищет готовые группы).

### 3.5. Супер-тайлы и бустеры

- `SuperTileSpawner` расширен: учитывает не только размер группы, но и форму совпадения
  (`SpawnShape` из `core/SpawnShape.ts`), пороги форм описаны в `booster-config.json`.
- В match-3 супер-тайл появляется в клетке обмена или на пересечении линий.
- Бустеры, целящиеся в клетку, работают как сейчас: очистка области, затем падение/рефилл и каскад линий.
- Парный бустер (`BoosterTargeting.Pair`) в match-3 проверяет линии, а не `FindGroup` — за счёт правила
  режима (`ISwapMatchRule`), сам `BoosterFeature` от режима не зависит. Для blast поведение прежнее.

### 3.6. Ввод: свайпы

- В `IBoardView` добавить канал свайпа по той же схеме, что канал клика (`AddHandler`):
  `ISwipeHandler.OnSwipe(from: ICell, to: ICell)` в `game/events/MatchEvents.ts` +
  `AddSwipeHandler/RemoveSwipeHandler` на `IBoardView`; поле-колбэк не заводить.
- `TileView` запоминает точку `TOUCH_START`, в `TOUCH_END` считает смещение. `TileView` — тонкий фасад:
  состояние жеста живёт в обычном классе `game/tile/TileSwipe.ts` (точка старта, порог, ось →
  `null | {dx, dy}`), а фасад только пробрасывает
  `TOUCH_START`/`TOUCH_END` в него и эмитит событие; `cc`-компонентом свайп-логику не делаем.
- `BoardController` по доминирующей оси (`dx`/`dy`, порог в пикселях) вычисляет соседнюю клетку и рассылает
  свайп подписчикам канала.
- Если смещение меньше порога — это клик, тайл эмитит прежнее событие `TileView.CLICK`, а его рассылает
  существующий канал `ITileClickHandler`.
- `GameController` (он же `ITileClickHandler`/`ISwipeHandler`):
  - `OnTileClick` для `GameMode.Blast` — текущий `session.ClickCell`;
  - `OnTileClick` для `GameMode.Match3` — только выделение тайла, без удаления;
  - `OnSwipe` — `session.SwapCells(from, to)`.
- `BoardView.Lock/Unlock` во время анимации обмена и каскада уже есть.

Альтернатива для более надёжных свайпов: слушать касания на ноде `Board`, переводить координаты в строку/столбец через `BoardLayout`, а не полагаться на то, что `TOUCH_END` придёт на стартовый тайл. Решение выбрать на этапе реализации; канал свайпа (`ISwipeHandler` + `AddSwipeHandler`) остаётся тем же.

### 3.7. UI и настройки

- В `GameModeOptions` переключён `Match3.Available` в `true`.
- `TextUtil.BuildRules(game, GameMode.Match3)` уже есть; при необходимости дополнить строку про каскады и супер-тайлы.
- В `game-config.json` добавить необязательную секцию `match3` (или `modes.match3`) с параметрами:
  - `targetScore`, `movesLimit`, `timeLimitSeconds`;
  - `minRunSize` (по умолчанию `board.minGroupSize`);
  - `maxCascadeSteps`.
- `ConfigValidator` валидирует новые поля как необязательные; старые конфиги остаются рабочими.

## 4. Пошаговый план работ

1. **`Board` + линии, без изменения blast.** — сделано.
   - `FindRuns`, `FindMatches`, `HasMatch`, `HasPossibleSwap`.
   - Тесты на горизонталь, вертикаль, пересечение, супер-тайлы, пустые/заблокированные клетки.
   - Критерий: все старые тесты blast зелёные.

2. **Инструкции хода.** — сделано.
   - Enum `GameMode`, `GameSessionFactory` и `IGameSessionInstructions` с blast/match-3 наборами уже есть.
   - Инструкции — тонкие адаптеры: `Match3SwapInstruction` и остальные вызывают `context.Resolver`, режимную логику несёт `Match3TurnResolver`.
   - Тесты: у blast `ClickCell` работает, `SwapCells` отклоняется; у match-3 наоборот.

3. **Валидный/невалидный обмен.** — сделано.
   - Свайп соседних клеток, возврат при отсутствии линии, списание хода только за валидный обмен.
   - Тот же обмен доступен двумя кликами: `GameController.clickSwap` ведёт пару «выделенный тайл →
     сосед» в `GameSession.SwapCells`, поэтому правила и откат у жеста и у кликов общие.
   - Тесты на диагональ, границы поля, пустые клетки.

4. **Каскады, очки, супер-тайлы.** — сделано.
   - Общий конвейер хода (`core/turn/TurnPipeline` + `features/BlastFeature`, `features/RefillFeature`) уже
     выделен — match-3 переиспользует его; `TurnFlow`, на который ссылался этот пункт, удалён — его роль
     выполняет конвейер.
   - Повторные линии после рефилла, защита от зацикливания.
   - Тесты: очки за линию 3/4/5, пересечение, каскад из двух линий.

5. **Стартовое поле и перемешивание.** — сделано.
   - Заполнение без готовых линий, `HasPossibleSwap`, перемешивание при отсутствии ходов.
   - Тесты на детерминированном seed, включая «нет возможных обменов → Lose».

6. **Ввод и вид.** — сделано.
   - Канал свайпа `ISwipeHandler` + `AddSwipeHandler/RemoveSwipeHandler` в `IBoardView`, `TileView`
     (эмит `TileView.SWIPE`), `BoardController`; жест считает `game/tile/TileSwipe.ts`.
   - Ветвление `GameController` по словарю `GameSession.Accepts(...)`, а не по полю `Mode`: в blast
     клик снимает группу, а свайп работает как клик; в match-3 свайп вызывает `SwapCells`, а клики
     работают парой — первый выделяет тайл, клик по соседу меняет их местами (`clickSwap`).
     Соседство — `Cell.IsNeighbor`, им же пользуется `Match3SwapFeature`.
   - Тесты: `board-controller-swipe` (внутри `tests/board-controller.test.ts`), `tests/tile-swipe.test.ts`,
     `tests/game-controller.test.ts` (свайп и режимы ввода), фейк `createBoardView` дополнен методами канала.

7. **Бустеры и супер-тайлы в match-3.** — сделано.
   - Парный бустер через линии, формы супер-тайлов, каскады после бустеров.
   - Форма совпадения — новый слой `assets/scripts/core/SpawnShape.ts`: `SpawnShape`
     (`any | group | row | column | cross`, значения enum совпадают со строками конфига)
     и хелпер `SpawnShapes` (`FromRuns`, `IsRow`, `IsColumn`, `Intersection`).
     Форму считает `Match3Cascade.Merge` по набору линий; связная группа blast приходит как `Group`.
   - `BoosterRules.GetSpawnTypes(groupSize, shape = Group)` фильтрует правила по форме и берёт
     правило с **наибольшим** подходящим порогом: линия из 5 остаётся `bomb`, хотя под неё
     подходит и «линия из 4». `GetMinSpawnSize(shape)` отдаёт порог для текста правил.
   - Конфиг: у `ISuperTileRule` появилось необязательное `shape`; в `booster-config.json` добавлены
     `{4, row → horizontal_blast}`, `{4, column → vertical_blast}`, `{3, cross → bomb}`.
     `ConfigValidator.requireSpawnShape` отвергает неизвестную форму (`unknown spawn rule shape "…"`).
   - Форма протянута через `ITurnDraft.Shape` → `SuperTileSpawner.PickType(groupSize, shape)`:
     свайп (`Match3Cascade`), парный бустер (`BoosterFeature.usePair`) и взрыв по клетке идут одним
     конвейером. `GroupSwapRule` возвращает `Shape: Group`, поэтому в blast линия из 4 супер-тайл
     по-прежнему не даёт (правила `row`/`column`/`cross` не срабатывают на группу).
   - Клетка появления при пересечении — точка пересечения (`SpawnShapes.Intersection`), иначе клетка
     обмена, если она вошла в линию.
   - Тесты: `tests/booster-rules.test.ts` (+5 сценариев формы), `tests/match3-super-tile.test.ts`
     (горизонталь/вертикаль из 4, L-пересечение, линия из 5, линия из 3, blast без формы),
     `tests/match3-booster.test.ts` (парный бустер по линиям, бустер по клетке, каскад без лишнего
     списания хода), `tests/config.test.ts` (неизвестная форма в конфиге).

8. **UI и релиз.** — сделано.
   - Включён `Match3.Available` (`Available: true` в `GameModeOptions`, описание без «Скоро!»);
     `DialogsController` больше не гасит кнопку match-3 и строит подсказку по тому же каталогу.
   - `TextUtil.BuildRules` дополнен: порог супер-тайла берётся из `GetMinSpawnSize()`, в правилах
     match-3 есть строка про линию из 4+ и про повторную проверку поля после падения.
   - Тесты: `golden-session.test.ts` (golden-прогон match-3), `game-mode.test.ts`,
     `main-scene-controller.test.ts` (включённый match-3 и неизвестный режим),
     `dialogs-controller.test.ts` (стартовый диалог match-3), `text-util.test.ts`.
   - `npm run verify`: `typecheck:assets`, `typecheck:test`, `npm test` (590 тестов) — зелёные;
     `npm run build:web` собирается. Ручной прогон на web-сборке — за Пользователем.

## 5. Основные риски

- **Flood-fill vs линии.** Нельзя менять `FindGroup`; иначе blast и парный бустер изменят поведение. Для match-3 — только новые методы.
- **Возврат невалидного обмена.** Нужно, чтобы вид получил два `Swap`-шага, а `MovesCounter` не потратил ход. Иначе тайлы «залипнут» в неправильном состоянии.
- **Каскады.** Обязателен лимит итераций и проверка победы/поражения после каждого шага.
- **Свайпы на границе тайлов.** Per-tile `TOUCH_END` может не сработать, если палец ушёл на соседний тайл; при проблемах перейти на обработчик ноды `Board` с пересчётом координат.
- **Детерминизм.** Все новые ветки shuffle/refill должны использовать `Random`, а тесты — фиксированный seed.
- **Старые сохранения/конфиги.** Новые поля конфига делать необязательными.

## 6. Файлы, которые будут затронуты

- `assets/scripts/core/Board.ts` — линии и возможный обмен.
- `assets/scripts/core/blast/BlastTurnResolver.ts` — «голова» хода blast (клик, бустеры, перемешивание); общие операции вынесены в `assets/scripts/core/turn/features/*` (+ `TurnPipeline`), `TurnFlow.ts` удалён.
- `assets/scripts/core/turn/TurnResolver.ts` — `ITurnResolver` (стратегия хода) и база с отклонением чужих действий; реализацию выбирает `IInstructionsFactory.CreateResolver`.
- `assets/scripts/core/GameSession.ts`, `GameContext.ts`, `GameLevelBuilder.ts` — `SwapCells` и каскады.
- Уже добавлены: `assets/scripts/core/GameMode.ts`, `assets/scripts/core/gameinstructions/` (`GameInstructions.ts`, `GameInstructionInterfaces.d.ts`, `IInstructionsFactory.d.ts`), `GameSessionFactory.ts`, `assets/scripts/core/match3/Match3TurnResolver.ts`.
- Новые: реализация свайпа/каскадов в `Match3TurnResolver` (инструкции остаются адаптерами).
- `assets/scripts/core/SuperTileSpawner.ts`, `BoosterRules.ts`, `SpawnShape.ts` — супер-тайлы/парный бустер.
  `SpawnShape.ts` — форма совпадения (`SpawnShape`) и её геометрия (`SpawnShapes`); подключается к
  `ITurnDraft.Shape`, `IMatchResult.Shape` и `ISuperTileRule.shape`.
- `assets/scripts/game/GameController.ts`, `controllers/BoardController.ts`, `TileView.ts`, `BoardView.ts`, `IBoardView.ts`.
- `assets/scripts/core/GameMode.ts`, `assets/scripts/game/dialogs/TextUtil.ts` — включение режима и правила.
- `assets/resources/config/game-config.json`, `Config.d.ts`, `ConfigValidator.ts`.
- Тесты: `tests/board.test.ts`, новые `match3-resolver.test.ts`, `match3-cascade.test.ts`, `board-controller-swipe.test.ts`, `golden-session.test.ts`.

