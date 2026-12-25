# Game: диалоги

Назначение: окна (главное меню, старт, пауза, финал) и тексты режимов/видов матча. Вид ловит нажатие
и показывает решение контроллера; доступность и тексты считает контроллер/каталоги.

## Классы

### DialogManagerComponent / IDialogManager
<a id="dialog-manager-component"></a>

**Назначение.** Менеджер окон: открытие/закрытие, стек, пауза и анимации.

**Принцип работы.** `DialogManagerComponent` (`cc.Component`) держит префабы по `DialogType` и стек открытых окон. Пауза — это окно с `PauseGame === true`; переход
паузы рассылается подписчикам при изменении.

Типы:

- <a id="DialogType"></a>`enum DialogType` — Тип перечисляет окна: `StartDialog`, `EndDialog`, `MainMenuDialog` и `PauseDialog`. Индекс значения равен порядку в массиве префабов.
- <a id="IDialogActions"></a>`IDialogActions { OnConfirm, OnMenu }` — Интерфейс задаёт действия окна `OnConfirm` и `OnMenu`.
  Вид лишь передаёт нажатие кнопки, решение принимает контроллер.
- <a id="IDialogOptions"></a>`IDialogOptions { Actions?, OnSelectMode?, PauseGame?, CloseOnBackground?, Configure? }` — Интерфейс задаёт
  опции окна. Поле `OnSelectMode` задаёт выбор режима в главном меню, это единственное действие окна.
  Поле `Configure` задаёт донастройку вида перед показом. Поле `PauseGame` говорит, что окно держит паузу.
- <a id="IDialogManager"></a>`IDialogManager { OpenDialog, CloseAllDialogs, SetAnimation, AddHandler, RemoveHandler }` — Интерфейс задаёт
  менеджер окон. Метод `SetAnimation` принимает длительности и кривые окон из конфига при инициализации.
  Методы `AddHandler` и `RemoveHandler` подписывают на переходы паузы, о входе и выходе сообщает менеджер.

Поля:

- <a id="dialog-manager-component-dialogPrefabs"></a>`dialogPrefabs` — Поле хранит префабы окон из префаба. Индекс префаба равен значению `DialogType`.
- <a id="dialog-manager-component-_dialogStack"></a>`_dialogStack` — Поле хранит стек открытых окон. Метод `finishClose` убирает окно из стека.
- <a id="dialog-manager-component-_pauseHandlers"></a>`_pauseHandlers` — Поле хранит подписчиков на переход паузы. Метод `syncPause` рассылает им событие.
- <a id="dialog-manager-component-_animation"></a>`_animation` — Поле хранит длительности и кривые анимаций окон. Метод `SetAnimation` пишет его из конфига.

Методы (`DialogManagerComponent`):

- <a id="dialog-manager-component-onDestroy"></a>`onDestroy()` — Метод закрывает все окна и снимает подписки.
- <a id="dialog-manager-component-OpenDialog"></a>`OpenDialog(dialogType, options?)` — Метод создаёт префаб окна по типу, настраивает его и показывает. Уже открытое окно даёт `false`.
- <a id="dialog-manager-component-CloseAllDialogs"></a>`CloseAllDialogs()` — Метод закрывает все окна из стека.
- <a id="dialog-manager-component-SetAnimation"></a>`SetAnimation(animation)` — Метод задаёт длительности и кривые анимаций окон.
- <a id="dialog-manager-component-AddHandler"></a>`AddHandler(handler)` — Метод подписывает обработчик на переходы паузы.
- <a id="dialog-manager-component-RemoveHandler"></a>`RemoveHandler(handler)` — Метод отписывает обработчик от переходов паузы.
- <a id="dialog-manager-component-onCloseRequest"></a>`onCloseRequest(view, onClosed?)` — Внутренний метод обрабатывает запрос закрытия окна.
- <a id="dialog-manager-component-closeDialogView"></a>`closeDialogView(view, onClosed?)` — Внутренний метод скрывает окно и завершает закрытие.
- <a id="dialog-manager-component-finishClose"></a>`finishClose(view)` — Внутренний метод убирает окно из стека открытых.
- <a id="dialog-manager-component-isOpen"></a>`isOpen(dialogType)` — Внутренний метод отвечает, открыто ли окно этого типа.
- <a id="dialog-manager-component-isPaused"></a>`isPaused()` — Внутренний метод отвечает, держит ли паузу хотя бы одно окно.
- <a id="dialog-manager-component-syncPause"></a>`syncPause(wasPaused)` — Внутренний метод рассылает подписчикам переход паузы.
- <a id="dialog-manager-component-destroyView"></a>`destroyView(view)` — Внутренний метод уничтожает узел окна.

