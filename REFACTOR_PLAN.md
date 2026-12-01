# План оптимизации TestBlast (временный чеклист)

> Временный рабочий документ: ведём его, пока идёт рефакторинг. Когда все пункты
> закрыты — удалить. Источник правил и обязательных проверок — [AGENTS.md](AGENTS.md).

Статусы: `[ ]` — не сделано · `[x]` — сделано · `[~]` — отложено осознанно.

## Проверки после каждого шага

```bash
npm run typecheck:assets
npm run typecheck:test
npm test
npm run build:web   # только если менялись ассеты, сцены или prefab-структура
```

Контроль правила «функции принадлежат классам»:

```bash
grep -R "^export function \|^function " assets/scripts
```

## Целевая архитектура (согласовано)

Игра — «доска и тайлы»: способы взаимодействия общие, режимы отличаются правилами их использования.
Значит вариация должна быть ровно в одной точке — в стратегии хода, а не в копипасте классов.

- **Общее ядро** — `Board`, `Tile`, `Cell`, `TurnFlow` (удаление, очки, цепочки супер-тайлов, падение, рефилл, шаффл),
  счётчики, таймер, `ScoreCalculator`, `SuperTileSpawner`. Режимных веток внутри нет.
- **Strategy** — `ITurnResolver` (наследники `TurnFlow`): какие взаимодействия есть и что они делают,
  подготовка старта, «есть ли ход». Новый режим = один наследник.
- **Dispatcher** — единственный вход `GameSession.Interact(intent)`: проверка жизненного цикла + членство типа
  в словаре режима (`Interactions: TileInteractionType[]`, данные) → `ITurnResolver.Execute(intent)` маршрутизирует
  намерение на обработчик (`Click` / `Swap` / `UseBooster` / позже `Merge`). Отказ = отсутствие типа в словаре,
  а не класс-заглушка с `return REJECTED_OUTCOME`.
- **Правила** — `Goals` / `WinConditions` / `LoseConditions` остаются объектами: они ортогональны механике
  и варьируются независимо от режима.
- **Прогрессия уровней** — не стратегия: одна формула `GameSession.ProgressAfter(result)`, сессия остаётся владельцем.

Поток одного действия:

```
вид/жест → GameController → GameSession.Interact(intent)
          → ITurnResolver.Execute(intent) → TurnFlow / Board → ITurnOutcome { Steps, Accepted } → вид
```

Стоимость нового режима:

| Часть | Blast | Match-3 | Merge |
|---|---|---|---|
| Наследник `TurnFlow` | есть | линии + каскады | слияние пары тайлов |
| Словарь `Interactions` | Click, UseBooster | Swap, UseBooster | Merge, UseBooster |
| `Board` | есть | + `FindRuns` / `HasPossibleSwap` | + `MergeTiles` |
| `GameSession`, builder, контроллер | — | без изменений | без изменений |

Что не трогаем: `core/Dispatcher.ts` — это шина наблюдателей счётчиков и таймера, а не диспетчеризация хода;
`Board.FindGroup` — от неё зависят blast и парный бустер.

## Сделано

