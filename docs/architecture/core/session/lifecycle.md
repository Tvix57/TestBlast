# Core: сессия — жизненный цикл

Назначение: `GameSession` — единственный вход взаимодействий и владелец жизненного цикла матча;
машина состояний и таблица переходов.

Решения: [REFACTOR_PLAN.md](../../../../REFACTOR_PLAN.md) («Устройство»: `Interact` — единственный
вход; состояния — таблицей, а не проверками по коду).

## Классы и перечисления

### GameResult / GameState
<a id="game-result"></a>

**Назначение.** Перечисления задают состояния и исходы матча.

Типы:

- <a id="GameState"></a>`enum GameState { Waiting, Playing, Finished }` — Тип перечисляет состояния матча. Значения типа — строки `waiting`, `playing` и `finished`.
- <a id="GameResult"></a>`enum GameResult { None, Win, Lose }` — Тип перечисляет исходы матча: идёт, победа и поражение.

### TransitionTable
<a id="transition-table"></a>

**Назначение.** Класс хранит таблицу переходов: какие состояния за какими допустимы.

**Принцип работы.** Правило живёт данными (`Map<T, T[]>`), а не проверками по коду. Поэтому машины `SessionStateMachine` и `MatchFlow` отличает только таблица и имена методов.

Поля:

- <a id="transition-table-_current"></a>`_current` — Поле хранит текущее состояние. Методы `TryMove` и `Reset` меняют его.
- <a id="transition-table-_allowed"></a>`_allowed` — Поле хранит таблицу разрешённых переходов. Метод `TryMove` ищет в ней цель из текущего состояния.

Методы:

- <a id="transition-table-constructor"></a>`constructor(initial, allowed)` — Метод запоминает начальное состояние и таблицу разрешённых переходов.
- <a id="transition-table-Current"></a>`Current` — Метод возвращает текущее состояние из таблицы переходов.
- <a id="transition-table-TryMove"></a>`TryMove(target)` — Метод переводит состояние, если таблица разрешает переход. Запрещённый переход он не применяет и даёт `false`.
- <a id="transition-table-Reset"></a>`Reset(state)` — Метод ставит состояние без проверки таблицы. Новый матч задаёт состояние заново.

### SessionStateMachine
<a id="session-state-machine"></a>

**Назначение.** Класс ведёт жизненный цикл матча по фазам `SessionPhase`.

**Принцип работы.** Правила переходов задаёт одна таблица. Наружу класс отдаёт прежнее состояние `GameState`: пауза выглядит как `playing`. Свойство `CanAcceptInput` равно `Phase === Playing`.

Типы:

- <a id="SessionPhase"></a>`enum SessionPhase { Waiting, Playing, Paused, Finished }` — Тип перечисляет фазы жизненного цикла матча.

Поля:

- <a id="session-state-machine-_table"></a>`_table` — Поле хранит таблицу переходов фаз. Конструктор заполняет её четырьмя фазами.

Методы:

- <a id="session-state-machine-constructor"></a>`constructor()` — Метод строит таблицу переходов фаз матча: `Waiting → Playing → Paused/Finished`.
- <a id="session-state-machine-Phase"></a>`Phase` — Метод возвращает текущую фазу матча.
- <a id="session-state-machine-CanAcceptInput"></a>`CanAcceptInput` — Метод отвечает, примет ли сессия ввод и время. Он даёт `true` только в фазе игры.
- <a id="session-state-machine-IsFinished"></a>`IsFinished` — Метод отвечает, закончен ли матч.
- <a id="session-state-machine-State"></a>`State` — Метод переводит фазу во внешнее состояние. Фазу `Paused` он отдаёт как `Playing`.
- <a id="session-state-machine-TryStart"></a>`TryStart()` — Метод сбрасывает фазу к `Waiting` и входит в `Playing`.
- <a id="session-state-machine-TryPause"></a>`TryPause()` — Метод переводит матч в фазу паузы по таблице.
- <a id="session-state-machine-TryResume"></a>`TryResume()` — Метод снимает паузу и возвращает фазу игры.
- <a id="session-state-machine-TryFinish"></a>`TryFinish()` — Метод переводит матч в финал. Финал — терминальная фаза.

### GameSession
<a id="game-session"></a>

**Назначение.** Класс держит инструкции режима и жизненный цикл матча. Он служит единственным входом взаимодействий.

**Принцип работы.** Класс реализует `IGameSessionContext` и `ITurnHooks`. Резолвер класс создаёт в конструкторе, потому что резолверу нужны хуки сессии. Отказ — это `ITurnResult { Accepted: false }`, а не исключение. Метод `finish` пишет исход только при разрешённом `TryFinish` и ставит таймер на паузу.

Типы:

- <a id="IGameInfo"></a>`IGameInfo { Level, FieldVariant, Seed }` — Интерфейс задаёт паспорт матча: уровень, вариант поля и сид.
- <a id="ILevelInfo"></a>`ILevelInfo { Level, FieldVariant }` — Интерфейс задаёт параметры следующего матча.
- <a id="IMatchLimits"></a>`IMatchLimits { MovesLimit, TimeLimitSeconds }` — Интерфейс задаёт лимиты ходов и времени матча.
- <a id="IGameSessionParts"></a>`IGameSessionParts` — Интерфейс описывает готовые части сессии, которые собирает `GameSessionBuilder`.
- `Config` — Поле хранит конфиг уровня для видов и UI. Логика сессии это поле не читает.
- `Factory` — Поле хранит фабрику следующего матча. Значение `null` значит, что переходы недоступны.
- `MatchParts` — Поле хранит вид матча текущей сессии. Тот же вид получит следующий матч.
- `ResolverFactory` — Поле хранит порт стратегии хода. Готовую стратегию собрать нельзя: ей нужны хуки сессии.

Поля:

- <a id="game-session-_config"></a>`_config` — Поле хранит конфиг уровня для видов и UI.
- <a id="game-session-_rules"></a>`_rules` — Поле хранит каталог бустеров и супер-тайлов.
- <a id="game-session-_board"></a>`_board` — Поле хранит доску матча.
- <a id="game-session-_score"></a>`_score` — Поле хранит счётчик очков матча.
- <a id="game-session-_moves"></a>`_moves` — Поле хранит счётчик ходов матча.
- <a id="game-session-_timer"></a>`_timer` — Поле хранит таймер времени матча.
- <a id="game-session-_boosters"></a>`_boosters` — Поле хранит инвентарь бустеров игрока.
- <a id="game-session-_resolver"></a>`_resolver` — Поле хранит стратегию хода. Конструктор создаёт её последней, когда хуки сессии готовы.
- <a id="game-session-_machine"></a>`_machine` — Поле хранит машину фаз матча. Методы `Start`, `Pause`, `Resume` и `finish` переводят фазы через неё.
- <a id="game-session-_result"></a>`_result` — Поле хранит исход матча. Метод `finish` пишет туда победу или поражение.
- <a id="game-session-_level"></a>`_level` — Поле хранит номер уровня из паспорта матча.
- <a id="game-session-_fieldVariant"></a>`_fieldVariant` — Поле хранит номер варианта поля из паспорта матча.
- <a id="game-session-_seed"></a>`_seed` — Поле хранит сид матча из паспорта матча.
- <a id="game-session-_targetScore"></a>`_targetScore` — Поле хранит цель по очкам матча.
- <a id="game-session-_match"></a>`_match` — Поле хранит лимиты ходов и времени матча.
- <a id="game-session-_instructions"></a>`_instructions` — Поле хранит копию инструкций режима: цели, условия и словарь взаимодействий.
- <a id="game-session-_instructionsFactory"></a>`_instructionsFactory` — Поле хранит фабрику инструкций режима. Метод `GetInstructionsFactory` отдаёт её сборщику следующего матча.
- <a id="game-session-_builder"></a>`_builder` — Поле хранит фабрику следующего матча. Методы `NextLevel` и `RestartLevel` создают через неё новый матч.
- <a id="game-session-_matchParts"></a>`_matchParts` — Поле хранит вид матча. Следующий матч получает тот же вид.

Методы:

- <a id="game-session-constructor"></a>`constructor(parts)` — Метод раскладывает части по полям, клонирует инструкции и создаёт резолвер последним. Резолверу нужны хуки, а хуки даёт сама сессия.

Доступ (геттеры):

- <a id="game-session-Board"></a>`Board` — Метод возвращает доску матча как свойство сессии.
- <a id="game-session-Resolver"></a>`Resolver` — Метод возвращает стратегию хода как свойство сессии.
- <a id="game-session-Goals"></a>`Goals` — Метод возвращает список целей матча из инструкций режима.
- <a id="game-session-IsEndless"></a>`IsEndless` — Метод отвечает, есть ли у матча цели и условия поражения. Без них он даёт `true`.
- <a id="game-session-MatchParts"></a>`MatchParts` — Метод возвращает вид матча текущей сессии.
- <a id="game-session-Score"></a>`Score` — Метод возвращает счётчик очков как свойство сессии.
- <a id="game-session-Moves"></a>`Moves` — Метод возвращает счётчик ходов как свойство сессии.
- <a id="game-session-Timer"></a>`Timer` — Метод возвращает таймер матча как свойство сессии.
- <a id="game-session-Config"></a>`Config` — Метод возвращает конфиг уровня как свойство сессии.
- <a id="game-session-Boosters"></a>`Boosters` — Метод возвращает инвентарь бустеров как свойство сессии.
- <a id="game-session-Rules"></a>`Rules` — Метод возвращает правила бустеров и супер-тайлов матча.
- <a id="game-session-TargetScore"></a>`TargetScore` — Метод возвращает целевую сумму очков матча.
- <a id="game-session-MatchLimits"></a>`MatchLimits` — Метод возвращает лимиты ходов и времени матча.
- <a id="game-session-Level"></a>`Level` — Метод возвращает номер уровня текущего матча.
- <a id="game-session-FieldVariant"></a>`FieldVariant` — Метод возвращает номер варианта поля матча.
- <a id="game-session-Seed"></a>`Seed` — Метод возвращает сид генератора текущего матча.
- <a id="game-session-State"></a>`State` — Метод возвращает внешнее состояние матча из машины фаз.
- <a id="game-session-IsFinished"></a>`IsFinished` — Метод отвечает, закончен ли матч.
- <a id="game-session-Result"></a>`Result` — Метод возвращает исход матча как свойство сессии.
- <a id="game-session-GetInstructionsFactory"></a>`GetInstructionsFactory()` — Метод возвращает фабрику инструкций текущего режима.

