# Долги рефактора TestBlast

> Рабочий документ: что осталось привести в порядок, какие решения уже приняты и почему код
> устроен именно так. Устройство кода — в [docs/](docs/README.md), правила разработки и обязательные
> проверки — в [AGENTS.md](AGENTS.md). Следующий режим — [MERGE_PLAN.md](MERGE_PLAN.md), механика
> Match-3 — [MATCH3_PLAN.md](MATCH3_PLAN.md).
>
> 2026-12-09 документ сжат: убраны «Исходное состояние», подробное описание устройства и тексты
> закрытых пунктов — устройство теперь в `docs/`, закрытые пункты сведены в таблицу с сохранением
> номеров `Ф*` (на них ссылаются документы). История заходов — «Журнал» в конце, он не менялся.

Статусы: `[ ]` — не сделано · `[~]` — отложено осознанно решением Пользователя.

Порядок работы: каждый пункт — один заход с зелёными проверками; удаление и правка типов идут раньше
нового кода (WF `#plan-removal`).

## Проверки после каждого шага

```bash
npm run typecheck:assets
npm run typecheck:test
npm test
npm run build:web   # только если менялись ассеты, сцены или prefab-структура
grep -R "^export function \|^function " assets/scripts   # совпадений быть не должно
```

`npm run verify` падает на шаге `assets:check`: скрипта `tools/validate-assets.py` в проекте нет
(см. «Отложено осознанно»). Проверки запускать по отдельности.

Правило мет: каждый новый `.ts` под `assets/` требует соседней `.meta` с уникальным uuid
(`tests/assets.test.ts` → `collectScriptClasses`). Интерфейсы поэтому удобнее держать в `.d.ts`
(`core/turn/TurnResult.d.ts`, `core/Config.d.ts`), а `.ts` добавлять через Cocos-редактор либо
с готовой метой.

## Открыто

- [ ] **Ф5.2. Приведения типов через `as` (ждёт выбора Пользователя).** Сверено с кодом 2026-12-09:
  - `game/controllers/steps/*StepPresenter.ts` — `step as ISwapStep`/`IRefillStep`/`IShuffleStep`/
    `IDropTilesStep`/`IBlastStep` (5 файлов): контракт `Present(step: ITurnStep)` не связан с типом
    шага, корректность держится на реестре. Обратная сторона — литералы шага кастуются к интерфейсу:
    `core/turn/features/RefillFeature.ts:19,23`, `ShuffleFeature.ts:48`, `BlastFeature.ts:38`,
    `BoosterFeature.ts:50`, `core/match3/Match3SwapFeature.ts:32`;
  - `core/ConfigValidator.ts:288,295` — `(CeilType as any)[…]`, `:330` — `type as TileType`;
  - `game/tile/TileBody.ts:60` — `(this._sprite as any)._atlas` (приватное поле `cc.Sprite`);
  - `game/dialogs/DialogsController.ts:43,67,81,97` — четыре одинаковых каста вида;
  - `game/RootComponent.ts:29` — `asset.json as IGameConfig` без связи с валидатором в точке чтения.

  Что вместо (варианты на выбор): типизированные конструкторы шагов вместо литералов;
  дискриминированное объединение `ITurnStep` по `Type`; хелпер `GetComponent` для вида; порт для
  доступа к `_atlas`; валидатор как единственный вход JSON.
  Тесты: `tests/step-presenters/*`, `turn-pipeline`, `config`, `assets`.

- [ ] **Ф5.3. Скрытые механики (ждёт выбора Пользователя).** Сверено с кодом 2026-12-09:
  - `BoardController.Build` — `try/catch` вокруг `forEach`: исключение ловится, когда часть видов уже
    заспавнена, активность сбрасывается, поле остаётся частично собранным;
  - `ui/AnimationUtil.Play` — мост `cc.tween` → `Promise` через `WeakMap`, `Cancel` резолвит промис
    досрочно (ожидание завершается не по концу твина);
  - `tile/animations/MoveAnimation.ts:20` — `!(params.duration > 0)` как защита от `NaN`.

  Что вместо: явный контроль частичной сборки поля; документированный контракт `AnimationUtil.Play`
  (или проверка `IsPending` у вызывающего); `Number.isFinite`. Подгонки `.then(done, done)` и цепочки
  `PlaySteps` сняты раньше — Ф5.1, Ф5.4.

## Отложено осознанно

