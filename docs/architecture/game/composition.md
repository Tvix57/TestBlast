# Game: композиция сцены и игровой контроллер

Назначение: сборка сцены из конфигов, оркестрация матча на верхнем уровне и мост «жест → сессия».

## Классы

### Root
<a id="root"></a>

**Назначение.** Синглтон-композиция: владеет `GameContext`, менеджерами диалогов и сцен.

**Принцип работы.** `Initialize` валидирует конфиги, строит раскладки полей и `GameContext`;
повторный вызов без `Reset` — ошибка.

Поля:

- <a id="root-_instance"></a>`_instance` — Поле хранит единственный экземпляр `Root`. Свойство `Instance` создаёт его при первом обращении.
- <a id="root-_context"></a>`_context` — Поле хранит контекст игры. Метод `Initialize` создаёт его из конфигов.
- <a id="root-_dialogs"></a>`_dialogs` — Поле хранит менеджер диалогов. Метод `ResolveDialogManager` отдаёт его сцене.
- <a id="root-_scenes"></a>`_scenes` — Поле хранит менеджер сцен. Метод `ResolveSceneManager` отдаёт его сцене.

Методы:

- <a id="root-Instance"></a>`get Instance` — Метод возвращает ленивый синглтон композиции.
- <a id="root-Context"></a>`Context` — Метод возвращает готовый контекст игры из композиции.
- <a id="root-IsReady"></a>`IsReady` — Метод отвечает, готов ли `Root` к работе.
- <a id="root-ResolveDialogManager"></a>`ResolveDialogManager()` — Метод возвращает созданный менеджер диалогов.
- <a id="root-ResolveSceneManager"></a>`ResolveSceneManager()` — Метод возвращает созданный менеджер сцен.
- <a id="root-Reset"></a>`Reset()` — Метод очищает контекст, менеджер диалогов и менеджер сцен.
- <a id="root-Initialize"></a>`Initialize(config, boosterConfig, fieldConfigs, dialogs, scenes)` — Метод проверяет конфиги, строит раскладки полей и создаёт `GameContext`. Менеджер диалогов может быть не заполнен в префабе: тогда окна просто не откроются, и метод не считает это ошибкой.

`RootComponent` (`cc.Component`) — читает `JsonAsset`-конфиги и ссылки на сцену/диалоги, зовёт `Root.Initialize`.

Поля (`RootComponent`):

- <a id="root-component-gameConfigAsset"></a>`gameConfigAsset` — Поле хранит JSON-ассет конфига игры. Метод `onLoad` читает его `json` как `IGameConfig`.
- <a id="root-component-boosterConfigAsset"></a>`boosterConfigAsset` — Поле хранит JSON-ассет конфига бустеров. Метод `onLoad` читает его `json` как `IBoosterConfigFile`.
- <a id="root-component-fieldConfigAsset"></a>`fieldConfigAsset` — Поле хранит JSON-ассет вариантов поля. Метод `onLoad` читает его `json` как `IFieldConfigFile`.
- <a id="root-component-sceneManager"></a>`sceneManager` — Поле хранит менеджер сцен из префаба. Метод `onLoad` передаёт его в `Root.Instance.Initialize`.
- <a id="root-component-dialogManager"></a>`dialogManager` — Поле хранит менеджер окон из префаба. Метод `onLoad` передаёт его в `Root.Instance.Initialize`.

Методы (`RootComponent`):

- <a id="root-component-onLoad"></a>`onLoad()` — Метод читает конфиги и ссылки сцены и зовёт `Root.Instance.Initialize`.

### MainSceneComponent
<a id="main-scene-component"></a>

**Назначение.** `cc.Component` главной сцены: связывает виды с контроллером сцены.

Поля:

- <a id="main-scene-component-boardView"></a>`boardView` — Поле хранит вид доски из префаба. Метод `onLoad` передаёт его в `MainSceneController.Create`.
- <a id="main-scene-component-hudView"></a>`hudView` — Поле хранит вид HUD из префаба. Метод `onLoad` передаёт его в `MainSceneController.Create`.
- <a id="main-scene-component-boostersView"></a>`boostersView` — Поле хранит вид панели бустеров из префаба. Метод `onLoad` передаёт его в `MainSceneController.Create`.
- <a id="main-scene-component-pauseButton"></a>`pauseButton` — Поле хранит кнопку паузы из префаба. Метод `onLoad` подписывает её клик, а `onDestroy` отписывает.
- <a id="main-scene-component-_sceneController"></a>`_sceneController` — Поле хранит контроллер сцены. Метод `onLoad` создаёт его через `MainSceneController.Create`.

