# Core: сессия — сборка

Назначение: сборка сессии одним вызовом и трёхфазный билдер (основа → части матча → стратегия хода).

Решения: [REFACTOR_PLAN.md](../../../../REFACTOR_PLAN.md) (Ф2.1 — сборка без сеттеров; резолвер
приходит портом `ITurnResolverFactory`).

## Классы

### GameSessionFactory
<a id="game-session-factory"></a>

**Назначение.** Класс собирает сессию одним вызовом и пересоздаёт матч того же вида.

**Принцип работы.** Класс владеет билдером уровней, конфигом бустеров и часами. Себя класс передаёт в билдер параметром. Поэтому методы `NextLevel`, `RestartLevel` и `LoadField` сохраняют режим и вид матча.

Поля:

- <a id="game-session-factory-_levelBuilder"></a>`_levelBuilder` — Поле хранит билдер уровней. Методы `Create` и `CreateLike` берут из него раскладку уровня.
- <a id="game-session-factory-_boosterConfig"></a>`_boosterConfig` — Поле хранит конфиг бустеров. Метод `assemble` передаёт его в `addBoosters`.
- <a id="game-session-factory-_time"></a>`_time` — Поле хранит часы матча. Методы `Create` и `CreateLike` передают их сборщику.

Методы:

- <a id="game-session-factory-constructor"></a>`constructor(levelBuilder, boosterConfig, time?)` — Метод запоминает билдер уровней, конфиг бустеров и часы. Без часов класс берёт системные часы.
- <a id="game-session-factory-Create"></a>`Create(mode, level, fieldVariant, kind?)` — Метод решает раскладку уровня, берёт части матча по `kind` и собирает сессию через `assemble`.
- <a id="game-session-factory-CreateLike"></a>`CreateLike(session, level, fieldVariant)` — Метод создаёт следующий матч того же вида. Части матча он берёт из текущей сессии.
- <a id="game-session-factory-assemble"></a>`assemble(builder, setup, parts)` — Метод накладывает части матча, добавляет лимит перемешивания и бустеры, затем вызывает `build`.

### GameSessionBuilder
<a id="game-session-builder"></a>

**Назначение.** Класс собирает сессию в три фазы: основа, части матча и стратегия хода.

**Принцип работы.** Фабрика следующего матча (`IGameSessionBuilder`) и вид матча приходят параметрами `Create` и `CreateLike`, а не сеттерами. Поэтому готовая сессия не имеет неполного состояния. Фаза 1 (конструктор) даёт инструкции, генератор и доску. Фаза 2 добавляет части флюент-методами `addTargetScore`, `addMoveLimit` и другими. Фаза 3 вызывает `build()`. Пока части не заданы, билдер держит пустые правила: `EMPTY_BOOSTER_CONFIG` (бустеры и супер-тайлы не появляются) и `EMPTY_SCORE_CONFIG` (очки не растут, пока нет цели по очкам).

Типы:

- <a id="IGameSessionBuilder"></a>`IGameSessionBuilder` — Интерфейс задаёт фабрику перехода к следующему матчу. Метод `CreateLike(session, level, fieldVariant)` создаёт следующий матч того же вида.

Константы:

- <a id="game-session-builder-EMPTY_BOOSTER_CONFIG"></a>`EMPTY_BOOSTER_CONFIG` — Константа задаёт пустой каталог бустеров: без правил супер-тайлы не появляются.
- <a id="game-session-builder-EMPTY_SCORE_CONFIG"></a>`EMPTY_SCORE_CONFIG` — Константа задаёт пустые правила счёта: все множители равны нулю.

Поля:

- <a id="game-session-builder-_factory"></a>`_factory` — Поле хранит фабрику инструкций режима. Метод `build` передаёт её в `GameSession` и в `TurnResolverFactory`.
- <a id="game-session-builder-_instructions"></a>`_instructions` — Поле хранит набор инструкций матча. Методы `addTargetScore` и другие дописывают в него цели и условия.
- <a id="game-session-builder-_random"></a>`_random` — Поле хранит генератор случайных чисел. Конструктор запускает его от сида уровня.
- <a id="game-session-builder-_board"></a>`_board` — Поле хранит доску, созданную из конфига доски.
- <a id="game-session-builder-_config"></a>`_config` — Поле хранит конфиг уровня. Метод `addTargetScore` берёт из него правила счёта.
- <a id="game-session-builder-_info"></a>`_info` — Поле хранит паспорт матча: уровень, вариант поля и сид.
- <a id="game-session-builder-_score"></a>`_score` — Поле хранит счётчик очков. Метод `build` передаёт его в сессию.
- <a id="game-session-builder-_moves"></a>`_moves` — Поле хранит счётчик ходов. Метод `build` передаёт его в сессию.
- <a id="game-session-builder-_boosters"></a>`_boosters` — Поле хранит инвентарь бустеров. Метод `build` передаёт его в сессию.
- <a id="game-session-builder-_rules"></a>`_rules` — Поле хранит каталог бустеров. Метод `addBoosters` заменяет его новым каталогом.
- <a id="game-session-builder-_scoreConfig"></a>`_scoreConfig` — Поле хранит правила счёта от цели по очкам. Метод `buildTurnRules` отдаёт их в правила хода.
- <a id="game-session-builder-_minGroupSize"></a>`_minGroupSize` — Поле хранит минимальный размер группы из конфига доски. Метод `buildTurnRules` отдаёт его в правила хода.
- <a id="game-session-builder-_shuffleAttempts"></a>`_shuffleAttempts` — Поле хранит число попыток перемешивания. Метод `addShuffleLimit` пишет его.
- <a id="game-session-builder-_targetScore"></a>`_targetScore` — Поле хранит цель по очкам. Метод `addTargetScore` зажимает её к нулю снизу.
- <a id="game-session-builder-_movesLimit"></a>`_movesLimit` — Поле хранит лимит ходов. Метод `addMoveLimit` зажимает его к нулю снизу.
- <a id="game-session-builder-_timeLimitSeconds"></a>`_timeLimitSeconds` — Поле хранит лимит времени в секундах. Методы `addTimeLimit` и `addTargetTime` пишут его.
- <a id="game-session-builder-_time"></a>`_time` — Поле хранит источник времени. Метод `build` создаёт по нему таймер.
- <a id="game-session-builder-_nextFactory"></a>`_nextFactory` — Поле хранит фабрику следующего матча. Метод `build` передаёт её в сессию.
- <a id="game-session-builder-_matchParts"></a>`_matchParts` — Поле хранит части матча. Метод `build` передаёт их в сессию.
- <a id="game-session-builder-_built"></a>`_built` — Поле хранит признак сборки. Повторный вызов `build` даёт ошибку.