- [~] **Ф1.1. Сид из `Math.random()`/`Date.now()`.** Решение Пользователя 2026-12-02: не трогать.
  `core/Seeds.ts` — `Seeds.Random()` = `Math.floor(Date.now() * Math.random()) + 1`; путь один:
  `config.random.baseSeed` (`assets/resources/config/game-config.json` = 0) → `Seeds.ForBase(0)` →
  `Seeds.Random()`; `GameLevelBuilder.RandomSeed()` без вызовов. Плата принимается: раскладку из
  баг-репорта не воспроизвести, путь «конфиг без сида» не покрыт тестами. Вернуться при жалобе «поле
  пришло не то» или когда понадобится экспорт сида для отладки.
- [~] **Ф2.3. Одно слово на понятие «подписчик».** Решение Пользователя 2026-12-02: не трогать.
  `Observer` — `Dispatcher.AddObserver`/`RemoveObserver` (2 метода, 6 вызовов в 3 файлах);
  `Handler` — `AbstractDispatcher`, `IBoardView.AddHandler`/`AddSwipeHandler`, `DialogsController` и
  интерфейсы `IScoreHandler`/`ITileClickHandler`/`ISwipeHandler`/`ITickerHandler`/`IDialogHandler`
  (12+ файлов). Повод пересмотреть — появление третьего варианта имени в новом коде.
- [~] **`Dispatcher.RemoveAll()`/`AbstractDispatcher.RemoveAll()`** — в проде 0 вызовов, только
  `tests/infrastructure.test.ts`. Решение Пользователя: не трогать.
- [~] **`tools/validate-assets.py` отсутствует** — `npm run assets:check` и `npm run verify` падают;
  инструмент вне текущих задач, проверки запускать по отдельности.
- [~] **`null` через границу слоёв** — `Board.GetCell` возвращает `null`, и это доезжает до `game/`
  (`BoardController.neighbour`, проверки в `GameController`). Принятая идиома проекта; менять только
  вместе с пересмотром модели поля, отдельной правки не заводим.
- [~] **`IBoardView.Init` в интерфейсе потребителя** — `Init` нужен только `MainSceneController`,
  остальные десять методов — только `GameController`; разделять интерфейс ради одного метода
  смысла нет.
- [~] **Молчаливое гашение ввода во время анимации** — `BoardController.OnTileClick`,
  `GameController.canInput`: жест отбрасывается без отклика. Осознанная тишина (отклик на каждый
  отброшенный тап — шум), но правило нигде не зафиксировано; при жалобе «не реагирует» вернуться
  сюда, а не добавлять проверку на месте.

## Закрытые пункты (номера сохранены для ссылок из документов)

| Пункт | Чем закрыт |
| --- | --- |
| Ф1.2 | `GameController` не трогает `cc`: порт `game/ILogger.ts` + адаптер `game/CcLogger.ts`, логгер приходит параметром конструктора |
| Ф1.3 | готовность бустера отвечает владелец: `GameSession.TrySelectBooster`; `BoosterInventory.CanSpend` остаётся единственной реализацией правила «есть заряд» |
| Ф2.1 | сборка без сеттеров: порт `ITurnResolverFactory`, `IGameSessionParts` + `Factory`/`MatchParts`/`ResolverFactory`; `SetBuilder`/`SetMatchParts`/`AttachResolver` удалены, `requireBuilder()` остался |
| Ф2.2 | колбэк-геттеры заменены держателем: порт `game/ISessionHolder.ts`, реализация — `GameContext`; `MatchTicker` читает `holder.Session.Timer` на каждом тике |
| Ф3.1 | `Board` — только поле и физика; правила режимов — `core/blast/BlastFieldRules.ts` и `core/match3/Match3FieldRules.ts`, общий контракт `core/turn/IFieldRules.ts`; мёртвые методы удалены |
| Ф3.2 | отображение и текст правил — у каталога `GameModeOptions` (`Rules`, `Title`, `DefaultMode`); `TextUtil.BuildRules` без ветвлений, вид ищет виджеты таблицей |
| Ф4.1 | остатки переименований: один doc-комментарий у `Accepts`; недостижимый `pickCell` заменён явным отказом с записью в лог |
| Ф4.2 | прирост счёта считает `ScoreCounter` (`OnScoreChanged(score, gain)`), `HudController._lastScore` удалён |
| Ф4.3 | комментарии-эссе: в `assets/scripts` нет doc-блоков длиннее 6 строк |
| Ф4.4 | литералы оформления перенесены в `animation.hud` (`hudTickSeconds`, `scoreGainDuration`, `scoreGainRise`, `scoreGainFontSize`), `MatchTicker.Start(intervalSeconds)` |
| Ф5.1 | `.then(() => undefined)` и `Promise.resolve()` заменены на `async/await` в презентерах, видах и анимациях |
| Ф5.4 | `undefined` ради типа в цепочках промисов убран (`BlastStepPresenter`, `BoardController.PlaySteps`); в `assets/scripts` нет `Promise.resolve()` |
| Ф5.5 | `Omit` заменён положительными интерфейсами: `ITurnSetupParts`, `ITurnContextParts`, `ITurnResolverSetupParts` |