### DialogView
<a id="dialog-view"></a>

**Назначение.** База диалога: затемнение, панель, закрытие по фону и кнопки.

**Принцип работы.** Реализует `IDialogView`. Закрытие идёт событием `CLOSE_REQUEST` (`'dialog-close-request'`): решает менеджер, а не вид.
Действия окна приезжают с опциями (`Options.Actions`/`OnSelectMode`), своих полей-колбэков вид не хранит.

Типы:

- <a id="IDialogView"></a>`IDialogView { Show(), Hide(onHidden?) }` — Интерфейс задаёт вид окна для менеджера диалогов.

Константы:

- <a id="dialog-view-CLOSE_REQUEST"></a>`CLOSE_REQUEST = 'dialog-close-request'` — Константа задаёт имя события запроса закрытия окна.

Поля:

- <a id="dialog-view-mask"></a>`mask` — Поле хранит узел затемнения окна из префаба. Метод `onLoad` подписывает на нём `TOUCH_END`.
- <a id="dialog-view-panel"></a>`panel` — Поле хранит узел панели окна из префаба. Метод `Show` анимирует её появление, а `Hide` — скрытие.
- <a id="dialog-view-maskOpacity"></a>`maskOpacity` — Поле хранит прозрачность затемнения окна из префаба.
- <a id="dialog-view-_type"></a>`_type` — Поле хранит тип окна. Метод `SetOpenInfo` пишет его, а `Type` читает.
- <a id="dialog-view-_options"></a>`_options` — Поле хранит опции окна: действия, закрытие по фону и паузу.
- <a id="dialog-view-_handled"></a>`_handled` — Поле хранит признак выполненного действия. Метод `runAction` выполняет действие один раз.
- <a id="dialog-view-_closing"></a>`_closing` — Поле хранит признак закрытия. Метод `MarkClosing` ставит его один раз.
- <a id="dialog-view-_closeOnBackground"></a>`_closeOnBackground` — Поле хранит флаг закрытия по клику на фон. Метод `SetCloseOnBackground` пишет его.
- <a id="dialog-view-_confirmButton"></a>`_confirmButton` — Поле хранит кнопку подтверждения. Метод `BindConfirmButton` подписывает её.
- <a id="dialog-view-_menuButton"></a>`_menuButton` — Поле хранит кнопку меню. Метод `BindMenuButton` подписывает её.
- <a id="dialog-view-_animation"></a>`_animation` — Поле хранит анимацию окна. Метод `SetAnimation` пишет её из конфига.

Методы:

