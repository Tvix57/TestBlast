# Game: HUD и бустеры

Назначение: отображение очков/ходов/времени и панель бустеров. Виды применяют готовые значения,
контроллеры читают счётчики и переводят их в вызовы вида.

## Классы

### HudView
<a id="hud-view"></a>

**Назначение.** Вид HUD: счёт, ходы, таймер и всплывающее «+N».

**Принцип работы.** `cc.Component implements IHudView`; держит внутренний `HudController`. Подпись
времени обновляется только при изменении текста, шкала — непрерывно (доля остатка от лимита).
Что показывать, решает контроллер: у вида нет своей копии времени и лимитов — `SetMoves` получает
`left` и готовый флаг `showLimit`, `SetTime` — остаток, лимит и флаг «таймер включён», а `RefreshTime`
(такт часов из сцены) лишь дочитывает текущее значение у HUD-контроллера. Оформление (`_animation`) приходит
из конфига сессии: такт подписи времени и всплывающее число очков.

Типы:

- <a id="IHudView"></a>`IHudView` — Интерфейс задаёт вид HUD для контроллера: привязка сессии, цель, счёт, ходы, время и такт часов.

Поля:

- <a id="hud-view-scoreLabel"></a>`scoreLabel` — Поле хранит метку счёта из префаба HUD. Метод `refreshScore` пишет в неё текст.
- <a id="hud-view-movesLabel"></a>`movesLabel` — Поле хранит метку остатка ходов из префаба HUD.
- <a id="hud-view-timeLabel"></a>`timeLabel` — Поле хранит метку времени из префаба HUD.
- <a id="hud-view-movesNode"></a>`movesNode` — Поле хранит узел блока ходов. Метод `SetMoves` включает и выключает его по флагу лимита.
- <a id="hud-view-timerRoot"></a>`timerRoot` — Поле хранит узел блока таймера. Метод `SetTime` включает и выключает его по флагу таймера.
- <a id="hud-view-timeBar"></a>`timeBar` — Поле хранит шкалу времени. Метод `refreshTimeBar` пишет в неё долю остатка.
- <a id="hud-view-_controller"></a>`_controller` — Поле хранит контроллер HUD. Метод `Bind` создаёт его для переданной сессии.
- <a id="hud-view-_animation"></a>`_animation` — Поле хранит оформление HUD из конфига сессии: такт подписи времени и всплывающее число очков.
- <a id="hud-view-_target"></a>`_target` — Поле хранит цель по очкам. От неё зависит текст счёта.
- <a id="hud-view-_score"></a>`_score` — Поле хранит текущий счёт для текста метки.
- <a id="hud-view-_lastTime"></a>`_lastTime` — Поле хранит последний текст времени. Метка обновляется только при смене текста.

Методы:

- <a id="hud-view-Bind"></a>`Bind(session)` — Метод создаёт `HudController` для переданной сессии.
- <a id="hud-view-SetTarget"></a>`SetTarget(target)` — Метод показывает цель матча в HUD.
- <a id="hud-view-SetScore"></a>`SetScore(score)` — Метод показывает текущий счёт в HUD.
- <a id="hud-view-ShowScoreGain"></a>`ShowScoreGain(points)` — Метод показывает всплывающее число прибавки очков.
- <a id="hud-view-SetMoves"></a>`SetMoves(left, showLimit)` — Метод показывает остаток ходов и доступность лимита.
- <a id="hud-view-SetTime"></a>`SetTime(remainingSeconds, limitSeconds, showTimer)` — Метод показывает остаток времени, лимит и признак таймера.
- <a id="hud-view-RefreshTime"></a>`RefreshTime()` — Метод обновляет время на такте часов сцены.
- <a id="hud-view-onDestroy"></a>`onDestroy()` — Метод снимает контроллер HUD и подписки вида.
- <a id="hud-view-refreshScore"></a>`refreshScore()` — Внутренний метод пишет текст счёта в метку. Без цели по очкам счёт идёт сам по себе: форма « / 0» игроку ничего не говорит.
- <a id="hud-view-refreshTimeLabel"></a>`refreshTimeLabel(remainingSeconds)` — Внутренний метод пишет текст времени в метку.
- <a id="hud-view-refreshTimeBar"></a>`refreshTimeBar(remainingSeconds, limitSeconds)` — Внутренний метод обновляет шкалу времени по остатку и лимиту.
- <a id="hud-view-dispose"></a>`dispose()` — Внутренний метод снимает контроллер HUD.

