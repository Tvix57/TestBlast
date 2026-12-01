# План правок по ревью TestBlast (рабочий документ)

> Черновик от 2026-12-01. Повод — ревью текущего кода: семь претензий к архитектуре и качеству
> реализации. Здесь они зафиксированы, сопоставлены с фактами в коде и разложены на фазы.
>
> Пользователь ещё заканчивает ревью: после его замечаний этот документ перечитывается и правится,
> поэтому статусы фаз пока не выставлены — все пункты `[ ]`.
>
> Источник обязательных правил и проверок — [AGENTS.md](AGENTS.md). Связанные документы:
> [REFACTOR_PLAN.md](REFACTOR_PLAN.md) (шаги 1–8 закрыты), [MATCH3_PLAN.md](MATCH3_PLAN.md)
> (механика match-3, отдельный трек).

Статусы: `[ ]` — не сделано · `[x]` — сделано · `[~]` — отложено осознанно · `[?]` — ждёт решения Пользователя.

## Как пользоваться документом

- Претензии ревью — Часть 1. Формулировки записаны так, как они поняты при разборе кода;
  после ревью Пользователя формулировки сверяются дословно.
- Факты — Часть 2: конкретные файлы, строки и размеры, чтобы каждая претензия проверялась, а не принималась на веру.
- Решение — Часть 3 (целевая архитектура) и Часть 4 (фазы). Фаза = один заход с зелёными проверками.
- Открытые вопросы — Часть 7. Их надо закрыть до старта соответствующей фазы.

## Проверки после каждой фазы

```bash
npm run typecheck:assets
npm run typecheck:test
npm test
npm run build:web   # только если менялись ассеты, сцены или prefab-структура
```

Правило «функции принадлежат классам»:

```bash
grep -R "^export function \|^function " assets/scripts   # совпадений быть не должно
```

Известное ограничение: `npm run verify` сейчас не выполняется целиком — `package.json` вызывает
`python3 tools/validate-assets.py`, а такого файла в `tools/` нет (там только `build-web.mjs`,
`prepare-pages.mjs`, `publish-pages.mjs`). Контракт ассетов держим на `tests/assets.test.ts`.
Восстановление скрипта — вне рамок этого плана.

Правило мет: каждый новый `.ts` под `assets/` должен иметь соседний `.meta` с уникальным uuid
(`tests/assets.test.ts` → `collectScriptClasses` проверяет наличие меты у каждого скрипта).
Интерфейсы поэтому предпочтительно держать в `.d.ts` (как `core/turn/TurnResult.d.ts`), а `.ts`
добавлять через Cocos-редактор либо с готовой метой.

## Часть 1. Претензии ревью (как зафиксированы)

| № | Претензия | Как понято | Где подтверждается |
|---|---|---|---|
| 1 | Раздутый `TurnResolver` | Алгоритм одного хода размазан по трём уровням наследования; один класс одновременно валидирует вход, считает очки, спавнит супер-тайлы и обрабатывает бустеры | `core/turn/TurnResolver.ts`, `core/turn/TurnFlow.ts`, `core/blast/BlastTurnResolver.ts` |
| 2 | Логика через `switch` в `BoardController` | Контроллер доски диспетчеризует шаги хода через `switch`, из-за чего он же и содержит всю анимационную реализацию каждого шага | `game/controllers/BoardController.ts:180` |
| 3 | Размазанные фичи | Одна игровая фича (цепочка супер-тайлов, очки, рефилл, шаффл, бустеры) разорвана между несколькими файлами; нет модуля, который целиком отвечает за фичу | `TurnFlow`, `BlastTurnResolver`, `SuperTileSpawner`, `ScoreCalculator` |
| 4 | Колбэки при живом `Dispatcher` | В ядре есть `AbstractDispatcher`, но слой вида и контроллеры общаются полями-колбэками и позиционными замыканиями: два разных способа доставки события на одну задачу | `TileView.ClickHandler`, `BoardController._clickHandler`, `GameController.OnFinished`, `MatchTicker` (4 колбэка) |
| 5 | Состояния через `if` вместо машины состояний | Статус игры и доски выражен булевыми флагами и проверками `if` в нескольких местах; переходы нигде не описаны явно | `GameSession._state/_paused`, `BoardController._activity`, `GameController._busy/_finishNotified` |
| 6 | Монолитный `TileView` | В компоненте тайла смешаны привязка модели, работа с атласом, хит-тест и восемь анимаций с магическими числами | `game/TileView.ts` |
| 7 | Медленные и простые визуалы | Шаги хода проигрываются строго последовательно, длительности большие, отклика на очки и появление супер-тайла нет, easing зашит в код | `assets/resources/config/game-config.json` → `animation`, `BoardController.PlaySteps` |