- <a id="dialog-view-onLoad"></a>`onLoad()` — Метод подписывает клик по маске окна.
- <a id="dialog-view-onDestroy"></a>`onDestroy()` — Метод отписывает маску и кнопки окна.
- <a id="dialog-view-BindConfirmButton"></a>`BindConfirmButton(button)` — Метод подписывает кнопку подтверждения на нажатие.
- <a id="dialog-view-UnbindConfirmButton"></a>`UnbindConfirmButton()` — Метод отписывает кнопку подтверждения от нажатия.
- <a id="dialog-view-BindMenuButton"></a>`BindMenuButton(button)` — Метод подписывает кнопку меню на нажатие.
- <a id="dialog-view-UnbindMenuButton"></a>`UnbindMenuButton()` — Метод отписывает кнопку меню от нажатия.
- <a id="dialog-view-onConfirmClick"></a>`onConfirmClick()` — Внутренний метод запускает действие подтверждения.
- <a id="dialog-view-onMenuClick"></a>`onMenuClick()` — Внутренний метод запускает действие меню.
- <a id="dialog-view-Type"></a>`Type` — Метод возвращает тип открытого окна.
- <a id="dialog-view-Options"></a>`Options` — Метод возвращает опции открытого окна.
- <a id="dialog-view-SetOpenInfo"></a>`SetOpenInfo(type, options)` — Метод запоминает тип окна и его опции.
- <a id="dialog-view-SetCloseOnBackground"></a>`SetCloseOnBackground(enabled)` — Метод включает или выключает закрытие по клику на фон.
- <a id="dialog-view-MarkClosing"></a>`MarkClosing()` — Метод помечает окно как закрываемое один раз.
- <a id="dialog-view-SetAnimation"></a>`SetAnimation(animation)` — Метод применяет к окну длительности и кривые анимаций.
- <a id="dialog-view-Show"></a>`Show()` — Метод показывает окно с анимацией появления.
- <a id="dialog-view-Hide"></a>`Hide(onHidden?)` — Метод скрывает окно и зовёт `onHidden` после анимации.
- <a id="dialog-view-Close"></a>`Close(onClosed?)` — Метод посылает менеджеру запрос закрытия окна.
- <a id="dialog-view-StopAnimations"></a>`StopAnimations()` — Метод останавливает текущие анимации окна.
- <a id="dialog-view-confirm"></a>`confirm()` — Внутренний метод вызывает действие подтверждения из опций.
- <a id="dialog-view-runAction"></a>`runAction(callback?)` — Внутренний метод вызывает действие окна один раз.
- <a id="dialog-view-actions"></a>`actions()` — Внутренний метод возвращает действия окна из опций.
- <a id="dialog-view-onMaskClick"></a>`onMaskClick(event)` — Внутренний метод обрабатывает клик по фону окна.

### DialogsController
<a id="dialogs-controller"></a>

**Назначение.** Строит и открывает окна: готовит тексты и флаги для видов.

**Принцип работы.** Владеет `IDialogManager` и `ISessionHolder`; тексты и доступность считает по
каталогам (`GameModeOptions`/`MatchKindOptions`/`TextUtil`), вид лишь применяет.

Поля:

- <a id="dialogs-controller-_dialogs"></a>`_dialogs` — Поле хранит менеджер окон. Контроллер открывает окна через него.
- <a id="dialogs-controller-_holder"></a>`_holder` — Поле хранит держатель сессии. Из него контроллер берёт сессию для текстов и флагов.

Методы:

- <a id="dialogs-controller-constructor"></a>`constructor(dialogs, holder)` — Метод запоминает менеджер окон и держатель сессии.
- <a id="dialogs-controller-OpenMainMenuDialog"></a>`OpenMainMenuDialog(onSelect, kind?, options?)` — Метод открывает главное меню с режимами, их доступностью и видом матча.
- <a id="dialogs-controller-OpenStartDialog"></a>`OpenStartDialog(mode, actions, options?)` — Метод открывает окно старта с правилами режима.
- <a id="dialogs-controller-OpenPauseDialog"></a>`OpenPauseDialog(actions, options?)` — Метод открывает окно паузы матча.
- <a id="dialogs-controller-OpenEndDialog"></a>`OpenEndDialog(data, actions, options?)` — Метод открывает окно финала с итогом матча.
- <a id="dialogs-controller-AddHandler"></a>`AddHandler(handler)` — Метод подписывает обработчик на переходы паузы.
- <a id="dialogs-controller-RemoveHandler"></a>`RemoveHandler(handler)` — Метод отписывает обработчик от переходов паузы.
- <a id="dialogs-controller-buildRulesText"></a>`buildRulesText(mode)` — Внутренний метод собирает текст правил режима через `TextUtil.BuildRules`.

### Виды окон
<a id="dialog-views"></a>

**Назначение.** Конкретные окна: ловят действие и показывают готовые значения.