## Устройство (кратко; подробно — docs/)

- `GameSession.Interact(intent)` — единственный вход: жизненный цикл → словарь `Interactions` →
  `ITurnResolver.Execute(intent)`; обёртки `ClickCell`/`SwapCells`/`UseBooster`
  ([core/turn.md](docs/architecture/core/turn.md),
  [session/lifecycle.md](docs/architecture/core/session/lifecycle.md)).
- `TurnResolver` — реестр обработчиков из словаря режима; «голова» режима создаёт `ITurnDraft`, общий
  `TurnPipeline` меняет модель и дописывает шаги
  ([core/turn/pipeline.md](docs/architecture/core/turn/pipeline.md)).
- Режим → `IInstructionsFactory` (реестр `GameModeFactories.FACTORIES`): словарь взаимодействий,
  цели/условия, стратегия хода ([core/instructions.md](docs/architecture/core/instructions.md)).
- `GameSessionBuilder` — три фазы (основа → части матча → резолвер), режим после создания не хранится
  ([session/assembly.md](docs/architecture/core/session/assembly.md)).
- `GameSessionFactory` и `GameContext` — владельцы уровня и текущей сессии
  ([session/context-and-levels.md](docs/architecture/core/session/context-and-levels.md)).
- Ввод и вид: `GameController` ловит жест (гейт `canInput()`), `BoardController.PlaySteps` проигрывает
  шаги презентерами из `StepPresenterRegistry`, `*View` раскладывает готовые значения
  ([game/composition.md](docs/architecture/game/composition.md),
  [game/turn-presentation.md](docs/architecture/game/turn-presentation.md)).
- Состояния: `SessionStateMachine` (жизненный цикл матча), `MatchFlow` (идёт ли ход),
  `BoardActivityMachine` (занятость доски) — все три на таблице переходов
  ([session/lifecycle.md](docs/architecture/core/session/lifecycle.md),
  [game/board.md](docs/architecture/game/board.md)).

## Вид матча: каталожный `MatchKind` (сделано)

Цели и лимиты берутся либо из конфига уровня, либо не берутся вовсе: игрок выбирает вид в главном меню
галочкой «БЕСКОНЕЧНЫЙ», остальная проводка (режимы, уровни, бустеры) не меняется.

- `core/MatchParts.ts` — `MatchKind { Config, Endless }`, `IMatchParts.Apply`, `MatchParts.Resolve`
  (реестр в стиле `GameModeFactories`, неизвестный вид падает в `Config`).
- `GameSession` — `IsEndless`, `MatchLimits`; `GameSessionFactory.Create(..., kind = Config)`.
- UI — `game/dialogs/MatchKindOptions.ts`, `TextUtil.BuildKindHint`, `MainMenuDialogView.SetMatchKind`.
- Подробно — [match-parts.md](docs/architecture/core/session/match-parts.md),
  [match-kinds.md](docs/features/match-kinds.md).

## Следующий режим

- **Merge** — план: [MERGE_PLAN.md](MERGE_PLAN.md) (не начат). Готовые общие места: словарь
  `Interactions` (добавляется `Merge`), шаги хода (`TurnStepType` + презентер в
  `StepPresenterRegistry`), цели и условия, ввод (пара соседних клеток), каталог `MatchKind`/
  `MatchParts`.

## Журнал