## Часть 2. Что подтверждено в коде

Замеры по рабочему дереву: `assets/scripts` — 6189 строк; в `tests/` 46 файлов `*.test.ts` (+`helpers.ts`).

| № | Факт | Детали |
|---|---|---|
| 1 | Конвейер хода = 477 строк и три уровня наследования | `TurnResolver.ts` 93 (маршрутизация намерения) → `TurnFlow.ts` 190 (цепочка, очки, удаление, падение, рефилл, шаффл) → `BlastTurnResolver.ts` 176 (клик, два вида бустеров) / `Match3TurnResolver.ts` 18 (заглушка). `BlastTurnResolver.Click` :22–54, `usePairBooster` :83–125, `useCellBooster` :127–149. |
| 2 | `switch` по шагу и вся анимация шагов — в контроллере | `BoardController.ts` 438 строк: `switch (step.Type)` :180; `playBlast/blastCells/spawnSuper` :196–241; `playDropTiles` :243–256; `playRefill` :258–270; `playShuffle` :272–285; `playSwap` :287–318; карта «клетка↔вид» :320–437. Всего в проекте три `switch`: этот, `TurnResolver.ts:56` (по намерению) и легитимный разбор типа в `core/Cell.ts`. |
| 3 | Фичи разорваны | Цепочка супер-тайлов — `TurnFlow.resolveChain` :108–152; очки — `ScoreCalculator` + склейка в `TurnFlow.applyBlast` :63–71; спавн супер-тайла — `SuperTileSpawner` (вызывается из `TurnFlow`); падение/рефилл — `TurnFlow.dropTilesAndRefill` :154–163; шаффл — `TurnFlow.shuffleUntilAvailable` :166–181 + `BlastTurnResolver.TryShuffle/EnsureStart` :67–81; бустеры — `BlastTurnResolver` :83–149. Одна фича живёт в 3–4 файлах. |
| 4 | Колбэки рядом с `Dispatcher` | Работает: `AbstractDispatcher` (`ScoreCounter`, `MovesCounter`, `MatchTimer`, `BoosterInventory`) + `HudController`/`BoostersController` implements `I*Handler`. Не приведено: `BoardController._clickHandler` :23/:38, `TileView.ClickHandler` :16/:185–189, `BoardView.forwardTileClick` :165, `BoostersView._clickHandler` :20/:79–83, `GameController.OnFinished` :10/:152, `MainSceneController._pauseHandler` :21/:191–213, `MatchTicker` — четыре колбэка в конструкторе :19–30, `DialogsController` — 3–4 позиционных замыкания на диалог (:25, :44, :61, :79). |
| 5 | Состояния через `if` | `GameSession`: `_state` :65, `_paused` :67, проверки :212, :224, :266 (`IsPlaying = Playing && !paused`), :294, :321. `BoardController`: enum `BoardActivity` :12–17, `_activity` :27, проверки :47, :118, :145, :171, генерация `_token` :28. `GameController`: `_busy`/`_finishNotified` :15–16, проверки :35, :45, :56, :148. `MainSceneController`: `State !== Playing` :67, :136, :179. |
| 6 | `TileView` 190 строк | Анимации :115–179 (`MoveTo`, `PlayBlast`, `PlaySpawnFall`, `PlayAppear`, `PlayInvalid`, `PlayShuffleMove`, `PlaySuperSpawn`, `PlaySelected`), `playTween` :181, клик :185–189, атлас/кадры :78–113, размеры :57–63, позиция :69. Магические числа: `0.35/0.65` и `0.05` :130–131, `0.85` :137, `0.9` :159, `1.2` :169; ещё `0.03` в `BoardController:203`. |
| 7 | Визуалы медленные и «плоские» | `game-config.json` → `animation`: swap 0.18, fall 0.26 (`fallEasing: quadIn`), blast 0.24 + stagger 0.02 + `blastScale 1.3`, spawn 0.32, superSpawn 0.36, shuffle 0.45, boardAppear 0.25/0.012, invalidShake 0.3/8. `PlaySteps` :125–132 строит шаги строго последовательно, `playBlast` :196–211 — тоже (primary → chain → spawn). Оценочно 1.2–1.5 с на ход. Нет отклика на очки (`IBlastStep.Points` нигде не показывается). Easing, кроме `fallEasing`, зашит в коде: `quadOut/quadIn/backOut/quadInOut` в `TileView` :127–171, `'quadInOut'` в вызовах `MoveTo` — `BoardController:311/:315`, дефолт `'quadOut'` в сигнатуре `MoveTo` :115. |