- [x] Поражение «ходы кончились» сведено к одному источнику: `MovesExhaustedLoseCondition.IsSatisfied` → `!context.Moves.CanSpend()`; `tests/game-instructions.test.ts` использует реальный `MovesCounter` вместо мока `{ IsEnabled, Left }`.
- [x] `InstructionOutcome` (класс с единственным статиком) заменён на константу `REJECTED_OUTCOME` в `core/InstructionTypes.ts`; обновлены все 8 мест вызова (файлы-адаптеры `BlastInstructions`/`Match3Instructions` удалены на шаге 5).
- [x] Удалён мёртвый `GameInstructions.Rejected()` и его импорты; фасад `GameInstructions` реэкспортирует `REJECTED_OUTCOME`.
- [x] Удалён дубль `GameSession.rejectOutcome()`; `ClickCell` / `SwapCells` / `UseBooster` используют `REJECTED_OUTCOME` (после шага 5 отказ идёт через `Interact` + `REJECTED_OUTCOME` стратегии).
- [x] `GameSession.findInteraction`: `filter(...)[0] || null` → `Interactions.find(...) || null` — без лишней аллокации массива и полного прохода.
- [x] `applyOutcome` принимает `ITurnOutcome`; `ITurnResult extends ITurnOutcome` — шапка `Steps` / `Accepted` больше не дублируется.
- [x] `GameSessionBuilder.Create` без `switch`/`default`: режим → фабрика через реестр `GameModeFactories.Resolve` (рядом с фабриками в `core/gameinstructions/GameInstructions.ts`). Неизвестный режим бросает ошибку вместо тихого отката в Blast; покрыто тестом.
- [x] `GameSession.BoosterConfig` удалён (был чистым делегатом к `Rules.Config`): тесты переведены на продовый путь `session.Rules.Config` (`game-context` ×3, `game-session-factory`, `golden-session`), неиспользуемый импорт `IBoosterConfigFile` убран.
- [x] `GameSession.GetInstructions()` удалён (отдавал клон инструкций, в проде 0 вызовов): проверки заменены на `session.GetInstructionsFactory() instanceof Blast/Match3InstructionsFactory`, `session.Goals` и поведенческие `Start()` + `CheckEndGame()`; `GameInstructions.Clone` остаётся — его использует конструктор `GameSession`.

## Шаг 4. Прогрессия одной формулой `[x]`

`core/GameSession.ts`: `NextLevel()` = `Level + 1` / `FieldVariant 0`, `RestartLevel()` = `Level` / `FieldVariant + 1`,
а `MainSceneController.returnToMainMenu()` (`:125-127`) повторяет ту же формулу руками (`won ? …`).

Действие: одна политика — `ProgressAfter(result): ILevelInfo` (`{ Level, FieldVariant }`) в `GameSession`,
`NextLevel`/`RestartLevel` делегируют ей, контроллер читает `session.ProgressAfter(session.Result)`.
Владение не переносим (см. `MATCH3_PLAN.md` п. 1 и запрет в `tests/game-context.test.ts`).
Тесты: `tests/game-context.test.ts` (+1), `tests/main-scene-controller.test.ts` — без правок ожиданий.

## Шаг 5. Единый вход взаимодействий (Strategy + Dispatcher) `[x]`

- **5.1 Диспетчер намерений** — `core/InstructionTypes.ts`: `IInteraction { Type; Cells; Booster? }`,
  `TileInteractionType` + `UseBooster`. `core/turn/TurnResolver.ts`: `ITurnResolver.Execute(intent)` маршрутизирует
  намерение на `Click(cell)` / `Swap(a, b)` / `UseBooster(type, cells)`; обработчики `protected`, база отклоняет.
- **5.2 Словарь вместо адаптеров** — `IGameSessionInstructions.Interactions: TileInteractionType[]` (данные режима).
  Удалить `core/blast/BlastInstructions.ts`, `core/match3/Match3Instructions.ts` (+ их `.meta`), реэкспорты в
  `GameInstructions.ts` и 4 интерфейса-адаптера в `GameInstructionInterfaces.d.ts`. Отказ режима = отсутствие типа в словаре.
- **5.3 Playability и Start — в стратегию** — `ITurnResolver.HasAvailableMove()` / `EnsureStart()` / `TryShuffle()`;
  `GameSession.ResolveTurnEnd` и `Start` вызывают резолвер; `IPlayabilityInstruction`/`IStartInstruction` удаляются.
- **5.4 Один вход в сессии** — `GameSession.Interact(intent)` + тонкие обёртки `ClickCell`/`SwapCells`/`UseBooster`
  (сохраняет тестовые вызовы и `GameController`); `findInteraction` удаляется.
- Тесты: `tests/game-instructions.test.ts` переписать на поведение (сейчас проверяет `instanceof` адаптеров);
  `tests/turn-resolver.test.ts` — сигнатура `Click(cell)`.
  Регрессионная сетка без правок: `game-blast`, `game-end`, `game-super-tile`, `game-shuffle`, `golden-session`.

Сделано: диспетчер в `TurnResolver.Execute` + `protected` обработчики; словарь `Interactions` вместо адаптеров
(−2 файла-адаптера, −4 интерфейса, −10 классов); `EnsureStart`/`HasAvailableMove`/`TryShuffle` в стратегии;
`GameSession.Interact` + три обёртки. Тесты: `game-instructions` переписан на словарь/поведение резолвера,
`turn-resolver` — на `Execute`/`Interact` (вместо прямых `Click/Swap/UseBooster`).