Методы:

- <a id="game-session-builder-constructor"></a>`constructor(factory, setup, time, nextFactory, matchParts)` — Метод выполняет фазу 1: берёт инструкции фабрики, генератор, доску и паспорт матча. Сид генератора приходит из паспорта уровня и служит общей случайностью для доски и спавнера супер-тайлов.
- <a id="game-session-builder-Create"></a>`Create(mode, setup, time?, nextFactory?, matchParts?)` — Метод строит билдер для доски, паспорта матча и инструкций режима. Инструкции он берёт через `GameModeFactories.Resolve`.
- <a id="game-session-builder-CreateLike"></a>`CreateLike(session, setup, time?, nextFactory?, matchParts?)` — Метод строит билдер для следующего матча. Инструкции он берёт из текущей сессии, а доску и настройки делает новыми.
- <a id="game-session-builder-addTargetScore"></a>`addTargetScore(targetScore)` — Метод ставит цель по очкам и правила счёта из конфига. Число больше нуля включает цель в инструкции.
- <a id="game-session-builder-addTargetMove"></a>`addTargetMove(targetMoves)` — Метод ставит цель по числу ходов. Число больше нуля включает эту цель в инструкции.
- <a id="game-session-builder-addTargetTime"></a>`addTargetTime(targetTime)` — Метод ставит цель по числу секунд. Число больше нуля включает цель и назначает время лимитом, если лимита ещё нет.
- <a id="game-session-builder-addMoveLimit"></a>`addMoveLimit(movesLimit)` — Метод задаёт лимит ходов матча и зажимает число к нулю снизу. Число больше нуля добавляет условие поражения по ходам.
- <a id="game-session-builder-addTimeLimit"></a>`addTimeLimit(limitSeconds)` — Метод задаёт лимит времени матча и зажимает число к нулю снизу. Число больше нуля добавляет условие поражения по времени.
- <a id="game-session-builder-addShuffleLimit"></a>`addShuffleLimit(maxAttempts)` — Метод задаёт число попыток перемешивания доски.
- <a id="game-session-builder-addBoosters"></a>`addBoosters(config)` — Метод собирает правила бустеров и супер-тайлов из конфига.
- <a id="game-session-builder-build"></a>`build()` — Метод выполняет фазу 3: создаёт таймер, собирает `IGameSessionParts` и `GameSession`. Таймер он создаёт один раз из финального лимита и источника времени сборки. Словарь `Interactions` режима задаёт, какие обработчики зарегистрирует стратегия хода. Повторный вызов даёт ошибку.
- <a id="game-session-builder-buildTurnRules"></a>`buildTurnRules()` — Метод собирает `ITurnRules` из правил счёта, минимальной группы и попыток перемешивания.

- <a id="turn-resolver-factory"></a>`TurnResolverFactory` — Внутренний класс завершает сборку резолвера и добавляет `Hooks`. Части хода готовы заранее, а хуков сессии ещё нет: их даёт сама сессия, поэтому резолвер создаётся в её конструкторе.

Поля:

- <a id="turn-resolver-factory-_factory"></a>`_factory` — Поле хранит фабрику инструкций режима. Метод `CreateResolver` создаёт через неё резолвер.
- <a id="turn-resolver-factory-_setupParts"></a>`_setupParts` — Поле хранит части хода без хуков. Метод `CreateResolver` добавляет к ним хуки сессии.

- <a id="turn-resolver-factory-constructor"></a>`constructor(factory, setupParts)` — Метод запоминает фабрику режима и части хода без хуков.
- <a id="turn-resolver-factory-CreateResolver"></a>`CreateResolver(hooks)` — Метод создаёт резолвер через `factory.CreateResolver` и добавляет хуки сессии.

## Карта файлов

Прямое: `core/GameSessionFactory.ts`, `core/GameSessionBuilder.ts`; тесты
`game-session-factory.test.ts`, `game-session-builder.test.ts`.

Косвенное: `core/GameSession.ts`, `core/GameContext.ts`, `core/MatchParts.ts`,
`core/gameinstructions/*`, `core/turn/TurnResolver.ts`.