## Часть 3. Целевая архитектура (куда идём)

```
вид/жест → GameController → GameSession.Interact(intent) → ITurnResolver.Execute(intent)
          → TurnPipeline (композиция фич хода) → Board/ScoreCounter/MovesCounter
          → ITurnOutcome { Steps } → StepPlayerRegistry → TileView/TileAnimator
```

- **Ход** — маршрутизатор намерений + композиция независимых фич (`ChainFeature`, `BlastFeature`,
  `RefillFeature`, `ShuffleFeature`, `BoosterFeature`). Режим задаёт только «голову» хода.
  `TurnFlow` как базовый класс исчезает.
- **Проигрывание шагов** — реестр `TurnStepType → ITurnStepPlayer`; контроллер доски только
  оркестрирует (токен, активность, выделение, метрики), карта «клетка↔вид» живёт в `TileStage`.
- **Состояния** — три явные машины: фазы сессии (`SessionPhase`: `Waiting/Playing/Paused/Finished`), активность доски
  (`Idle/Building/Playing/Invalid`), поток матча (`Ready/Turn/Finished`). Публичные API сессии,
  вида и контроллеров не меняются — меняется реализация проверок.
- **События** — один способ доставки: узкий порт-интерфейс для направления «наружу» и
  `AbstractDispatcher` для «многим наблюдателям». Полей-колбэков (`OnXxx`, `SetXxxHandler`) не остаётся;
  исключение — `Configure` диалога, который раскрашивает вид.
- **Тайл** — `TileView` = тонкий фасад (привязка модели + клик), `TileBody` = атлас/кадр/размер,
  `TileAnimator` + классы в `game/tile/animations/*` = по одной анимации на класс. Префаб не меняется.
- **Анимационные параметры** — только из конфига, вместе с easing; шаги внутри хода перекрываются
  по времени, а не идут строго последовательно.

## Часть 4. Фазы

### Фаза 0. Страховочная сетка `[ ]`

Перед правками поведения нужны тесты, фиксирующие **текущее** поведение — иначе непонятно, что рефакторинг
ничего не сломал.

- [ ] Закоммитить рабочее дерево: `git status --porcelain` на момент составления документа показывал
  111 изменённых/новых файлов (префабы, `GameSession.ts`, `GameMode.ts`, `GameSessionBuilder.ts.meta`
  и др.) — фазы поверх грязного дерева не откатываются, а диф правок теряется среди чужих.