`MainMenuDialogView` (выбор режима/вида матча):

- <a id="IModeWidgets"></a>`IModeWidgets { Mode, Button, Label }` — Интерфейс задаёт связку «режим — виджеты пункта».
  Это перечисление вёрстки префаба, а не правило режима.

Поля:

- <a id="main-menu-dialog-view-hintLabel"></a>`hintLabel` — Поле хранит метку подсказки из префаба. Метод `SetTexts` пишет в неё текст.
- <a id="main-menu-dialog-view-blastButton"></a>`blastButton` — Поле хранит кнопку режима Blast из префаба. Метод `onLoad` подписывает её.
- <a id="main-menu-dialog-view-blastLabel"></a>`blastLabel` — Поле хранит метку пункта режима Blast. Метод `SetModeTitle` пишет в неё заголовок.
- <a id="main-menu-dialog-view-match3Button"></a>`match3Button` — Поле хранит кнопку режима Match3 из префаба. Метод `onLoad` подписывает её.
- <a id="main-menu-dialog-view-match3Label"></a>`match3Label` — Поле хранит метку пункта режима Match3. Метод `SetModeTitle` пишет в неё заголовок.
- <a id="main-menu-dialog-view-endlessToggle"></a>`endlessToggle` — Поле хранит чекбокс вида матча. Вид лишь показывает флаг, выбранное значение читает контроллер.
- <a id="main-menu-dialog-view-endlessLabel"></a>`endlessLabel` — Поле хранит метку вида матча. Метод `SetTexts` пишет в неё заголовок.
- <a id="main-menu-dialog-view-_matchKind"></a>`_matchKind` — Поле хранит вид матча на случай, когда переключателя нет. Метод `currentMatchKind` читает его без `endlessToggle`.

- <a id="main-menu-dialog-view-onLoad"></a>`onLoad()` — Метод подписывает кнопки режимов на нажатие.
- <a id="main-menu-dialog-view-onDestroy"></a>`onDestroy()` — Метод отписывает кнопки режимов от нажатия.
- <a id="main-menu-dialog-view-SetTexts"></a>`SetTexts(hint, kindTitle)` — Метод задаёт текст подсказки и заголовок вида матча.
- <a id="main-menu-dialog-view-SetModeTitle"></a>`SetModeTitle(mode, title)` — Метод задаёт заголовок пункта режима.
- <a id="main-menu-dialog-view-SetModeEnabled"></a>`SetModeEnabled(mode, enabled)` — Метод задаёт доступность пункта режима.
- <a id="main-menu-dialog-view-SetMatchKind"></a>`SetMatchKind(kind)` — Метод ставит флаг выбранного вида матча.
- <a id="main-menu-dialog-view-onBlastClick"></a>`onBlastClick()` — Метод запрашивает выбор режима Blast.
- <a id="main-menu-dialog-view-onMatch3Click"></a>`onMatch3Click()` — Метод запрашивает выбор режима Match3.
- <a id="main-menu-dialog-view-selectMode"></a>`selectMode(mode)` — Внутренний метод передаёт контроллеру выбранный режим.
- <a id="main-menu-dialog-view-currentMatchKind"></a>`currentMatchKind()` — Внутренний метод читает выбранный вид матча с переключателя.
- <a id="main-menu-dialog-view-findWidgets"></a>`findWidgets(mode)` — Внутренний метод находит виджеты пункта по режиму.
- <a id="main-menu-dialog-view-modeWidgets"></a>`modeWidgets()` — Внутренний метод собирает пары «режим — виджеты» из списка.
- <a id="main-menu-dialog-view-applyEnabled"></a>`applyEnabled(button, label, enabled)` — Внутренний метод применяет доступность к кнопке и метке.
- <a id="main-menu-dialog-view-setText"></a>`setText(label, text)` — Внутренний метод пишет текст в метку.

`StartDialogView`:

Поля:

