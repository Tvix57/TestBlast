# Core: конфигурация

Назначение: схемы конфигов и их валидация при загрузке. Числа баланса живут в JSON
(`assets/resources/config/*.json`), не в коде.

Решения: [AGENTS.md](../../../AGENTS.md) (числа в конфигах + валидатор),
[REFACTOR_PLAN.md](../../../REFACTOR_PLAN.md) (версия схемы, диапазоны, дубли).

## Классы

### Config.d.ts
<a id="config"></a>

**Назначение.** Файл объявляет типы конфигов игры. Числа баланса лежат в JSON-файлах, а типы описывают их форму. Кода в файле нет.

**Принцип работы.** Агрегат `IGameConfig` делит конфиг на секции: `board`, `match`, `score`, `shuffle`, `random`, `levels`, `animation`. Бустеры и супер-тайлы лежат в отдельном файле `IBoosterConfigFile` с секциями `boosters` и `superTiles`. Каждую секцию оформления (`animation.*`) читает один потребитель.

Типы:

- <a id="IGameConfig"></a>`IGameConfig` — Тип собирает конфиг игры из секций: `board`, `match`, `score`, `shuffle`, `random`, `levels` и `animation`.
- <a id="IBoosterConfigFile"></a>`IBoosterConfigFile` — Тип задаёт отдельный файл бустеров и супер-тайлов с секциями `boosters` и `superTiles`.
- <a id="IBoardConfig"></a>`IBoardConfig` — Тип описывает сетку поля: размеры `rows` и `columns`, зазор `cellGapRatio`, минимальный размер группы `minGroupSize`, вероятность повтора `repeatChance`, палитру `colors` и необязательную матрицу клеток `cells`.
- <a id="IFieldConfig"></a>`IFieldConfig` — Тип описывает один вариант поля: размеры `rows` и `columns`, флаг `custom` и матрицу `board`. Поле `board` нужно только при `custom: true`.
- <a id="IFieldConfigFile"></a>`IFieldConfigFile` — Тип задаёт список вариантов поля. Валидатор `ConfigValidator.ValidateFields` принимает этот список.
- <a id="IMatchConfig"></a>`IMatchConfig` — Тип описывает цели и лимиты матча: `targetScore`, `targetMoves`, `targetTime`, `movesLimit` и `timeLimitSeconds`. Все поля этого типа необязательны.
- <a id="IScoreConfig"></a>`IScoreConfig` — Тип описывает числа очков: `perTile`, `groupBonusStartSize`, `groupBonusPerTile` и `superTileBonus`. Эти числа читает `ScoreCalculator`.
- <a id="IShuffleConfig"></a>`IShuffleConfig` — Тип задаёт число попыток перемешивания в поле `maxAttempts`. Валидатор требует целое число не меньше единицы.
- <a id="IRandomConfig"></a>`IRandomConfig` — Тип задаёт базовый сид в поле `baseSeed`. Ноль означает случайный сид на сессию.
- <a id="ILevelsConfig"></a>`ILevelsConfig` — Тип описывает прогрессию уровней: старт и максимум цветов, прирост цветов, цели, ходов и времени, плюс минимумы лимитов.
- <a id="IAnimationConfig"></a>`IAnimationConfig` — Тип собирает секции оформления `tiles`, `blast`, `board`, `hud` и `dialogs`. У каждой секции свой тип ниже.
- <a id="IBoosterConfig"></a>`IBoosterConfig` — Тип описывает один бустер: тип `type`, наведение `targeting`, число зарядов `charges`, флаг `usesMove` и эффект `effect`. Эффект нужен бустеру с наведением на клетку.
- <a id="ISuperTileRule"></a>`ISuperTileRule` — Тип описывает правило спавна супер-тайла: порог `minGroupSize`, список типов `types` и необязательную форму совпадения `shape`. Без `shape` правило действует на любую форму.
- <a id="ISuperTilesConfig"></a>`ISuperTilesConfig` — Тип собирает правила спавна `spawnRules` и эффекты `effects` по типу супер-тайла.
- <a id="IFieldDimensions"></a>`IFieldDimensions` — Тип задаёт базовые размеры поля: `rows` и `columns`. От него наследуют `IBoardConfig` и `IFieldConfig`.
- <a id="IEffectConfig"></a>`IEffectConfig` — Тип описывает форму эффекта: имя формы `shape`, радиус `radius` и очки за тайл `scorePerTile`.
- <a id="ITilesAnimationConfig"></a>`ITilesAnimationConfig` — Тип задаёт оформление движения тайлов: длительности и кривые обмена, падения, появления и перемешивания.
- <a id="IBlastAnimationConfig"></a>`IBlastAnimationConfig` — Тип задаёт оформление взрыва: длительности, масштаб, задержки и кривые роста и сжатия.
- <a id="IBoardAnimationConfig"></a>`IBoardAnimationConfig` — Тип задаёт оформление появления доски и отказа: длительности, шаг, кривую и сдвиг тряски.
- <a id="IHudAnimationConfig"></a>`IHudAnimationConfig` — Тип задаёт оформление HUD: такт перерисовки таймера `tickSeconds`, длительность и подъём «+N» и кегль шрифта. Остаток времени считает `MatchTimer`, а `tickSeconds` задаёт только частоту обновления. Ноль обновляет текст каждый кадр и двигает шкалу плавно; число больше нуля задаёт шаг обновления текста в секундах без шкалы.
- <a id="IDialogAnimationConfig"></a>`IDialogAnimationConfig` — Тип задаёт оформление диалогов: затухание маски, длительности и кривые открытия и закрытия.