- [ ] `tests/turn-steps-parity.test.ts` — для 5–6 фиксированных сидов сравнить `Steps` (типы шагов + клетки)
  хода blast-клика и парного бустера с эталоном. Заменяет «эталон = старый код» при разборе резолвера.
- [ ] `tests/board-step-players.test.ts` — контракт «игрок шага получил шаг и вернул промис» на фейках
  `createBoardStage()` / `createTileView()` из `tests/helpers.ts`.
- [ ] `tests/session-state-machine.test.ts` — таблица переходов `Waiting→Playing→Paused→Finished` с запретами
  (пауза после финиша, повторный старт).
- [ ] Записать в «Журнал» baseline проверок (`typecheck:assets`, `typecheck:test`, `npm test`).

### Фаза 1. Ход: композиция фич вместо наследования `[ ]`

Закрывает претензии 1 и 3.

Новые файлы:

```
core/turn/TurnContext.ts              // board/rules/turnRules/score/moves/boosters/hooks/random/spawner
core/turn/features/ChainFeature.ts    // из TurnFlow.resolveChain
core/turn/features/BlastFeature.ts    // из TurnFlow.applyBlast/collectCells/removeCells
core/turn/features/RefillFeature.ts   // из TurnFlow.dropTilesAndRefill
core/turn/features/ShuffleFeature.ts  // из TurnFlow.shuffleUntilAvailable + HasAvailableMove
core/turn/features/BoosterFeature.ts  // из BlastTurnResolver.usePairBooster/useCellBooster
core/turn/TurnPipeline.ts             // композиция фич + accepted()/rejected()
core/blast/BlastClickFeature.ts       // из BlastTurnResolver.Click: какая группа снимается первой
```

Контракт фичи (все методы — на классах, свободных функций нет):

```ts
export interface ITurnFeature {
    Apply(context: ITurnContext, steps: ITurnStep[]): void;
}

export class TurnPipeline {
    constructor(private _features: ITurnFeature[]) {}

    public Run(context: ITurnContext): ITurnStep[] {
        const steps: ITurnStep[] = [];
        this._features.forEach((feature) => feature.Apply(context, steps));
        return steps;
    }
}
```

- [ ] `switch (intent.Type)` в `TurnResolver.ts:56` → реестр обработчиков, собираемый из словаря режима
  `IGameSessionInstructions.Interactions` (`Register(type, handler)` + `Execute` по `Map`).
- [ ] `BlastTurnResolver` становится «головой» режима на 30–50 строк: `Click` (через `BlastClickFeature`
  + `TurnPipeline`), `UseBooster` (через `BoosterFeature`), `EnsureStart`/`HasAvailableMove`/`TryShuffle`
  (через `ShuffleFeature`).
- [ ] `TurnFlow` удалить; `Match3TurnResolver` перевести на новый конвейер (остаётся заглушкой по `MATCH3_PLAN.md`).
- [ ] **Не менять** публичные контракты: `ITurnResolver`, `ITurnOutcome`, `ITurnResult`, `TurnStepType`,
  `TurnResult.d.ts`, `GameSession`, `GameSessionBuilder`, `GameInstructions`. Импортов `TurnFlow` в тестах нет,
  `tests/turn-resolver.test.ts` работает через `Execute`/`Interact`.

Тесты фазы: `turn-steps-parity` (поведение шагов не изменилось), +1 тест «режим без `Interactions.Click`
отклоняет клик» (поведение вместо `instanceof`), +1 тест «фича вызывается ровно один раз» на фейковом `ITurnFeature`.

### Фаза 2. `BoardController`: реестр игроков шагов + `TileStage` `[ ]`

Закрывает претензию 2 (438 строк → целевые ~150).