Методы:

- <a id="main-scene-component-onLoad"></a>`onLoad()` — Метод собирает `MainSceneController.Create`, подписывает кнопку паузы и зовёт `Start`. Планировщик такта он передаёт через `cc.schedule`: такт 0 из `animation.hud.tickSeconds` идёт каждый кадр и двигает шкалу таймера без рывков.
- <a id="main-scene-component-onEnable"></a>`onEnable()` — Метод запускает таймер матча при включении сцены.
- <a id="main-scene-component-onDisable"></a>`onDisable()` — Метод останавливает таймер матча при выключении сцены.
- <a id="main-scene-component-onDestroy"></a>`onDestroy()` — Метод отписывает кнопки и зовёт `Dispose` контроллера.
- <a id="main-scene-component-onPauseClick"></a>`onPauseClick()` — Метод открывает окно паузы по нажатию кнопки.
- <a id="main-scene-component-LoadField"></a>`LoadField(fieldVariant)` — Метод переключает вариант поля через контроллер сцены.

### MainSceneController
<a id="main-scene-controller"></a>

**Назначение.** Оркестратор сцены: меню → старт → игра → пауза → финал.

**Принцип работы.** Владеет `GameContext`, `DialogsController`, `GameController` и `MatchTicker`.
Решение «можно/нельзя» принимает по состоянию сессии; вид лишь отображает.

Поля:

- <a id="main-scene-controller-_context"></a>`_context` — Поле хранит контекст игры. Из него контроллер создаёт сессии матчей.
- <a id="main-scene-controller-_dialogs"></a>`_dialogs` — Поле хранит контроллер диалогов. Через него контроллер открывает окна меню, паузы и финала.
- <a id="main-scene-controller-_boardView"></a>`_boardView` — Поле хранит вид доски. Метод `bindGame` передаёт его в `GameController` и вызывает `Init` поля.
- <a id="main-scene-controller-_hudView"></a>`_hudView` — Поле хранит вид HUD. Метод `bindGame` привязывает к нему сессию.
- <a id="main-scene-controller-_boostersView"></a>`_boostersView` — Поле хранит панель бустеров. Метод `bindGame` привязывает к ней инвентарь сессии.
- <a id="main-scene-controller-_logger"></a>`_logger` — Поле хранит логгер сцены. Контроллер передаёт его в `GameController`.
- <a id="main-scene-controller-_gameController"></a>`_gameController` — Поле хранит контроллер игры текущего матча. Метод `bindGame` создаёт его для новой сессии.
- <a id="main-scene-controller-_ticker"></a>`_ticker` — Поле хранит такт часов матча. Метод `startTicker` запускает его с тактом из конфига сессии.
- <a id="main-scene-controller-_nextLevel"></a>`_nextLevel` — Поле хранит номер уровня для нового матча. Метод `returnToMainMenu` пишет сюда уровень из `ProgressAfter`.
- <a id="main-scene-controller-_nextFieldVariant"></a>`_nextFieldVariant` — Поле хранит вариант поля для нового матча. Метод `returnToMainMenu` пишет его.
- <a id="main-scene-controller-_matchKind"></a>`_matchKind` — Поле хранит вид матча. Метод `selectMode` пишет его и передаёт в `CreateSession`.

Методы:

- <a id="main-scene-controller-Create"></a>`static Create(boardView, hudView, scheduler, boostersView)` — Метод создаёт контроллер сцены из готового `Root.Instance.Context`.
- <a id="main-scene-controller-constructor"></a>`constructor(context, dialogs, boardView, hudView, scheduler, boostersView, logger)` — Метод запоминает зависимости сцены и создаёт `MatchTicker`.
- <a id="main-scene-controller-Start"></a>`Start()` — Метод показывает главное меню на старте сцены.
- <a id="main-scene-controller-OpenPauseDialog"></a>`OpenPauseDialog()` — Метод открывает окно паузы только в состоянии `Playing`.
- <a id="main-scene-controller-ResumeTimer"></a>`ResumeTimer()` — Метод запускает тик часов матча.
- <a id="main-scene-controller-SuspendTimer"></a>`SuspendTimer()` — Метод останавливает тик часов матча.
- <a id="main-scene-controller-Dispose"></a>`Dispose()` — Метод останавливает тик, снимает игру с каналов и отписывает диалоги.
- <a id="main-scene-controller-OnTick"></a>`OnTick()` — Метод обновляет таймер на такте часов.
- <a id="main-scene-controller-OnExpired"></a>`OnExpired()` — Метод завершает матч, когда время вышло.
- <a id="main-scene-controller-OnMatchEnded"></a>`OnMatchEnded(result)` — Метод показывает окно финала с итогом матча.
- <a id="main-scene-controller-OnPauseChanged"></a>`OnPauseChanged(paused)` — Метод запускает или останавливает тик по переходу паузы.
- <a id="main-scene-controller-LoadField"></a>`LoadField(fieldVariant)` — Метод переключает вариант поля по значению `fieldVariant`.
- <a id="main-scene-controller-session"></a>`session` — Внутренний метод возвращает текущую сессию сцены.
- <a id="main-scene-controller-showMainMenu"></a>`showMainMenu()` — Внутренний метод показывает меню или запускает режим по умолчанию. Если префаба меню нет (например, старая сборка), метод не блокирует игру и берёт режим из каталога.
- <a id="main-scene-controller-selectMode"></a>`selectMode(mode, kind?)` — Внутренний метод создаёт сессию режима и запускает матч.
- <a id="main-scene-controller-returnToMainMenu"></a>`returnToMainMenu()` — Внутренний метод возвращает сцену в главное меню.
- <a id="main-scene-controller-resumeMatch"></a>`resumeMatch()` — Внутренний метод снимает паузу матча.
- <a id="main-scene-controller-bindGame"></a>`bindGame()` — Внутренний метод связывает виды сцены с контроллером игры.
- <a id="main-scene-controller-disposeGame"></a>`disposeGame()` — Внутренний метод снимает игру с каналов событий.
- <a id="main-scene-controller-startMatch"></a>`startMatch()` — Внутренний метод запускает матч и тик часов.
- <a id="main-scene-controller-startNewMatch"></a>`startNewMatch(transition)` — Внутренний метод применяет переход сессии, связывает виды и запускает матч.
- <a id="main-scene-controller-startTicker"></a>`startTicker()` — Внутренний метод запускает тик часов матча.
- <a id="main-scene-controller-showEndDialog"></a>`showEndDialog(result)` — Внутренний метод открывает окно финала с итогом матча.
- <a id="main-scene-controller-restart"></a>`restart(result)` — Внутренний метод запускает следующий уровень или вариант поля.

### GameController
<a id="game-controller"></a>

**Назначение.** Мост «жест → сессия»: принимает клики/свайпы/бустеры и ведёт их в `GameSession`.

**Принцип работы.** Реализует порты событий вида: `ITileClickHandler`, `ISwipeHandler` и `IBoosterClickHandler`. Финал
контроллер рассылает через `AbstractDispatcher<IMatchEndHandler>` один раз (`MatchFlow.TryEnd`).

Типы:

- <a id="ITileClickHandler"></a>`ITileClickHandler` — Интерфейс принимает клик по клетке. Метод `OnTileClick(cell)` передаёт выбранную клетку.
- <a id="ISwipeHandler"></a>`ISwipeHandler` — Интерфейс принимает свайп между клетками. Метод `OnSwipe(from, to)` передаёт пару клеток.
- <a id="IBoosterClickHandler"></a>`IBoosterClickHandler` — Интерфейс принимает выбор бустера. Метод `OnBoosterClick(type)` передаёт тип бустера.

Поля:

- <a id="game-controller-_game"></a>`_game` — Поле хранит сессию текущего матча. Контроллер передаёт ей клики, свайпы и выбор бустера.
- <a id="game-controller-_boardView"></a>`_boardView` — Поле хранит вид доски. Через него контроллер проигрывает шаги хода и показывает отказ.
- <a id="game-controller-_boostersView"></a>`_boostersView` — Поле хранит панель бустеров. Через неё контроллер показывает выбор бустера и отказ.
- <a id="game-controller-_logger"></a>`_logger` — Поле хранит логгер. Контроллер пишет в него ошибки хода и неподходящего режима.
- <a id="game-controller-_flow"></a>`_flow` — Поле хранит поток матча. Метод `canInput` спрашивает поток о фазе, а `playTurn` переводит её.
- <a id="game-controller-_selectedBooster"></a>`_selectedBooster` — Поле хранит выбранный бустер. Пока значение не `null`, клик по клетке применяет бустер.
- <a id="game-controller-_pickedCell"></a>`_pickedCell` — Поле хранит выбранную клетку свайпа или обмена. Метод `pickCell` ставит и снимает подсветку.
- <a id="game-controller-_firstCell"></a>`_firstCell` — Поле хранит первую клетку парного бустера. Метод `handlePairTarget` ждёт второго клика.