- 2026-12-09 — документ сжат по решению Пользователя: убраны «Исходное состояние (замер 2026-12-02)»,
  подробные тексты закрытых пунктов и развёрнутое «Устройство» (устройство живёт в `docs/`, закрытые
  пункты сведены в таблицу с сохранением номеров `Ф*`). Открытые пункты Ф5.2/Ф5.3 переписаны по
  свежей сверке с кодом, номера строк обновлены (`Match3SwapFeature:32`, `RefillFeature:19,23`,
  `ShuffleFeature:48`, `BlastFeature:38`, `BoosterFeature:50`, `ConfigValidator:288,295,330`,
  `TileBody:60`, `DialogsController:43,67,81,97`, `RootComponent:29`). Из «Отложено осознанно» снят
  пункт про `canPlay()` без гейта `Moves.CanSpend()`: метода в коде нет, правило «ходы кончились»
  живёт в `MovesExhaustedLoseCondition` (`!context.Moves.CanSpend()`). Журнал прошлых заходов не
  менялся.

- 2026-12-08 — заход 10 (Ф5.5): `Omit` в частях хода заменён положительными интерфейсами (вариант A,
  выбран Пользователем). `ITurnSetupParts` — общая основа семи частей, `ITurnContextParts` и
  `ITurnResolverSetupParts` надстраивают её (`Hooks`, `Interactions`), `ITurnResolverParts` добавляет
  `Hooks`. `TurnResolverFactory._parts: Omit<ITurnResolverParts, 'Hooks'>` стал
  `_setupParts: ITurnResolverSetupParts`. Причина отказа от `Omit`: `K extends keyof any` не проверяет
  имя ключа, а новые интерфейсы проверяет компилятор. Тесты не менялись. Проверки зелёные:
  `typecheck:assets`, `typecheck:test`, `npx jest` (74 файла, 657 тестов). Код варианта A собирался
  локальной ИИ через MCP `mcp-deepseek`: из четырёх полезных ответов два пришли обрезанными, поле
  `Random` в одном ответе уехало не в тот интерфейс — ИИ досоставлял код сам, разбор взаимодействия и
  план улучшений записаны в WF-папке (`mcp-deepseek/PLAN.md`, пункты Р1–Р9).