```
game/controllers/steps/ITurnStepPlayer.ts      // Play(step, scene: IStepScene): Promise<void>
game/controllers/steps/BlastStepPlayer.ts      // из playBlast/blastCells/spawnSuper (:196–241)
game/controllers/steps/DropTilesStepPlayer.ts  // из playDropTiles (:243–256)
game/controllers/steps/RefillStepPlayer.ts     // из playRefill (:258–270)
game/controllers/steps/ShuffleStepPlayer.ts    // из playShuffle (:272–285)
game/controllers/steps/SwapStepPlayer.ts       // из playSwap (:287–318)
game/controllers/steps/StepPlayerRegistry.ts   // Map<TurnStepType, ITurnStepPlayer>
game/controllers/TileStage.ts                  // _views/_byTileId/spawnView/moveView/destroyView/positionOf (:320–437)
```

- [ ] `switch (step.Type)` заменить поиском в реестре: `playStep` = `Resolve(step.Type)?.Play(step, scene)`.
- [ ] В `BoardController` оставить только оркестрацию: `Build`, `PlaySteps`, `PlayInvalid`, `Lock/Unlock`,
  `SetSelected`, `OnTileClick`, `RefreshLayout`, метрики, токен.
- [ ] Каждый игрок тестируется отдельно на фейках `TileView`, без поднятия всего контроллера.

Тесты фазы: `board-step-players.test.ts` (5 игроков × порядок вызовов методов вида); существующий
`board-controller.test.ts` — без правок ожиданий (публичные методы сохраняются).

### Фаза 3. Машины состояний вместо `if` `[ ]`

Закрывает претензию 5.

| Машина | Где | Заменяет | Публичный API (не меняется) |
|---|---|---|---|
| `core/state/SessionStateMachine.ts` | `core` | `_state` + `_paused` и проверки `GameSession.ts:212,224,266,294,321` | `TryStart/TryPause/TryResume/TryFinish/CanAcceptInput`, `State` |
| `game/controllers/BoardActivityMachine.ts` | `game` | enum `BoardActivity` + `if` в `BoardController.ts:47,118,145,171` | `Lock/Unlock/Build/PlaySteps/PlayInvalid/RefreshLayout` |
| `game/controllers/MatchFlow.ts` | `game` | `GameController._busy` + `_finishNotified` (:35,45,56,148) | `OnCellClick/OnBoosterClick/ExpireTimer` |

- [ ] `Paused` становится отдельным состоянием внутри машины, а не флагом рядом с `Playing`
  (сейчас `IsPlaying = state === Playing && !paused`, `GameSession.ts:266`). Важно: в `GameState`
  (`core/GameResult.ts:1–5`) значения `paused` **нет** — есть только `waiting/playing/finished`.
  Два варианта, вопрос в Части 7: (A) добавить `Paused = 'paused'` в enum — тогда `State` снаружи
  начнёт возвращать `Paused`, и надо править проверки `State !== Playing` в `MainSceneController`
  (:67, :136, :179); (B) держать паузу подсостоянием `Playing` внутри машины — `State` снаружи
  не меняется, править контроллеры не нужно. Базовый вариант — (B), он не трогает наблюдаемый контракт.
- [ ] Существующие значения `GameState` не меняются (`waiting/playing/finished`), enum остаётся в
  `GameResult.ts` и переэкспортируется оттуда, чтобы 20+ мест импорта не правились.
- [ ] Внутренние `if` уходят в таблицу переходов:

```ts
export enum SessionPhase {
    Waiting,
    Playing,
    Paused,
    Finished
}

export class SessionStateMachine {
    private _phase: SessionPhase = SessionPhase.Waiting;
    private readonly _allowed: Map<SessionPhase, SessionPhase[]> = new Map([
        [SessionPhase.Waiting, [SessionPhase.Playing]],
        [SessionPhase.Playing, [SessionPhase.Paused, SessionPhase.Finished]],
        [SessionPhase.Paused, [SessionPhase.Playing, SessionPhase.Finished]],
        [SessionPhase.Finished, []]
    ]);

    public get Phase(): SessionPhase { return this._phase; }
    public get CanAcceptInput(): boolean { return this._phase === SessionPhase.Playing; }

    /** Наружу тот же `GameState`: пауза по-прежнему выглядит как `playing`. */
    public get State(): GameState {
        if (this._phase === SessionPhase.Finished) { return GameState.Finished; }
        if (this._phase === SessionPhase.Waiting) { return GameState.Waiting; }
        return GameState.Playing;
    }

    public TryMove(target: SessionPhase): boolean {
        const allowed = this._allowed.get(this._phase) || [];
        if (allowed.indexOf(target) < 0) { return false; }
        this._phase = target;
        return true;
    }
}
```