Жизненный цикл:

- <a id="game-session-Start"></a>`Start()` — Метод сбрасывает счётчики и настраивает таймер. Он чистит и заполняет доску, рассылает заряды бустеров и вызывает `resolver.EnsureStart`.
- <a id="game-session-Pause"></a>`Pause()` — Метод переводит сессию в паузу через машину состояний и останавливает таймер.
- <a id="game-session-Resume"></a>`Resume()` — Метод снимает паузу через машину состояний и запускает таймер.
- <a id="game-session-ExpireTimer"></a>`ExpireTimer()` — Метод переводит таймер в истёкшее состояние через `timer.Expire` и проверяет конец матча. Без истёкшего времени и разрешённого ввода он ничего не делает.
- <a id="game-session-CheckEndGame"></a>`CheckEndGame()` — Метод ищет победу и поражение по условиям матча. Исход `GameResult.None` значит, что матч идёт дальше.
- <a id="game-session-ResolveTurnEnd"></a>`ResolveTurnEnd(steps)` — Метод завершает ход. Если конец матча не наступил и ходов нет, он перемешивает доску. Без перемешивания он даёт поражение.
- <a id="game-session-ProgressAfter"></a>`ProgressAfter(result)` — Метод считает параметры следующего матча. Победа даёт следующий уровень с вариантом 0, иначе — следующий вариант поля.
- <a id="game-session-NextLevel"></a>`NextLevel()` — Метод создаёт следующий уровень через фабрику переходов.
- <a id="game-session-RestartLevel"></a>`RestartLevel()` — Метод создаёт тот же уровень с другим вариантом поля.
- <a id="game-session-LoadField"></a>`LoadField(fieldVariant)` — Метод пересоздаёт матч с заданным вариантом поля.

Ввод:

- <a id="game-session-Interact"></a>`Interact(intent)` — Метод служит единственным входом взаимодействий. Он проверяет гейт `CanAcceptInput` и словарь `Accepts`, затем зовёт `resolver.Execute`.
- <a id="game-session-ClickCell"></a>`ClickCell(row, col)` — Метод делает клик по клетке доски. Без клетки он даёт отказ.
- <a id="game-session-SwapCells"></a>`SwapCells(first, second)` — Метод обменивает две клетки доски. Без обеих клеток он даёт отказ.
- <a id="game-session-UseBooster"></a>`UseBooster(type, cells)` — Метод применяет бустер к заданным клеткам.
- <a id="game-session-TrySelectBooster"></a>`TrySelectBooster(type)` — Метод отвечает, готов ли бустер к выбору. Бустер готов, когда он есть в правилах и у него есть заряд.
- <a id="game-session-Accepts"></a>`Accepts(type)` — Метод отвечает, объявлен ли тип действия в словаре режима.

Внутренние методы:

- <a id="game-session-accepts"></a>`accepts(intent)` — Метод отвечает, допустим ли тип действия намерения.
- <a id="game-session-applyOutcome"></a>`applyOutcome(outcome)` — Метод переводит принятый исход в `createAccepted`, а отказ — в `createRejected`.
- <a id="game-session-requireBuilder"></a>`requireBuilder()` — Метод возвращает фабрику перехода или даёт ошибку.
- <a id="game-session-finish"></a>`finish(result)` — Метод пишет исход только при разрешённом `TryFinish` и ставит таймер на паузу.
- <a id="game-session-createResult"></a>`createResult(steps, accepted)` — Метод собирает `ITurnResult` с очками, ходами, временем и исходом.
- <a id="game-session-createAccepted"></a>`createAccepted(steps)` — Метод собирает принятый результат хода.
- <a id="game-session-createRejected"></a>`createRejected()` — Метод собирает результат отказа без шагов.

## Карта файлов

Прямое: `core/GameSession.ts`, `core/GameResult.ts`, `core/state/TransitionTable.ts`,
`core/state/SessionStateMachine.ts`; тесты `game-session.test.ts`, `game-session-processors.test.ts`,
`session-phases.test.ts`, `golden-session.test.ts`, `state-machines.test.ts`.

Косвенное: `core/GameSessionBuilder.ts`, `core/turn/TurnResolver.ts`, `game/GameController.ts`,
`game/controllers/MainSceneController.ts`.