## Шаг 6. `MatchTimer` создаётся один раз `[x]`

`core/GameSessionBuilder.ts`: поле `new MatchTimer(0)`, а также `new` в `addTargetTime` и в `addTimeLimit`.
Действие: создавать один раз в `build()` из финальных `_timeLimitSeconds` / `_now`.
Правило «цель по времени задаёт лимит, если лимит ещё не задан» сохранить, иначе изменится баланс.
Тесты: `game-session-builder`, `game-context`, `match-timer` — без правок.

Сделано: поле `_timer` убрано, таймер создаётся в `build()`; `addTargetTime`/`addTimeLimit` пишут только `_timeLimitSeconds`, поведение прежнее.

## Шаг 7. `IRandom` — инстанс на сессию `[x]`

`core/Random.ts` (`private static _state`), `Reset` в конструкторе `GameSession`; генератор используется
в `Board` (`CreateRandomTile`, перемешивание) и `SuperTileSpawner.PickType`. Скрытое глобальное состояние
связывает сессии и мешает детерминизму/параллельным тестам.
Действие: `IRandom { Reset; Next; NextInt }` — инстанс на сессию, `Random` остаётся дефолтной реализацией.

Сделано: `IRandom` + `Random implements IRandom` (состояние — поле экземпляра); `Board(config, random)`,
`SuperTileSpawner(board, rules, random)`; генератор доезжает до стратегии через `ITurnResolverParts.Random`
и создаётся в `GameSessionBuilder` (`new Random()` + `Reset(setup.Seed)`) — `GameSession` сид не трогает.
Тесты: `createRandom(seed)` в `helpers`, набор `Random` в `infrastructure` переписан на экземпляры,
`board`/`game-level-builder` без статики, +1 тест «поле зависит только от сида сессии».

## Шаг 8. Хвост `[x]`

- `REJECTED_OUTCOME.Steps` заморожен (`NO_STEPS` + `Object.freeze`), покрыто тестом на `push`.
- `Match3TurnResolver.TryShuffle → true` — единственная оставшаяся заглушка режима (TODO 3.3 в доке класса).

## Отложено осознанно

- [~] **`Dispatcher.RemoveAll()` + `AbstractDispatcher.RemoveAll()`** — `core/Dispatcher.ts`: в проде 0 вызовов, только `tests/infrastructure.test.ts`. Решение пользователя (шаг 3.1): не трогаем.
  `Dispatcher.RemoveObserver()` **не** удалять — он жив через `AbstractDispatcher.RemoveHandler` (`HudController`, `BoostersController`).
- [~] **`canPlay()` без гейта `Moves.CanSpend()`** — защитная проверка отложена по решению пользователя.
- [~] **Механика Match-3** (`MATCH3_PLAN.md`): линии, каскады, свайпы. Общие места (`TurnFlow`, `Board`) к переиспользованию готовы; режим помечен `Available: false` в `GAME_MODE_OPTIONS`.
- [~] **`TextUtil.BuildRules` — `switch` по `GameMode`** (`game/dialogs/TextUtil.ts`, дефолт `GameMode.Blast`): слой вида, приоритет низкий.

## Приоритетный порядок

1. ✅ `findInteraction` → `.find`; `applyOutcome` → `ITurnOutcome` (+ `ITurnResult extends ITurnOutcome`).
2. ✅ Реестр `GameModeFactories` + `GameSessionBuilder.Create` без `switch`/`default`.
3. ✅ Чистка API: `BoosterConfig` и `GetInstructions()` удалены; `RemoveAll` отложен по решению.
4. ✅ Шаг 4 — прогрессия одной формулой (`ProgressAfter`), контроллер только читает.
5. ✅ Шаг 5 — единый вход взаимодействий: одна точка вариации режима (Strategy + Dispatcher).
6. ✅ Шаг 6 (`MatchTimer`) → шаг 7 (`IRandom`) → шаг 8 (хвост).
7. Дальше — механика Match-3 по `MATCH3_PLAN.md` (этапы 3.2–3.4): меняется только `Match3TurnResolver` и `Board`.