Так таблица переходов становится единственным местом, где описаны правила, а `GameSession.State`
и `MainSceneController` не правятся.

- [ ] `_token` в `BoardController` остаётся generation-счётчиком отмены (это не статус), но проверки
  `token !== this._token || this._activity !== BoardActivity.Building` (:118) сворачиваются
  в `this._activity.IsCurrent(token)`.

Тесты фазы: `session-state-machine.test.ts`; `game-pause.test.ts` и `game-session.test.ts` — без правок;
+2 теста в `board-controller.test.ts` (повторный `Build` отменяет предыдущий; `PlayInvalid` во время
`Playing` игнорируется).

### Фаза 4. События вместо колбэков `[ ]`

Закрывает претензию 4. Новый примитив не пишем: `AbstractDispatcher` уже используется
`HudController`/`BoostersController` (implements `I*Handler`) — приводим к этому же паттерну остальное.

```
game/events/MatchEvents.ts   // интерфейсы + диспетчеры, по одному каналу на файл-группу
```

| Сейчас | Станет |
|---|---|
| `BoardController._clickHandler` + `SetClickHandler` (:23, :38) | `ITileClickHandler.OnTileClick(cell)` + `AbstractDispatcher<ITileClickHandler>` |
| `TileView.ClickHandler` (:16, :185–189) | `TileView` эмитит `Node.emit(TileView.CLICK, cell)`; `BoardView` подписывается в `CreateTileView` и отписывается в `ReleaseTileView` (:120–131) — поле-колбэк в тайле исчезает |
| `BoostersView._clickHandler` (:20) | `IBoosterClickHandler.OnBoosterClick(type)` + диспетчер в `BoostersController` |
| `GameController.OnFinished` (:10, :152) | `IMatchEndHandler.OnMatchEnded(result)`; `MainSceneController` implements его |
| `MainSceneController._pauseHandler` + `bindPause/clearPause` (:21, :191–213) | `IPauseChangedHandler.OnPauseChanged(paused)`; подписка/отписка как у `HudController` |
| `MatchTicker(scheduler, readTimer, onTime, onExpired)` (:19–30) | `ITickerHandler.OnTick(remaining, limit)` / `OnExpired()`, порт передаётся объектом |
| `DialogsController.OpenStartDialog(mode, onPlay, onMenu, options)` (:44) | `IDialogActions { OnConfirm; OnMenu }` одним объектом; `Configure` остаётся для раскраски вида |

- [ ] Итог: два способа доставки (порт-интерфейс «наружу» и `Dispatcher` «многим наблюдателям») вместо
  семи разных полей-колбэков.
- [ ] **Цена:** это единственная фаза, ломающая тестовые фейки. Правим в одном коммите:
  `tests/helpers.ts` (`createBoardView`, `createBoostersView`, `createTileView`),
  `tests/board-controller.test.ts:33,79,146`, `tests/main-scene-controller.test.ts:87,283–284`,
  `tests/game-controller.test.ts:95,119,137`, `tests/board-*.test.ts` (используют `ClickHandler` фейка).
- [ ] Проверка подписок — как сейчас у HUD: `AddHandler` вызван один раз, `Dispose` → `RemoveHandler`.

### Фаза 5. `TileView` → фасад + анимации по классам `[ ]`

Закрывает претензию 6.