- <a id="start-dialog-view-titleLabel"></a>`titleLabel` — Поле хранит метку заголовка окна из префаба. Метод `SetTexts` пишет в неё текст.
- <a id="start-dialog-view-rulesLabel"></a>`rulesLabel` — Поле хранит метку правил режима из префаба.
- <a id="start-dialog-view-playLabel"></a>`playLabel` — Поле хранит метку кнопки игры из префаба.
- <a id="start-dialog-view-playButton"></a>`playButton` — Поле хранит кнопку игры из префаба. Метод `onLoad` привязывает её как кнопку подтверждения.
- <a id="start-dialog-view-menuLabel"></a>`menuLabel` — Поле хранит метку кнопки меню из префаба.
- <a id="start-dialog-view-menuButton"></a>`menuButton` — Поле хранит кнопку меню из префаба. Метод `onLoad` привязывает её как кнопку меню.

- <a id="start-dialog-view-onLoad"></a>`onLoad()` — Метод привязывает кнопки подтверждения и меню.
- <a id="start-dialog-view-SetTexts"></a>`SetTexts(title, rules, buttonTitle, menuTitle)` — Метод раскладывает заголовок, правила и тексты кнопок.

`PauseDialogView`:

Поля:

- <a id="pause-dialog-view-titleLabel"></a>`titleLabel` — Поле хранит метку заголовка окна из префаба. Метод `SetTexts` пишет в неё текст.
- <a id="pause-dialog-view-hintLabel"></a>`hintLabel` — Поле хранит метку подсказки окна из префаба.
- <a id="pause-dialog-view-resumeLabel"></a>`resumeLabel` — Поле хранит метку кнопки продолжения из префаба.
- <a id="pause-dialog-view-resumeButton"></a>`resumeButton` — Поле хранит кнопку продолжения из префаба. Метод `onLoad` привязывает её как кнопку подтверждения.
- <a id="pause-dialog-view-menuLabel"></a>`menuLabel` — Поле хранит метку кнопки меню из префаба.
- <a id="pause-dialog-view-menuButton"></a>`menuButton` — Поле хранит кнопку меню из префаба. Метод `onLoad` привязывает её как кнопку меню.

- <a id="pause-dialog-view-onLoad"></a>`onLoad()` — Метод привязывает кнопки подтверждения и меню.
- <a id="pause-dialog-view-SetTexts"></a>`SetTexts(title, hint, resumeTitle, menuTitle)` — Метод раскладывает заголовок, подсказку и тексты кнопок.

`EndDialogView`:

- <a id="IEndDialogData"></a>`IEndDialogData` — Интерфейс задаёт данные итога матча для окна финала.

Поля:

- <a id="end-dialog-view-titleLabel"></a>`titleLabel` — Поле хранит метку заголовка окна из префаба. Метод `SetResult` пишет в неё победу или поражение.
- <a id="end-dialog-view-scoreLabel"></a>`scoreLabel` — Поле хранит метку очков из префаба. Метод `SetResult` пишет в неё счёт и цель.
- <a id="end-dialog-view-detailLabel"></a>`detailLabel` — Поле хранит метку деталей итога из префаба. Метод `buildDetail` собирает для неё текст.
- <a id="end-dialog-view-restartLabel"></a>`restartLabel` — Поле хранит метку кнопки перезапуска из префаба.
- <a id="end-dialog-view-restartButton"></a>`restartButton` — Поле хранит кнопку перезапуска из префаба. Метод `onLoad` привязывает её как кнопку подтверждения.
- <a id="end-dialog-view-menuLabel"></a>`menuLabel` — Поле хранит метку кнопки меню из префаба.
- <a id="end-dialog-view-menuButton"></a>`menuButton` — Поле хранит кнопку меню из префаба. Метод `onLoad` привязывает её как кнопку меню.

- <a id="end-dialog-view-onLoad"></a>`onLoad()` — Метод привязывает кнопки подтверждения и меню.
- <a id="end-dialog-view-SetButtons"></a>`SetButtons(restartTitle, menuTitle)` — Метод задаёт тексты кнопок окна финала.
- <a id="end-dialog-view-SetResult"></a>`SetResult(data)` — Метод показывает итог матча в окне финала.
- <a id="end-dialog-view-buildDetail"></a>`buildDetail(data)` — Внутренний метод собирает строку деталей итога матча.