### HudController
<a id="hud-controller"></a>

**Назначение.** Мост «счётчики → HUD».

**Принцип работы.** Реализует `IScoreHandler`/`IMovesHandler`; время — не событие модели, а такт:
остаток и лимит читаются у таймера сессии.

Поля:

- <a id="hud-controller-_view"></a>`_view` — Поле хранит вид HUD. Контроллер передаёт ему готовые значения.
- <a id="hud-controller-_session"></a>`_session` — Поле хранит сессию. Из неё контроллер читает счёт, ходы и таймер.

Методы:

- <a id="hud-controller-constructor"></a>`constructor(view, session)` — Метод подписывает счёт и ходы и синхронизирует вид.
- <a id="hud-controller-Dispose"></a>`Dispose()` — Метод отписывает счёт и ходы от вида.
- <a id="hud-controller-OnScoreChanged"></a>`OnScoreChanged(score, gain)` — Метод передаёт счёт и прибавку в вид HUD.
- <a id="hud-controller-OnMovesChanged"></a>`OnMovesChanged(left, limit)` — Метод передаёт остаток ходов и лимит в вид HUD.
- <a id="hud-controller-RefreshTime"></a>`RefreshTime()` — Метод читает таймер сессии и передаёт время в вид.
- <a id="hud-controller-sync"></a>`sync()` — Внутренний метод заполняет вид начальными счётчиками.

### BoostersView
<a id="boosters-view"></a>

**Назначение.** Панель кнопок бустеров.

**Принцип работы.** `cc.Component implements IBoostersView`; канал кликов живёт в виде и не рвётся
при `Bind` (кнопки пересоздаются): подписки сцены переживают `Bind`, который пересоздаёт и кнопки,
и `BoostersController`. Набор кнопок приходит готовым списком `IBoosterConfig[]` — каталог
бустеров вид не читает, число зарядов ему присылают через `SetCount`.

Типы:

- <a id="IBoostersView"></a>`IBoostersView` — Интерфейс задаёт панель бустеров для контроллера: привязка инвентаря, канал кликов, число зарядов, выбор и отказ.

Поля:

- <a id="boosters-view-buttonPrefab"></a>`buttonPrefab` — Поле хранит префаб кнопки бустера из префаба панели.
- <a id="boosters-view-boosterLayout"></a>`boosterLayout` — Поле хранит узел-контейнер кнопок из префаба панели.
- <a id="boosters-view-_buttons"></a>`_buttons` — Поле хранит кнопки бустеров по типу. Метод `Bind` создаёт их по списку бустеров.
- <a id="boosters-view-_controller"></a>`_controller` — Поле хранит контроллер панели. Метод `Bind` создаёт его для переданного инвентаря.
- <a id="boosters-view-_clicks"></a>`_clicks` — Поле хранит канал кликов панели. Метод `onButtonClick` передаёт в него тип бустера.

Методы:

- <a id="boosters-view-AddHandler"></a>`AddHandler(handler)` — Метод добавляет обработчик в канал кликов панели.
- <a id="boosters-view-RemoveHandler"></a>`RemoveHandler(handler)` — Метод убирает обработчик из канала кликов панели.
- <a id="boosters-view-Bind"></a>`Bind(inventory, boosters)` — Метод создаёт кнопки по списку бустеров и `BoostersController`.
- <a id="boosters-view-SetCount"></a>`SetCount(type, count)` — Метод показывает число зарядов на кнопке бустера.
- <a id="boosters-view-Select"></a>`Select(type)` — Метод выделяет кнопку выбранного бустера.
- <a id="boosters-view-ClearSelection"></a>`ClearSelection()` — Метод снимает выделение со всех кнопок бустеров.
- <a id="boosters-view-PlayUnavailable"></a>`PlayUnavailable(type)` — Метод проигрывает отказ недоступного бустера на кнопке.
- <a id="boosters-view-onDestroy"></a>`onDestroy()` — Метод снимает кнопки и подписки панели бустеров.
- <a id="boosters-view-onButtonClick"></a>`onButtonClick(type)` — Внутренний метод передаёт клик по кнопке в канал
  `_clicks`.
