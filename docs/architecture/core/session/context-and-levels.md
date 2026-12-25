# Core: сессия — владение и уровни

Назначение: владелец текущей сессии и построитель уровней «(сид, уровень, вариант) → конфиг + сид».

Решения: [REFACTOR_PLAN.md](../../../../REFACTOR_PLAN.md) («Устройство»: `GameContext` — владелец
сессии и одного `GameLevelBuilder`).

## Классы

### GameContext
<a id="game-context"></a>

**Назначение.** Класс владеет текущей сессией и служит точкой входа для слоя `game/`.

**Принцип работы.** Класс держит `GameLevelBuilder` и `GameSessionFactory`. Сессию класс пересоздаёт на каждый матч через `ReplaceSession` и `ClearSession`. Класс реализует `ISessionHolder`.

Поля:

- <a id="game-context-_levelBuilder"></a>`_levelBuilder` — Поле хранит билдер уровней. Конструктор создаёт его из конфига игры.
- <a id="game-context-_sessionFactory"></a>`_sessionFactory` — Поле хранит фабрику сессий. Метод `CreateSession` создаёт через неё матч.
- <a id="game-context-_session"></a>`_session` — Поле хранит текущую сессию. До создания матча там `null`.

Методы:

- <a id="game-context-constructor"></a>`constructor(config, boosterConfig, fields?, baseSeed?, time?)` — Метод строит билдер уровней и фабрику сессий из аргументов.
- <a id="game-context-Session"></a>`Session` — Метод возвращает текущую сессию. До создания матча он даёт `null`.
- <a id="game-context-HasSession"></a>`HasSession` — Метод отвечает, есть ли текущая сессия.
- <a id="game-context-LevelBuilder"></a>`LevelBuilder` — Метод возвращает билдер уровней, который класс получает в конструкторе.
- <a id="game-context-FieldCount"></a>`FieldCount` — Метод возвращает число доступных вариантов поля.
- <a id="game-context-CreateSession"></a>`CreateSession(mode, level?, fieldVariant?, kind?)` — Метод создаёт сессию и запоминает её. Уровень меньше единицы метод поднимает к единице.
- <a id="game-context-ReplaceSession"></a>`ReplaceSession(session)` — Метод подставляет новую сессию вместо текущей.
- <a id="game-context-ClearSession"></a>`ClearSession()` — Метод обнуляет текущую сессию и не трогает билдер уровней.

### GameLevelBuilder
<a id="game-level-builder"></a>

**Назначение.** Класс строит настройки уровня по паре «уровень и вариант поля».

**Принцип работы.** Сид раскладки — базовый сид плюс смещения уровня и варианта. Поэтому раскладка воспроизводима по сиду. Класс строит копию `IGameConfig` с числами уровня: палитрой, лимитами и целями. Константа `VARIANTS_PER_LEVEL = 1000` задаёт длину участка сидов одного уровня. Варианты поля не пересекают такие участки: сид уровня равен базовому сиду плюс уровень × 1000 плюс вариант.

Типы:

- <a id="ILevelSetup"></a>`ILevelSetup extends IGameInfo { Config }` — Интерфейс задаёт готовые настройки уровня: уровень, вариант поля, сид и конфиг с числами уровня.

Константы:

- <a id="game-level-builder-VARIANTS_PER_LEVEL"></a>`VARIANTS_PER_LEVEL = 1000` — Константа задаёт число вариантов поля на уровне. По ней `Seeds.ForLevel` разводит сиды уровней.

Поля:

- <a id="game-level-builder-_config"></a>`_config` — Поле хранит исходный конфиг игры. Метод `buildConfig` копирует из него секции уровня.
- <a id="game-level-builder-_baseSeed"></a>`_baseSeed` — Поле хранит нормализованный базовый сид. Метод `seedFor` считает от него сид уровня.
- <a id="game-level-builder-_fields"></a>`_fields` — Поле хранит список вариантов поля. Без списка конструктор берёт стандартную сетку.

Методы:

- <a id="game-level-builder-constructor"></a>`constructor(config, baseSeed?, fields?)` — Метод берёт базовый сид из `config.random.baseSeed` или из аргумента и нормализует число через `Seeds.ForBase`. Без полей класс берёт стандартную сетку.
- <a id="game-level-builder-BaseSeed"></a>`BaseSeed` — Метод возвращает нормализованный базовый сид генератора.
- <a id="game-level-builder-FieldCount"></a>`FieldCount` — Метод возвращает число доступных вариантов поля.
- <a id="game-level-builder-Resolve"></a>`Resolve(level, fieldVariant)` — Метод даёт `ILevelSetup`: уровень, вариант, сид и конфиг с числами уровня. Уровень меньше единицы метод поднимает к единице.
- <a id="game-level-builder-RandomSeed"></a>`static RandomSeed()` — Метод даёт случайный базовый сид через `Seeds.Random`.
- <a id="game-level-builder-seedFor"></a>`seedFor(level, fieldVariant)` — Метод считает сид уровня и варианта через `Seeds.ForLevel`.
- <a id="game-level-builder-buildConfig"></a>`buildConfig(level, levels, fieldVariant)` — Метод копирует конфиг и подставляет числа уровня. Каждую секцию оформления он копирует поштучно: иначе уровни делили бы объекты с базовым конфигом.
- <a id="game-level-builder-buildBoardConfig"></a>`buildBoardConfig(level, levels, fieldVariant)` — Метод собирает секцию `board`: размеры и клетки поля, палитру и шанс повтора.
- <a id="game-level-builder-fieldFor"></a>`fieldFor(fieldVariant)` — Метод выбирает поле по остатку от деления на число полей.
- <a id="game-level-builder-buildMatchConfig"></a>`buildMatchConfig(level, levels)` — Метод собирает секцию `match`: цель по очкам и лимиты уровня.
- <a id="game-level-builder-buildRandomConfig"></a>`buildRandomConfig()` — Метод собирает секцию `random` с базовым сидом.
- <a id="game-level-builder-resolveColors"></a>`resolveColors(palette, levels, level)` — Метод режет палитру по прогрессии уровня. Он берёт не меньше двух цветов и не больше `levels.colorsMax`.
- <a id="game-level-builder-resolveRepeatChance"></a>`resolveRepeatChance(base, level)` — Метод делит базовый шанс повтора на номер уровня.
- <a id="game-level-builder-resolveTargetScore"></a>`resolveTargetScore(base, levels, level)` — Метод растит цель по очкам от уровня. Без базовой цели он даёт ноль.
- <a id="game-level-builder-resolveLimit"></a>`resolveLimit(base, perLevel, min, level)` — Метод растит лимит от уровня и держит минимум. Без базового лимита он даёт ноль.

## Карта файлов

Прямое: `core/GameContext.ts`, `core/GameLevelBuilder.ts`; тесты `game-context.test.ts`,
`game-level-builder.test.ts`.

Косвенное: `core/GameSessionFactory.ts`, `core/Seeds.ts`, `core/FieldLayout.ts`,
`game/Root.ts`, `game/controllers/MainSceneController.ts`.