### Каталоги и тексты
<a id="dialogs"></a>

**Назначение.** Каталоги режимов/видов матча и утилиты текста.

`GameModeOptions`:

- <a id="GAME_MODE_OPTIONS"></a>`GAME_MODE_OPTIONS` — Константа хранит список пунктов главного меню по режимам.
- <a id="IGameModeOption"></a>`IGameModeOption` — Интерфейс описывает пункт меню: режим, заголовок, описание, доступность и правила.
- <a id="IModeRulesText"></a>`IModeRulesText` — Интерфейс задаёт текст правил режима для окна старта.
- <a id="game-mode-options-Find"></a>`Find(mode)` — Метод находит пункт каталога по режиму.
- <a id="game-mode-options-IsAvailable"></a>`IsAvailable(mode)` — Метод отвечает, доступен ли режим по каталогу.
- <a id="game-mode-options-Title"></a>`Title(mode, fallback?)` — Метод возвращает заголовок режима или запасной текст.
- <a id="game-mode-options-DefaultMode"></a>`DefaultMode()` — Метод возвращает первый доступный режим каталога.

`MatchKindOptions`:

- <a id="MATCH_KIND_OPTIONS"></a>`MATCH_KIND_OPTIONS` — Константа хранит список пунктов видов матча.
- <a id="IMatchKindOption"></a>`IMatchKindOption` — Интерфейс описывает пункт вида матча.
- <a id="match-kind-options-Find"></a>`Find(kind)` — Метод находит пункт каталога по виду матча.
- <a id="match-kind-options-Title"></a>`Title(kind, fallback?)` — Метод возвращает заголовок вида матча или запасной текст.

`TextUtil`:

- <a id="ITextOption"></a>`ITextOption { Title, Description }` — Интерфейс задаёт пункт текста: заголовок и описание.
- <a id="text-util-MmSs"></a>`MmSs(remainingSeconds)` — Метод переводит остаток секунд в строку вида `м:сс`.
- <a id="text-util-Plural"></a>`Plural(count, one, few, many)` — Метод выбирает форму слова по числу.
- <a id="text-util-BuildRules"></a>`BuildRules(game, mode?)` — Метод собирает строки правил матча для режима.
- <a id="text-util-BuildModeHint"></a>`BuildModeHint(options)` — Метод собирает подсказку по пунктам режимов.
- <a id="text-util-BuildKindHint"></a>`BuildKindHint(options)` — Метод собирает подсказку по пунктам видов матча.
- <a id="text-util-buildHint"></a>`buildHint(header, options)` — Внутренний метод собирает список пунктов с заголовком.
- <a id="text-util-pushKindLine"></a>`pushKindLine(game, lines)` — Внутренний метод дописывает строку бесконечного матча.
- <a id="text-util-buildLimits"></a>`buildLimits(game)` — Внутренний метод описывает лимиты ходов и времени.

`BlastRulesText` / `Match3RulesText` (правила режима для текстов):

- <a id="blast-rules-text-Build"></a>`BlastRulesText.Build(game)` — Метод собирает строки правил режима blast.
- <a id="match3-rules-text-Build"></a>`Match3RulesText.Build(game)` — Метод собирает строки правил режима match-3.
- <a id="IPauseChangedHandler"></a>`IPauseChangedHandler { OnPauseChanged(paused) }` — Интерфейс задаёт подписчика на переходы паузы. Метод `OnPauseChanged` получает флаг паузы.

## Карта файлов

Прямое: `game/dialogs/*`, `game/ui/AnimationUtil.ts` (анимации окон); тесты `dialogs-controller.test.ts`,
`dialog-view.test.ts`, `main-menu-dialog-view.test.ts`, `dialog-manager.test.ts`, `text-util` (в составе).
Косвенное: `game/controllers/MainSceneController.ts`, `game/scenes/SceneManagerComponent.ts`,
конфиг `game-config.json` (`animation.dialogs`).