- <a id="boosters-view-clearButtons"></a>`clearButtons()` — Внутренний метод удаляет кнопки бустеров с панели.
- <a id="boosters-view-getContainer"></a>`getContainer()` — Внутренний метод возвращает узел контейнера кнопок.
- <a id="boosters-view-dispose"></a>`dispose()` — Внутренний метод снимает контроллер панели бустеров.

### BoosterButtonView
<a id="booster-button-view"></a>

**Назначение.** Кнопка одного бустера.

**Принцип работы.** `cc.Component`. Клик — событие `CLICK` с типом бустера, панель решает,
что с ним делать (тип приезжает событием, а не хранится в кнопке как колбэк).

Константы:

- <a id="booster-button-view-CLICK"></a>`CLICK = 'booster-button-click'` — Константа задаёт имя события нажатия кнопки. Событие несёт тип бустера.

Поля:

- <a id="booster-button-view-icon"></a>`icon` — Поле хранит спрайт иконки кнопки из префаба.
- <a id="booster-button-view-countLabel"></a>`countLabel` — Поле хранит метку числа зарядов из префаба.
- <a id="booster-button-view-bombIcon"></a>`bombIcon` — Поле хранит спрайт иконки бустера `Bomb`.
- <a id="booster-button-view-teleportIcon"></a>`teleportIcon` — Поле хранит спрайт иконки бустера `Teleport`.
- <a id="booster-button-view-_type"></a>`_type` — Поле хранит тип бустера кнопки. Метод `Setup` пишет его, а `onTouchEnd` передаёт в событие.

Методы:

- <a id="booster-button-view-Setup"></a>`Setup(type)` — Метод задаёт тип и иконку кнопки и подписывает касание.
- <a id="booster-button-view-SetCount"></a>`SetCount(count)` — Метод показывает число зарядов и затемняет кнопку при нуле.
- <a id="booster-button-view-SetSelected"></a>`SetSelected(selected)` — Метод показывает или снимает выделение кнопки.
- <a id="booster-button-view-PlayUnavailable"></a>`PlayUnavailable()` — Метод проигрывает тряску недоступной кнопки.
- <a id="booster-button-view-onDestroy"></a>`onDestroy()` — Метод отписывает касание кнопки бустера.
- <a id="booster-button-view-resolveIcon"></a>`resolveIcon(type)` — Внутренний метод находит иконку по типу бустера.
- <a id="booster-button-view-onTouchEnd"></a>`onTouchEnd()` — Внутренний метод посылает событие клика с типом бустера.

### BoostersController
<a id="boosters-controller"></a>

**Назначение.** Мост «инвентарь → панель бустеров».

**Принцип работы.** Реализует `IBoosterHandler`; подписывается на `BoosterInventory`.

Поля:

- <a id="boosters-controller-_inventory"></a>`_inventory` — Поле хранит инвентарь бустеров. Конструктор подписывает контроллер на его события.
- <a id="boosters-controller-_view"></a>`_view` — Поле хранит панель бустеров. Метод `OnBoosterCountChanged` передаёт ей число зарядов.

Методы:

- <a id="boosters-controller-constructor"></a>`constructor(view, inventory)` — Метод подписывает панель на инвентарь бустеров.
- <a id="boosters-controller-Dispose"></a>`Dispose()` — Метод отписывает панель от инвентаря бустеров.
- <a id="boosters-controller-OnBoosterCountChanged"></a>`OnBoosterCountChanged(type, count)` — Метод передаёт число зарядов в `SetCount` вида.

## Карта файлов

Прямое: `game/views/HudView.ts`, `game/views/BoostersView.ts`, `game/views/BoosterButtonView.ts`,
`game/controllers/HudController.ts`, `game/controllers/BoostersController.ts`, `game/IHudView.ts`,
`game/IBoostersView.ts`; тесты `hud-view.test.ts`, `hud-controller.test.ts`.
Косвенное: `core/GameSession.ts`, `core/counters`, `game/MainSceneComponent.ts`.