Методы:

- <a id="game-controller-constructor"></a>`constructor(game, boardView, boostersView, logger)` — Метод запоминает зависимости и подписывает игру на каналы видов.
- <a id="game-controller-Dispose"></a>`Dispose()` — Метод отписывает игру от каналов видов.
- <a id="game-controller-Start"></a>`Start()` — Метод запускает матч через сессию.
- <a id="game-controller-ExpireTimer"></a>`ExpireTimer()` — Метод завершает матч по истечении таймера.
- <a id="game-controller-OnTileClick"></a>`OnTileClick(cell)` — Метод обрабатывает клик по клетке по словарю режима. Выбранный бустер получает клетку как цель. Режим с действием `Click` (blast) снимает группу сразу, а режим без клика (match-3) меняет два соседних тайла местами. Если режим не объявил ни клик, ни обмен, метод пишет ошибку в журнал и не ставит выделение.
- <a id="game-controller-OnSwipe"></a>`OnSwipe(from, to)` — Метод обрабатывает свайп между клетками. Если обмена в режиме нет, свайп работает как клик.
- <a id="game-controller-OnBoosterClick"></a>`OnBoosterClick(type)` — Метод выбирает бустер. Готовность бустера решает сессия через `GameSession.TrySelectBooster`, а контроллер только показывает отклик: недоступный бустер получает `PlayUnavailable`.
- <a id="game-controller-clickSwap"></a>`clickSwap(cell)` — Внутренний метод обменивает две клетки двумя кликами.
- <a id="game-controller-pickCell"></a>`pickCell(cell)` — Внутренний метод выделяет тайл для обмена.
- <a id="game-controller-clearPicked"></a>`clearPicked()` — Внутренний метод снимает выделение тайла.
- <a id="game-controller-handleBoosterTarget"></a>`handleBoosterTarget(cell)` — Внутренний метод передаёт клетку как цель бустера.
- <a id="game-controller-handlePairTarget"></a>`handlePairTarget(cell, type)` — Внутренний метод передаёт клетку как вторую цель парного бустера.
- <a id="game-controller-playTurn"></a>`playTurn(result, cell)` — Внутренний метод проигрывает шаги хода. Вход уже отсечён
  `canInput`, а машина потока откажет в нелегальном переходе.
- <a id="game-controller-canInput"></a>`canInput()` — Внутренний метод отвечает, принимает ли поток ввод в состоянии `Playing`.
- <a id="game-controller-notifyFinished"></a>`notifyFinished()` — Внутренний метод рассылает финал один раз через `MatchFlow.TryEnd`.
- <a id="game-controller-clearSelection"></a>`clearSelection()` — Внутренний метод сбрасывает выбор клетки на доске.

### MatchFlow
<a id="match-flow"></a>

**Назначение.** Поток матча в контроллере: идёт ли анимация хода и отдан ли финал сцене.

**Принцип работы.** <a id="MatchPhase"></a>`MatchPhase { Idle, Animating, Ended }` на `TransitionTable`: ввод — только между
ходами, финал — один раз.

Поля:

- <a id="match-flow-_table"></a>`_table` — Поле хранит таблицу переходов фаз. Методы `TryBeginTurn`, `TryEndTurn` и `Reset` меняют через неё фазу.

Методы:

- <a id="match-flow-constructor"></a>`constructor()` — Метод строит таблицу переходов из `Idle` в `Animating` и `Ended`.
- <a id="match-flow-Phase"></a>`Phase` — Метод возвращает текущую фазу потока матча.
- <a id="match-flow-CanAcceptInput"></a>`CanAcceptInput` — Метод отвечает, принимает ли поток ввод между ходами.
- <a id="match-flow-TryBeginTurn"></a>`TryBeginTurn()` — Метод переводит поток в фазу анимации хода.
- <a id="match-flow-TryEndTurn"></a>`TryEndTurn()` — Метод возвращает поток из анимации в ожидание хода.
- <a id="match-flow-TryEnd"></a>`TryEnd()` — Метод даёт `true` ровно один раз: так финал уходит сцене.
- <a id="match-flow-Reset"></a>`Reset()` — Метод возвращает поток матча в фазу `Idle`.