```
game/tile/TileBody.ts                 // атлас/кадр/арт-размер/contentSize (:57–63, :78–113)
game/tile/TileAnimator.ts             // общий вход + отмена через AnimationUtil
game/tile/animations/ITileAnimation.ts
game/tile/animations/{Move,Blast,Appear,SuperSpawn,Shuffle,Shake,Select}Animation.ts
```

```ts
export interface ITileAnimation {
    readonly Name: string;
    Play(animator: TileAnimator, node: cc.Node, params: ITileAnimationParams): Promise<void>;
}
```

- [ ] `TileView` остаётся фасадом на 50–60 строк и **сохраняет те же публичные методы**: `SetTile`,
  `SetCell`, `SetCellSize`, `PlaceAt`, `MoveTo`, `PlayAppear`, `PlayBlast`, `PlaySpawnFall`,
  `PlayShuffleMove`, `PlaySuperSpawn`, `PlaySelected`, `PlayInvalid`, `ResetVisual`, `CancelAnimations`,
  `ClearBinding`. Причина жёсткая: `tests/helpers.ts:createTileView` перечисляет их все, на них опираются
  10+ тестовых файлов, а `tests/assets.test.ts` требует `game/TileView.ts` в `Tile.prefab`.
- [ ] **Префаб не трогаем**: `@property body/atlas` остаются, новые классы — обычные (не `cc.Component`).
- [ ] Магические числа → параметры анимации и конфиг: `0.35/0.65` (:130–131) → `blastGrowShare`,
  `0.05` → `blastEndScale`, `0.85` → `spawnStartScale`, `0.9` → `shuffleStartScale`,
  `1.2` → `superSpawnOvershoot`.

Тесты фазы: `tests/tile-animations.test.ts` — по кейсу на класс (какой tween-чейн строится, какие значения
берутся из параметров); `animation-util.test.ts`, `tile-util.test.ts`, `board-controller.test.ts` — без правок.

### Фаза 6. Визуалы: быстрее и читаемее `[ ]`

Закрывает претензию 7. Делается последней — она меняет ощущения, а не структуру.

- [ ] `game-config.json` → `animation`: добавить `easing` на каждый шаг (сейчас из конфига читается только
  `fallEasing`), перенести `'quadInOut'` из вызовов `MoveTo` (`BoardController:311/:315`) и дефолт
  `'quadOut'` из сигнатуры `MoveTo` (`TileView:115`) в конфиг.
- [ ] Тайминги (стартовая гипотеза, правится замером на устройстве): `swap 0.14`, `fall 0.20`,
  `blast 0.18`, `spawn 0.24`, `superSpawn 0.26`, `shuffle 0.32`, `boardAppear 0.18/0.008`.
- [ ] Параллельность в `PlaySteps`: цепочка не ждёт доспавна последнего тайла, `blast`-шаг запускает
  `chain`/`spawn` через `AnimationUtil` без последовательного `await`.
- [ ] Отклик на очки: `IBlastStep.Points` уже есть в шаге — `HudController` (или короткий `float`-label
  в `BlastStepPlayer`) показывает всплывающее число; новых сущностей в ядре не нужно.
- [ ] Вспышка при спавне супер-тайла: отдельный короткий твин в `SuperSpawnAnimation`.
- [ ] Ожидаемый эффект: ход blast ~1.2–1.5 с → ~0.6–0.7 с. Замер до/после — в «Журнал».

Тесты фазы: `config-validator.test.ts` (не сломать валидацию новых полей `easing`),
`board-controller.test.ts` (порядок шагов), ручная проверка `npm run build:web`.

## Часть 5. Порядок, риск, что ломается