### ConfigValidator
<a id="config-validator"></a>

**Назначение.** Класс проверяет конфиги при загрузке, до старта матча. Он ловит опечатки, неверные диапазоны, дубли, неизвестные типы и формы.

**Принцип работы.** Все методы статические, а состояние класс не хранит. При нарушении метод бросает `Error` с именем поля. Секции оформления класс проверяет по полям чисел и строк. Бустеры и супер-тайлы класс сверяет с перечислениями `BoosterType`, `BoosterTargeting`, `TileType`, `SpawnShape` и реестром `EffectFactory`.

Методы:

- <a id="config-validator-ValidateGame"></a>`ValidateGame(config)` — Метод проверяет агрегат `IGameConfig`. Он требует числа и диапазоны полей, целые размеры доски и `version` не меньше единицы. Палитра `board.colors` содержит минимум два известных цвета без дублей. Метод требует секции `shuffle`, `animation`, `random` и `levels`, затем запускает их проверки.
- <a id="config-validator-ValidateFields"></a>`ValidateFields(configs, minGroupSize?)` — Метод проверяет список вариантов поля. Пустой список метод отвергает, а каждый вариант передаёт в `ValidateField`. Порог `minGroupSize` по умолчанию равен нулю и снимает проверку размера области.
- <a id="config-validator-ValidateField"></a>`ValidateField(config, name?, minGroupSize?)` — Метод проверяет один вариант поля. Он требует целые `rows` и `columns` не меньше двух и булев флаг `custom`. Стандартный вариант проходит проверку площади `rows * columns`. Вариант с `custom: true` дополнительно требует матрицу `board`, хотя бы одну играбельную клетку и связную область не меньше `minGroupSize`.
- <a id="config-validator-ValidateBoosters"></a>`ValidateBoosters(config)` — Метод проверяет файл бустеров. Он требует непустой список `boosters` и `version` не меньше единицы. Метод проверяет формы эффектов, запрещает дубли типов и требует известных `type` и `targeting`. Бустер с наведением на клетку обязан иметь эффект. В конце метод сверяет `superTiles.effects` и `spawnRules` с известными типами и формами.

Служебные проверки:

- <a id="config-validator-validateAnimation"></a>`validateAnimation(config)` — Метод проверяет секцию `animation`. Он требует секцию и передаёт пять подсекций своим проверкам: `tiles`, `blast`, `board`, `hud` и `dialogs`.
- <a id="config-validator-validateTilesAnimation"></a>`validateTilesAnimation(section)` — Метод проверяет секцию `animation.tiles`. Он требует четыре числа (`swapDuration`, `fallDuration`, `spawnDuration`, `shuffleDuration`) и четыре строки кривых (`swapEasing`, `fallEasing`, `spawnEasing`, `shuffleEasing`).
- <a id="config-validator-validateBlastAnimation"></a>`validateBlastAnimation(section)` — Метод проверяет секцию `animation.blast`. Он требует пять чисел (`blastDuration`, `blastScale`, `blastStagger`, `blastChainDelay`, `superSpawnDuration`) и четыре строки кривых.
- <a id="config-validator-validateBoardAnimation"></a>`validateBoardAnimation(section)` — Метод проверяет секцию `animation.board`. Он требует четыре числа (`appearDuration`, `appearStagger`, `invalidShakeDuration`, `invalidShakeOffset`) и строку `appearEasing`.
- <a id="config-validator-validateHudAnimation"></a>`validateHudAnimation(section)` — Метод проверяет секцию `animation.hud`. Он требует числа `tickSeconds`, `scoreGainDuration`, `scoreGainRise` и кегль `scoreGainFontSize` не меньше единицы.
- <a id="config-validator-validateDialogsAnimation"></a>`validateDialogsAnimation(section)` — Метод проверяет секцию `animation.dialogs`. Он требует числа `maskFade`, `openDuration`, `closeDuration` и строки `openEasing`, `closeEasing`.
- <a id="config-validator-requireNumbers"></a>`requireNumbers(section, name, fields)` — Метод проверяет список числовых полей. Он проходит по именам и передаёт каждое значение в `requireNumber` с минимумом ноль.
- <a id="config-validator-requireStrings"></a>`requireStrings(section, name, fields)` — Метод проверяет список строковых полей. Он проходит по именам и передаёт каждое значение в `requireString`.
- <a id="config-validator-requireSection"></a>`requireSection(section, name)` — Метод требует, чтобы секция существовала. Пустая ссылка даёт ошибку с именем секции.
- <a id="config-validator-validateRandom"></a>`validateRandom(config)` — Метод проверяет секцию `random`. Он требует секцию и число `baseSeed` не меньше нуля. Ноль валидатор пропускает: это случайный сид на сессию.
- <a id="config-validator-validateLevels"></a>`validateLevels(config)` — Метод проверяет секцию `levels`. Он требует секцию и читает поля прогрессии: цвета и минимумы не меньше заданных, приросты — любые числа. Затем метод сверяет, что `colorsMax` не меньше `colorsStart`, оба значения не больше размера палитры, а минимумы лимитов не больше лимитов матча.
- <a id="config-validator-requirePlayableArea"></a>`requirePlayableArea(area, minGroupSize, name)` — Метод требует, чтобы размер играбельной области был не меньше порога. Порог не больше единицы снимает проверку.
- <a id="config-validator-largestPlayableArea"></a>`largestPlayableArea(board)` — Метод ищет наибольшую связную область играбельных клеток. Он идёт по матрице и запускает поиск в ширину от каждой найденной играбельной клетки. Соседей метод берёт по четырём сторонам и возвращает размер самой большой области.
- <a id="config-validator-requireBoard"></a>`requireBoard(config, name)` — Метод проверяет матрицу клеток `board`. Он требует матрицу из `config.rows` строк, а в каждой строке — `config.columns` чисел. Каждое число обязано входить в перечисление `CeilType`. Метод возвращает матрицу для следующих проверок.
- <a id="config-validator-countPlayable"></a>`countPlayable(board)` — Метод считает играбельные клетки матрицы. Он проходит по всем клеткам и складывает те, где `Cell.CanHoldType` дал `true`.
- <a id="config-validator-isCeilType"></a>`isCeilType(type)` — Метод отвечает, входит ли число в перечисление `CeilType`. Он проверяет тип значения и наличие такого ключа в перечислении.
- <a id="config-validator-knownCeilTypes"></a>`knownCeilTypes()` — Метод собирает текст со списком известных типов клеток. Он берёт строковые ключи `CeilType` и склеивает пары «число — имя». Текст попадает в сообщение об ошибке.
- <a id="config-validator-requireSpawnShape"></a>`requireSpawnShape(rule)` — Метод проверяет форму совпадения в правиле спавна. Он пропускает пустую форму и сверяет заданную форму со списком `SpawnShapes.All()`. Неизвестная форма даёт ошибку со списком известных форм.
- <a id="config-validator-requireShapes"></a>`requireShapes(effects, name)` — Метод проверяет формы эффектов. Он сверяет `shape` каждого эффекта со списком `EffectFactory.KnownShapes()`. Пустой эффект и неизвестная форма дают ошибку.
- <a id="config-validator-isBoosterType"></a>`isBoosterType(type)` — Метод отвечает, входит ли строка в перечисление `BoosterType`. Он ищет это значение среди значений перечисления.
- <a id="config-validator-isBoosterTargeting"></a>`isBoosterTargeting(targeting)` — Метод отвечает, входит ли строка в перечисление `BoosterTargeting`. Он ищет это значение среди значений перечисления.
- <a id="config-validator-require"></a>`require(value, name)` — Метод требует, чтобы значение существовало. Любое ложное значение даёт ошибку с именем значения.
- <a id="config-validator-requireNumber"></a>`requireNumber(section, name, value, min)` — Метод требует секцию и число не меньше `min`. Он отвергает значение другого типа, `NaN` и число ниже порога.
- <a id="config-validator-requireOptionalNumber"></a>`requireOptionalNumber(section, name, value, min)` — Метод требует секцию и проверяет необязательное число. Пропущенное значение `undefined` метод принимает, остальные проверяет как `requireNumber`.
- <a id="config-validator-requireInteger"></a>`requireInteger(section, name, value, min)` — Метод требует целое число не меньше `min`. Он отвергает дробное значение, бесконечность и число ниже порога.
- <a id="config-validator-requireRange"></a>`requireRange(section, name, value, min, max)` — Метод требует число в отрезке от `min` до `max`. Он отвергает значение ниже `min` и выше `max`.
- <a id="config-validator-requireSignedNumber"></a>`requireSignedNumber(section, name, value)` — Метод требует число без ограничения знака. Отрицательное значение метод принимает.
- <a id="config-validator-requireString"></a>`requireString(section, name, value)` — Метод требует непустую строку. Значение другого типа и пустая строка дают ошибку.

## Карта файлов

Прямое: `core/Config.d.ts`, `core/ConfigValidator.ts`; тест `config.test.ts`.
Косвенное: `game/Root.ts` (вызов валидации), конфиги `game-config.json`, `booster-config.json`,
`field-config.json`.