### MatchTicker
<a id="match-ticker"></a>

**Назначение.** Такт часов HUD: момент перерисовки таймера.

**Принцип работы.** Планировщик даёт такт; значение
остатка читает HUD-контроллер, у часов нет своей копии времени.

Типы:

- <a id="IMatchScheduler"></a>`IMatchScheduler { Schedule(callback, intervalSeconds), Unschedule(callback) }` — Интерфейс задаёт планировщик такта: в сцене это `cc.schedule`, в тестах — фейк.
- <a id="ITickerHandler"></a>`ITickerHandler { OnTick(), OnExpired() }` — Интерфейс принимает такт часов. Метод `OnTick` сообщает о такте, метод `OnExpired` сообщает о конце времени.

Поля:

- <a id="match-ticker-_scheduler"></a>`_scheduler` — Поле хранит планировщик такта. Методы `Start` и `Stop` ставят и снимают такт через него.
- <a id="match-ticker-_holder"></a>`_holder` — Поле хранит держатель сессии. Метод `readTimer` читает через него таймер матча.
- <a id="match-ticker-_handler"></a>`_handler` — Поле хранит обработчик такта. Метод `Refresh` зовёт его `OnTick` или `OnExpired`.
- <a id="match-ticker-_tick"></a>`_tick` — Поле хранит функцию такта. Она вызывает `Refresh`, поэтому планировщик получает один и тот же колбэк.
- <a id="match-ticker-_scheduled"></a>`_scheduled` — Поле хранит признак запущенного такта. Метод `Start` ставит его, а `Stop` снимает.

Методы:

- <a id="match-ticker-constructor"></a>`constructor(scheduler, holder, handler)` — Метод запоминает планировщик, держатель сессии и обработчик такта.
- <a id="match-ticker-CanTick"></a>`CanTick` — Метод отвечает, включён ли таймер сессии.
- <a id="match-ticker-Start"></a>`Start(intervalSeconds)` — Метод запускает такт часов с заданным интервалом.
- <a id="match-ticker-Stop"></a>`Stop()` — Метод останавливает такт часов матча.
- <a id="match-ticker-Refresh"></a>`Refresh()` — Метод зовёт `OnTick` и `OnExpired` обработчика такта.
- <a id="match-ticker-readTimer"></a>`readTimer()` — Внутренний метод возвращает таймер текущей сессии.

### Порты событий и логгер
<a id="logger"></a>

**Назначение.** Каналы игровых событий и порт отчёта об ошибке.

Каналы: вид рассылает, игра подписывается. Вместо полей-колбэков у видов — интерфейс события
и `AbstractDispatcher` на стороне отправителя.

Типы:

- Файл `MatchEvents.ts` объявляет интерфейсы событий: `ITileClickHandler.OnTileClick`,
  `ISwipeHandler.OnSwipe(from, to)`, `IBoosterClickHandler.OnBoosterClick(type)`.
- <a id="IMatchEndHandler"></a>`IMatchEndHandler { OnMatchEnded(result) }` — Интерфейс принимает финал матча. Метод `OnMatchEnded(result)` передаёт исход матча.
- <a id="ISessionHolder"></a>`ISessionHolder { Session }` — Интерфейс задаёт держатель сессии, который пересоздаёт её на каждый матч.
- <a id="ILogger"></a>`ILogger { Error(message) }` — Интерфейс задаёт порт отчёта об ошибке. Метод `Error` пишет сообщение.

Класс `CcLogger`:

- <a id="cc-logger-Error"></a>`Error(message)` — Метод пишет ошибку в `cc`. Это единственное место, где `game/` отдаёт ошибку движку.

## Карта файлов

Прямое: `game/Root.ts`, `game/RootComponent.ts`, `game/MainSceneComponent.ts`,
`game/GameController.ts`, `game/controllers/MainSceneController.ts`, `MatchFlow.ts`, `MatchTicker.ts`,
`game/events/MatchEvents.ts`, `game/ISessionHolder.ts`, `game/ILogger.ts`, `game/CcLogger.ts`;
тесты `game-root.test.ts`, `game-controller.test.ts`, `game-controller-booster.test.ts`,
`main-scene-controller.test.ts`, `match-flow.test.ts`, `match-ticker.test.ts`, `game-pause.test.ts`.

Косвенное: `game/BoardView.ts`, `game/views/*`, `game/dialogs/*`.