- 2026-12-06 — заход 9 (Ф5.4): подгонки `undefined` под тип убраны. `BlastStepPresenter` целиком на
  `async`: `Present` ждёт `Promise.all(waves)`, при смене эпохи делает ранний `return`, затем ждёт
  `spawnSuper`; `blastCells` после `await` проверяет эпоху и уничтожает виды; `spawnSuper` — `async`
  с ранним `return` (два `Promise.resolve()` ушли). `BoardController.PlaySteps` стал `async` с
  индексным циклом и проверкой эпохи перед каждым шагом, `playStep` — `async` с ранним `return`;
  цепочка `chain` от `Promise.resolve()` и тернарники с `undefined` удалены. Поведение прежнее, тесты
  `step-presenters` и `board-controller` не менялись. `Promise.resolve()` в `assets/scripts` больше
  не встречается. Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest` (72 файла,
  647 тестов).

- 2026-12-06 — заход 8 (Ф5.1): промисы шагов и видов переведены на `async/await`. `Present` четырёх
  презентеров (`Swap`, `Refill`, `Shuffle`, `DropTiles`) заканчивается `await Promise.all(...)` вместо
  `.then(() => undefined)`; причина `.then` была только в типе (`Promise<void[]>` не приводится к
  `Promise<void>`). `Promise.resolve()` в ранних выходах заменён на `return` в
  `BoardController.Build`/`PlayInvalid`, `BoardView.Build`/`PlaySteps`/`PlayInvalid`, `TileAnimator.Run`,
  `MoveAnimation.Play`, `SelectAnimation.Play`, `AnimationUtil.Float`. В `BoardController.PlayInvalid`
  `.then(done, done)` стало `try/catch` с `complete` после попытки — ошибка тряски гасится, как раньше.
  Разбор остальных «магических» мест зафиксирован как Ф5.2 (приведения `as`) и Ф5.3 (скрытые
  механики) — ждут выбора Пользователя. Проверки зелёные: `typecheck:assets`, `typecheck:test`,
  `npx jest` (72 файла, 647 тестов).

- 2026-12-03 — терминология шагов: «игрок» → «презентер». `ITurnStepPlayer` → `ITurnStepPresenter`,
  метод `Play` → `Present`, классы `BlastStepPlayer`/`DropTilesStepPlayer`/`RefillStepPlayer`/
  `ShuffleStepPlayer`/`SwapStepPlayer` → `*StepPresenter`, `StepPlayerRegistry` → `StepPresenterRegistry`,
  поля `_players` (в реестре и в `BoardController`) → `_presenters`. Причина: игрок в игре один, а эти
  классы — не участники партии, а отыгрывание готового шага модели на видах доски; имя «игроки»
  читалось как мультиплеер. Файлы переехали вместе с `.meta` (`git mv`, uuid сохранены), импорты
  и комментарии правлены; тесты `tests/step-players/` → `tests/step-presenters/`,
  `tests/board-step-players.test.ts` → `tests/board-step-presenters.test.ts`. Проверки зелёные:
  `typecheck:assets`, `typecheck:test`, `npx jest` (72 файла, 647 тестов), `npm run build:web`.

- 2026-12-03 — имена файлов приведены к именам объявлений: файл, в котором объявлен единственный
  интерфейс или класс, называется как это объявление. Переименованы `core/turn/FieldRules.ts` →
  `core/turn/IFieldRules.ts`, `core/turn/TurnHooks.ts` → `core/turn/ITurnHooks.ts`,
  `core/turn/TurnRules.ts` → `core/turn/ITurnRules.ts`; `.meta` переехали вместе с файлами (uuid
  сохранены), импорты правлены в `ShuffleFeature`, `TurnContext`, `TurnResolver`, `GameSession`,
  `GameSessionBuilder`. Остальные файлы `assets/scripts` правилу соответствуют: одиночный
  класс/интерфейс/enum назван по файлу либо объявлений в файле несколько. Пограничные случаи
  (`SwapMatchRule.d.ts` с `IMatchResult`+`ISwapMatchRule`, `TurnFeature.d.ts` с `ITurnDraft`+
  `ITurnFeature`) формально под правило не попадают — по два объявления в файле.

- 2026-12-03 — секция `animation` разложена по областям (решение Пользователя — вариант 2). Было 31
  плоское поле в `IAnimationConfig`, и вся секция шла в каждый потребитель целиком. Стало пять узких
  интерфейсов: `ITilesAnimationConfig` (обмен/падение/добор/перемешивание), `IBlastAnimationConfig`
  (взрыв и супер-тайл), `IBoardAnimationConfig` (появление доски и отказ хода), `IHudAnimationConfig`
  (такт и всплывающее число), `IDialogAnimationConfig` (показ/скрытие окон); `IAnimationConfig` —
  контейнер `tiles/blast/board/hud/dialogs`, префиксы в именах полей сняты (`boardAppearStagger` →
  `board.appearStagger`, `dialogOpenDuration` → `dialogs.openDuration`). Потребители берут свою
  секцию: `HudView.Bind` → `animation.hud`, `Root` → `animation.dialogs`,
  `MainSceneController.startTicker` → `animation.hud.tickSeconds`, доска — `animation.board`, игроки
  шагов — проекция `IStepsAnimationConfig` (`tiles` + `blast`) из `ITurnStepPlayer.d.ts`.
  `ConfigValidator` проверяет каждую секцию отдельно, путь ошибки секционный
  (`animation.hud.tickSeconds must be a number >= 0`), отсутствие секции — `animation.tiles section is
  missing`. `game-config.json` — вложенные секции и `version: 2`. `GameLevelBuilder.buildConfig`
  копирует секции оформления поштучно (инлайн, отдельного метода нет): иначе уровни делили бы
  объекты и правка `animation.hud` в тесте протекала бы в исходный конфиг (кейс в
  `game-level-builder.test.ts` расширен). Тесты:
  `config.test.ts` +2 кейса (нет секции; `DIALOG_DEFAULTS` сверяются по `dialogs`), остальные —
  правка путей. Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest`
  (72 файла, 647 тестов), `npx jest --coverage` (98.33/93.79/98.96/98.25 при порогах 95/90/95/95),
  `npm run build:web`.

