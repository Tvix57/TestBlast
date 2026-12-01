# План внедрения режима Match-3

## 1. Что уже сделано в этом шаге

- `GameMode` — enum (`Blast`, `Match3`); каталог пунктов меню вынесен в UI-слой (`GameModeOptions`).
- `GameSession` не создаётся в `GameContext` заранее: сессию создаёт `GameSessionFactory` только после выбора режима в главном меню.
- `GameSession` реализована как контейнер инструкций (Processor): хранит наборы способов взаимодействия с тайлами, целей, условий победы/проигрыша и проверки доступности хода.
- `GameSessionFactory` по `GameMode` собирает `IGameSessionInstructions` и помещает их в `GameSession`; режим нигде дальше не хранится.
- `GameContext` не хранит `GameMode` и не управляет уровнями: `NextLevel`, `RestartLevel`, `LoadField` — методы `GameSession`.
- Главное меню (`MainMenuDialog`) с выбором режима; кнопка `Match3` пока недоступна.
- Стартовый диалог открывается после выбора режима и знает, для какого режима показывает правила.
- Пауза (`PauseDialog`) открывается кнопкой в правом верхнем углу игрового поля (`MainScene.prefab` → `PauseButton`).
- На стартовом, паузном и финальном диалогах есть кнопка «В ГЛАВНОЕ МЕНЮ».
- Возврат в меню создаёт новый `GameSession` (после победы — следующий уровень, иначе — тот же уровень с новым вариантом поля) и снова показывает меню.
- `Match-3` уже присутствует в каталоге, но помечен `Available: false`: кнопка видна, но не запускает матч.

Сущности поля (`Board`, `Tile`, `Cell`, `GameSession`, бустеры, `BoardView`, `TileView`) остаются общими. Меняется только стратегия хода.

## 2. Целевая механика Match-3

- Клик по тайлу **не убирает** тайлы. Клик может только выделить тайл (подсказка для игрока).
- Свайп соседнего тайла меняет их местами.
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
- `Match3TurnResolver` пока заглушка: свайп и бустеры отклоняет база, `TryShuffle → true`, `EnsureStart` — TODO (п. 3.3).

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
   - вернуть `Accepted: true` со шагами `[Swap(first, second), Swap(first, second)]`, чтобы вид проиграл обмен туда-обратно;
   - ход не тратить, каскад не запускать;
   - дополнительно можно вызвать `BoardView.PlayInvalid` на обоих тайлах после анимации.
5. Если линии есть:
   - добавить в шаги `Swap`;
   - `MovesCounter.Spend()`;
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

- `SuperTileSpawner` расширить: учитывать не только размер группы, но и форму линии (3/4/5, горизонталь/вертикаль/пересечение).
- В match-3 супер-тайл появляется в клетке обмена или на пересечении линий.
- Бустеры, целящиеся в клетку, работают как сейчас: очистка области, затем падение/рефилл и каскад линий.
- Парный бустер (`BoosterTargeting.Pair`) в match-3 должен проверять линии, а не `FindGroup`. Для blast оставить текущее поведение.

### 3.6. Ввод: свайпы

- В `IBoardView` добавить `SetSwipeHandler(handler: (from: ICell, to: ICell) => void)`.
- `TileView` запоминает точку `TOUCH_START`, в `TOUCH_END` считает смещение.
- `BoardController` по доминирующей оси (`dx`/`dy`, порог в пикселях) вычисляет соседнюю клетку и вызывает `SetSwipeHandler`.
- Если смещение меньше порога — это клик, вызывается существующий `ClickHandler`.
- `GameController`:
  - `OnCellClick` для `GameMode.Blast` — текущий `session.ClickCell`;
  - `OnCellClick` для `GameMode.Match3` — только выделение тайла, без удаления;
  - `OnCellSwipe` — `session.SwapCells(from, to)`.
- `BoardView.Lock/Unlock` во время анимации обмена и каскада уже есть.

Альтернатива для более надёжных свайпов: слушать касания на ноде `Board`, переводить координаты в строку/столбец через `BoardLayout`, а не полагаться на то, что `TOUCH_END` придёт на стартовый тайл. Решение выбрать на этапе реализации; интерфейс `SetSwipeHandler` остаётся тем же.

### 3.7. UI и настройки

- В `GAME_MODES` переключить `Match3.Available` в `true` после готовности логики.
- `TextUtil.BuildRules(game, GameMode.Match3)` уже есть; при необходимости дополнить строку про каскады и супер-тайлы.
- В `game-config.json` добавить необязательную секцию `match3` (или `modes.match3`) с параметрами:
  - `targetScore`, `movesLimit`, `timeLimitSeconds`;
  - `minRunSize` (по умолчанию `board.minGroupSize`);
  - `maxCascadeSteps`.
- `ConfigValidator` валидирует новые поля как необязательные; старые конфиги остаются рабочими.

## 4. Пошаговый план работ