## Журнал

- 2026-11-27 — создан чеклист; зафиксировано сделанное (см. «Сделано») и остаток аудита.
- 2026-11-27 — шаг 1: `findInteraction` → `.find`, `applyOutcome` → `ITurnOutcome`, `ITurnResult extends ITurnOutcome`. Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/366 ✅.
- 2026-11-27 — шаг 2: `GameSessionBuilder.Create` без `switch`/`default`; добавлен `GameModeFactories.Resolve` + тест на неизвестный режим. Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/367 ✅.
- 2026-11-27 — шаг 3: удалены `GameSession.BoosterConfig` (тесты → `Rules.Config`) и `GameSession.GetInstructions` (режим → `GetInstructionsFactory`, цели → `Goals`, победа/поражение → поведенческие `Start` + `CheckEndGame`, +2 теста); `RemoveAll` не тронут по решению пользователя. Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/369 ✅.
- 2026-11-27 — шаг 4: `ILevelInfo` + `GameSession.ProgressAfter(result)`; `NextLevel`/`RestartLevel` идут через него, `MainSceneController.returnToMainMenu` больше не повторяет формулу; +1 тест в `game-context`. Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/370 ✅.
- 2026-11-27 — шаг 5: Strategy + Dispatcher. `IInteraction` + `TileInteractionType.UseBooster`; `ITurnResolver.Execute` маршрутизирует намерение на `protected Click/Swap/UseBooster`, база отклоняет всё непереопределённое; `IGameSessionInstructions` = `{ Interactions: TileInteractionType[], Goals, WinConditions, LoseConditions }`; удалены `BlastInstructions`/`Match3Instructions` (+ `.meta`), их реэкспорты и 4 интерфейса-адаптера (−10 классов); playability/start переехали в резолвер (`HasAvailableMove`/`EnsureStart`/`TryShuffle`), `GameSession.Interact` + обёртки `ClickCell`/`SwapCells`/`UseBooster`, `findInteraction` удалён. Тесты: `game-instructions` переписан на поведение, `turn-resolver` — на `Execute`/`Interact`. Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/371 ✅, `build:web` ✅.
- 2026-11-27 — шаг 6: `MatchTimer` создаётся один раз в `build()` (поле `_timer` и `new` в `addTargetTime`/`addTimeLimit` убраны); логика лимитов не менялась. Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/371 ✅.
- 2026-11-27 — шаг 7: `IRandom` + экземпляр генератора на сессию (`Random implements IRandom`), `Board`/`SuperTileSpawner` получают его через `ITurnResolverParts.Random`, сид задаёт `GameSessionBuilder`, `GameSession` сид не трогает; тесты переведены на `createRandom`, +2 теста (независимость экземпляров, поле зависит только от сида). Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/373 ✅.
- 2026-11-27 — шаг 8: `REJECTED_OUTCOME.Steps` заморожен + тест на `push`; `TryShuffle → true` остался единственной заглушкой режима. Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 45/374 ✅, `build:web` ✅.
- 2026-12-01 — источник времени стал зависимостью, а не колбэком: `core/TimeSource.ts` (`ITimeSource` + `SystemTimeSource`), `MatchTimer(limit, time)` без дефолтной лямбды; `now?: () => number` убран из `addTargetTime`/`addTimeLimit`, `GameSessionFactory.Create`/`CreateLike` и `IGameSessionBuilder.CreateLike` — часы владеет фабрика (`GameSessionFactory(levelBuilder, boosterConfig, time)`, `GameContext` — 5-й необязательный параметр) и больше не теряются на `NextLevel`/`RestartLevel`/`LoadField`. Тесты: `createClock().source` / `modelClock()`, +4 теста (`game-session-factory` ×3 — таймер по часам фабрики, `CreateLike`, `NextLevel`; `game-context` ×1 — часы контекста). Проверки: `typecheck:assets` ✅, `typecheck:test` ✅, `npm test` 46/384 ✅; `build:web` не выполнялся — проект открыт в Cocos Creator, CLI-экземпляр завершился без сборки (`build/` и `temp/` не обновлены), сцен/prefab-структуры правка не касается.