- 2026-12-02 — заход 7 закрыт (Ф4.1–Ф4.3): чистота. У `GameSession.Accepts` убран второй
  doc-комментарий; в `GameController.OnTileClick` недостижимый `pickCell` заменён явным отказом с
  записью в лог — «режим без клика и обмена» больше не оставляет молчаливый путь (тест +1).
  Прирост счёта считает владелец: `IScoreHandler.OnScoreChanged(score, gain)`, `ScoreCounter` сам
  отдаёт прирост, `HudController._lastScore` удалён. Комментарии-эссе сокращены: было 24 doc-блока
  длиннее 6 строк (максимум 15), стало 0 — из текстов убрано «как устроено», осталось «зачем».
  Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest` (73 файла, 639 тестов),
  `npx jest --coverage` (98.32/93.75/98.95/98.24 при порогах 95/90/95/95), `npm run build:web`.
  Открытых пунктов по плану не осталось.

- 2026-12-02 — заход 6 закрыт (Ф3.1): правила поля разъехались по режимам. `Board` оставил поле
  и физику (255 строк вместо 503), `core/blast/BlastFieldRules` и `core/match3/Match3FieldRules`
  получили свои алгоритмы, общий контракт — `IFieldRules.HasAvailableMove` в `core/turn/IFieldRules`.
  `ShuffleFeature` больше не «флаг режима», а держатель правил; резолверы передают классы.
  `GroupSwapRule` переехал в `core/blast`, чтобы общий `turn` не зависел от режима. Удалены мёртвые
  `HasGroup`, `FindFirstGroup`, `HasMatch`, `lineHasRun` и публичный `FindPossibleSwap`. Golden-тест:
  изменены только вызовы (`FindRuns`/`HasPossibleSwap` вместо методов доски), сценарии и числа те же.
  Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest` (73 файла, 638 тестов),
  `npx jest --coverage` (98.28/93.75/98.95/98.2 при порогах 95/90/95/95), `npm run build:web`.
  Отклонение от плана: у `Match3FieldRules` появился `HasAvailableMove` — его требует контракт
  `IFieldRules`, в целевом списке метода не было; `implements` заменён структурной проверкой при
  передаче класса в `ShuffleFeature` (статическая сторона класса интерфейсом экземпляра не
  описывается).

- 2026-12-02 — заход 5 закрыт (Ф3.2): ветвление по режиму ушло в каталог. `GameModeOptions` стал
  владельцем отображения и текста правил: у пункта появилось поле `Rules: IModeRulesText`
  (`BlastRulesText`/`Match3RulesText` строят строки по сессии), добавлены `Title(mode, fallback)` и
  `DefaultMode()` (первый доступный пункт). `TextUtil.BuildRules` больше не ветвится —
  `option.Rules.Build(game)` после общих строк, `pushBlastRules`/`pushMatch3Rules` удалены.
  `MainMenuDialogView` берёт виджеты через таблицу `modeWidgets()`/`findWidgets()`, поэтому
  `SetModeEnabled`/`SetModeTitle` не перечисляют режимы; `SetTexts` сокращён до `(hint, kindTitle)`.
  `DialogsController` обходит `GAME_MODE_OPTIONS`, `resolveModeTitle` заменён на `GameModeOptions.Title`.
  `MainSceneController.showMainMenu` берёт запасной режим из каталога, а не литералом `GameMode.Blast`.
  По режиму остались только разные слои: enum `GameMode`, `GameModeFactories.FACTORIES` в core и
  вёрстка вида (пара `@property`, строка таблицы, обработчик) — контроллеры и тексты править не нужно.
  Тесты: +5 (71 файл, 630 тестов). Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest`,
  `npx jest --coverage` (98.17/93.58/98.95/98.08 при порогах 95/90/95/95), `npm run build:web`;
  `golden-session.test.ts` не менялся, префаб `MainMenuDialog.prefab` не правился (свойства
  `blastButton`/`match3Button` остались те же), `assets.test.ts` зелёный.

- 2026-12-02 — заход 4 закрыт (Ф2.1): сборка сессии без сеттеров. Новый порт
  `ITurnResolverFactory` (`core/turn/TurnResolver.ts`) — `CreateResolver(hooks)`: резолверу нужны
  хуки, а хуки — сама сессия, поэтому он приходит портом, а не готовым объектом. `IGameSessionParts`
  дополнен полями `Factory`, `MatchParts`, `ResolverFactory`; `GameSession` создаёт резолвер в
  конструкторе, `SetBuilder`/`SetMatchParts`/`AttachResolver` и `requireResolver()` удалены.
  `GameSessionBuilder.Create/CreateLike` принимают `(…, time, nextFactory, matchParts)`; завершение
  сборки — приватный `TurnResolverFactory` рядом с builder'ом, он добавляет `Hooks` к заранее
  готовым частям хода. `GameSessionFactory` передаёт `this` и части вида матча параметрами,
  `assemble` только накладывает `parts.Apply` и общие части. Тестовый helper собирает сессию без
  фабрики (как раньше), поэтому `NextLevel` на такой сессии по-прежнему бросает
  `/не задана фабрика/` — поведение закреплено `game-session-processors.test.ts`. Тесты: +3
  (71 файл, 625 тестов). Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest`,
  `npx jest --coverage` (98.17/93.48/98.95/98.08 при порогах 95/90/95/95), `npm run build:web`;
  `golden-session.test.ts` не менялся.