| Фаза | Претензии | Риск | Ломает тесты? | Порядок обязателен |
|---|---|---|---|---|
| 0 | — | нет | нет (только добавляет) | первый |
| 1 | 1, 3 | средний: поведение хода | нет (`turn-*-test`, `blast-turn`, `match3-turn`, `turn-resolver`) | после 0 |
| 2 | 2 | низкий: чистый перенос | нет (`board-controller.test.ts` зелёный как есть) | после 0 |
| 3 | 5 | средний: пауза/финиш | нет (`game-session`, `game-pause`, `main-scene-controller`) | после 0 |
| 4 | 4 | высокий по объёму правок в тестах | **да** — один атомарный коммит | после 2 |
| 5 | 6 | низкий: публичный API вида фиксирован | нет (`tile-*`, `animation-util`) | после 2 |
| 6 | 7 | низкий, но вкусовой | нет | после 5 |

Фазы 1, 2, 3 независимы между собой и могут идти в любом порядке; 4 требует 2 (реестр шагов), 5 — 2 (игроки
шагов зовут методы вида), 6 — 5 (новые классы анимаций).

## Часть 6. Чего в плане сознательно нет

- Новых фич геймплея. Механика match-3 — отдельный трек `MATCH3_PLAN.md`, здесь только архитектура blast-режима.
- Перехода на Cocos 3.x. Проект на 2.x, API-таблица в `AGENTS.md` соблюдается.
- Правки `Tile.prefab`, `MainScene.prefab`, `BoardZone.prefab` — структура сцены и префабов не меняется.
  Новые скрипты добавляются вместе с `.meta` (требование `tests/assets.test.ts`), но сам тест ассетов
  править не нужно.
- Изменения строковых значений `GameState` (они попадают в сохранения/логи).
- Трогания `core/Dispatcher.ts` (работает, устраивает; новый примитив не нужен).
- Восстановления `tools/validate-assets.py` для `npm run verify` — отдельная задача про тулинг.
- Переноса WF-инструкций внутрь проекта — по `AGENTS.md` они живут только в WF-папке.

## Часть 7. Открытые вопросы (закрыть до старта соответствующей фазы)

- [?] Формулировки претензий: после ревью Пользователя сверить Часть 1 дословно; при расхождении
  исправить таблицу, а фазы пересобрать под уточнённые претензии.
- [?] Фаза 1: удалять ли `TurnFlow` сразу или оставить адаптером на один релиз.
- [?] Фаза 3: пауза как `SessionPhase.Paused` при неизменном `GameState` наружу (базовый вариант в Части 4)
  или новое значение `GameState.Paused`, которое видно всем потребителям `State`.
- [?] Фаза 4: `TileView` эмитит `Node.emit` (минимум кода в тайле) или тайл получает
  `ITileClickHandler` через `SetHandler`? Первый вариант чище, второй ближе к текущим фейкам тестов.
- [?] Фаза 6: нужен ли всплывающий счётчик очков на доске или достаточно обновления HUD.
- [?] Нужен ли коммит-план по фазам (какая фаза = какой коммит) до начала работ.

## Журнал

- **2026-12-01** — документ создан: 7 претензий из ревью зафиксированы, сопоставлены с кодом,
  разложены на фазы 0–6. Правок в `assets/` не было. Baseline-замеры проверок ещё не записаны
  (Фаза 0). `npm run verify` не запускается из-за отсутствующего `tools/validate-assets.py`.
- **2026-12-01, сверка фактов** — цифры и строки в Части 2 перепроверены по дереву:
  `TurnFlow.ts` 190, `TurnResolver.ts` 93, `BlastTurnResolver.ts` 176, `Match3TurnResolver.ts` 18,
  `BoardController.ts` 438, `TileView.ts` 190; `assets/scripts` 6189 строк; в `tests/` 46 `*.test.ts`;
  `switch` ровно три (`BoardController:180`, `TurnResolver:56`, `Cell.ts`); `git status --porcelain` — 111 файлов.
  Исправлено: длительности/easing в строке 7 (из конфига читается только `fallEasing`, остальное зашито
  в `TileView` и в вызовах `MoveTo`), число тестовых файлов, отсутствие `paused` в `GameState`.