1. **`Board` + линии, без изменения blast.**
   - `FindRuns`, `FindMatches`, `HasMatch`, `HasPossibleSwap`.
   - Тесты на горизонталь, вертикаль, пересечение, супер-тайлы, пустые/заблокированные клетки.
   - Критерий: все старые тесты blast зелёные.

2. **Инструкции хода.**
   - Enum `GameMode`, `GameSessionFactory` и `IGameSessionInstructions` с blast/match-3 наборами уже есть.
   - Инструкции — тонкие адаптеры: `Match3SwapInstruction` и остальные вызывают `context.Resolver`, режимную логику несёт `Match3TurnResolver`.
   - Тесты: у blast `ClickCell` работает, `SwapCells` отклоняется; у match-3 наоборот.

3. **Валидный/невалидный обмен.**
   - Свайп соседних клеток, возврат при отсутствии линии, списание хода только за валидный обмен.
   - Тесты на диагональ, границы поля, пустые клетки.

4. **Каскады, очки, супер-тайлы.**
   - Общий `TurnFlow` для удаления/очков/падения/рефилла уже выделен — match-3 переиспользует его.
   - Повторные линии после рефилла, защита от зацикливания.
   - Тесты: очки за линию 3/4/5, пересечение, каскад из двух линий.

5. **Стартовое поле и перемешивание.**
   - Заполнение без готовых линий, `HasPossibleSwap`, перемешивание при отсутствии ходов.
   - Тесты на детерминированном seed, включая «нет возможных обменов → Lose».

6. **Ввод и вид.**
   - `SetSwipeHandler` в `IBoardView`, `TileView`, `BoardController`.
   - Ветвление `GameController` по `GameSession.Mode`.
   - Тесты `BoardController` на преобразование направления в соседнюю клетку; фейки view дополнить методом.

7. **Бустеры и супер-тайлы в match-3.**
   - Парный бустер через линии, формы супер-тайлов, каскады после бустеров.
   - Тесты на совместимость всех бустеров в обоих режимах.

8. **UI и релиз.**
   - Включить `Match3.Available`.
   - Проверить стартовые/паузные/финальные диалоги в обоих режимах.
   - `npm run verify`, golden-session тест для match-3, ручной прогон на web-сборке.

## 5. Основные риски

- **Flood-fill vs линии.** Нельзя менять `FindGroup`; иначе blast и парный бустер изменят поведение. Для match-3 — только новые методы.
- **Возврат невалидного обмена.** Нужно, чтобы вид получил два `Swap`-шага, а `MovesCounter` не потратил ход. Иначе тайлы «залипнут» в неправильном состоянии.
- **Каскады.** Обязателен лимит итераций и проверка победы/поражения после каждого шага.
- **Свайпы на границе тайлов.** Per-tile `TOUCH_END` может не сработать, если палец ушёл на соседний тайл; при проблемах перейти на обработчик ноды `Board` с пересчётом координат.
- **Детерминизм.** Все новые ветки shuffle/refill должны использовать `Random`, а тесты — фиксированный seed.
- **Старые сохранения/конфиги.** Новые поля конфига делать необязательными.

## 6. Файлы, которые будут затронуты

- `assets/scripts/core/Board.ts` — линии и возможный обмен.
- `assets/scripts/core/blast/BlastTurnResolver.ts` — «голова» хода blast (клик, бустеры, перемешивание); общие операции уже вынесены в `assets/scripts/core/turn/TurnFlow.ts`.
- `assets/scripts/core/turn/TurnResolver.ts` — `ITurnResolver` (стратегия хода) и база с отклонением чужих действий; реализацию выбирает `IInstructionsFactory.CreateResolver`.
- `assets/scripts/core/GameSession.ts`, `GameContext.ts`, `GameLevelBuilder.ts` — `SwapCells` и каскады.
- Уже добавлены: `assets/scripts/core/GameMode.ts`, `assets/scripts/core/gameinstructions/` (`GameInstructions.ts`, `GameInstructionInterfaces.d.ts`, `IInstructionsFactory.d.ts`), `GameSessionFactory.ts`, `assets/scripts/core/match3/Match3TurnResolver.ts`.
- Новые: реализация свайпа/каскадов в `Match3TurnResolver` (инструкции остаются адаптерами).
- `assets/scripts/core/SuperTileSpawner.ts`, `BoosterRules.ts` — супер-тайлы/парный бустер.
- `assets/scripts/game/GameController.ts`, `controllers/BoardController.ts`, `TileView.ts`, `BoardView.ts`, `IBoardView.ts`.
- `assets/scripts/core/GameMode.ts`, `assets/scripts/game/dialogs/TextUtil.ts` — включение режима и правила.
- `assets/resources/config/game-config.json`, `Config.d.ts`, `ConfigValidator.ts`.
- Тесты: `tests/board.test.ts`, новые `match3-resolver.test.ts`, `match3-cascade.test.ts`, `board-controller-swipe.test.ts`, `golden-session.test.ts`.