- 2026-12-02 — заход 3 закрыт (Ф2.2): лямбды-геттеры заменены держателем. Новый порт
  `game/ISessionHolder.ts` (`readonly Session: GameSession`), его реализует `GameContext` — владелец
  сессии; `MatchTicker(scheduler, holder, handler)` читает `holder.Session.Timer` в приватном
  `readTimer()`, `DialogsController` получает `holder` вместо `() => GameSession`. Лямбды в
  `MainSceneController` (`() => Root.Instance.Context.Session`, `() => this.session ? … : null`)
  удалены. Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest` (71 файл, 622 теста),
  `npx jest --coverage` (98.13/93.35/98.95/98.04 при порогах 95/90/95/95), `npm run build:web`.
  Отклонение от плана: держателем выбран `GameContext`, а не `MainSceneController` — сессией владеет
  контекст, и тогда тикер с диалогами не зависят от сцены; из `DialogsController` ушёл ставший
  ненужным импорт `GameSession`.

- 2026-12-02 — заход 2 закрыт (Ф4.4): четыре литерала оформления ушли в секцию `animation`
  (`hudTickSeconds`, `scoreGainDuration`, `scoreGainRise`, `scoreGainFontSize`), `HudView` берёт их
  в `Bind`, `MatchTicker.Start` получает такт параметром. Значения перенесены один к одному.
  Проверки зелёные: `typecheck:assets`, `typecheck:test`, `npx jest` (71 файл, 621 тест),
  `npx jest --coverage` (98.09/93.24/98.8/98 при порогах 95/90/95/95), `npm run build:web`.

- 2026-12-02 — заход 1 закрыт (Ф1.2, Ф1.3): порт `ILogger`/`CcLogger` вместо `typeof cc` в
  `GameController`, готовность бустера отвечает `GameSession.TrySelectBooster`. Проверки зелёные:
  `typecheck:assets`, `typecheck:test`, `npx jest` (71 файл, 617 тестов), `npm run build:web`.
  Отклонение от плана: `BoosterInventory.CanSpend` остался публичным — иначе правило «есть заряд»
  пришлось бы продублировать в сессии (`GetCount(type) > 0`).

- 2026-12-02 — решения Пользователя по трём оставшимся пунктам приняты и внесены в план: Ф1.1 отложен
  (сид из часов остаётся, запись — в «Отложено осознанно»), Ф3.1 — полный разнос правил по режимам
  (шаги 1–3, `IFieldRules` + `BlastFieldRules`/`Match3FieldRules`, `ShuffleFeature` без флага режима),
  Ф4.4 — перенос четырёх литералов в секцию `animation`. Порядок заходов переставлен по риску:
  Ф1.2+Ф1.3 → Ф4.4 → Ф2.2 → Ф2.1 → Ф3.2 → Ф3.1; открытых вопросов в плане не осталось.

- 2026-12-02 — ссылки на удалённые треки починены: `MATCH3_PLAN.md` больше не ссылается на фазы
  `REVIEW_PLAN.md` (заменены на имена файлов и нейтральные формулировки), `MERGE_PLAN.md:355,436`
  ссылается на раздел «Устройство» этого файла вместо снятых Б1–Б4. Факты по открытым решениям
  (Ф1.1, Ф2.3, Ф3.1, Ф4.4) сверены с кодом: `GameLevelBuilder.RandomSeed()` без вызовов,
  `Board` держит четыре метода без прод-вызовов, `MatchTicker` — визуальный такт.

- 2026-12-02 — план переписан по итогам анализа кода против принципов WF: прежний чеклист
  (закрытые шаги 1–8, раздел «Вид матча») сжат до фактического устройства, работы разложены на четыре
  фазы по отклонениям П1–П11. `REVIEW_PLAN.md` (трек ревью 2026-12-01, фазы 0–7 закрыты) удалён —
  история остаётся в git.
- 2026-12-02 — бесконечный матч переведён с отдельного конфига на вид матча (`MatchKind` в
  `core/MatchParts.ts`): `endless-config.json` удалён, выбор — галочка в главном меню.
