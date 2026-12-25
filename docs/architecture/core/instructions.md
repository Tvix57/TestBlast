# Core: инструкции режима

Назначение: правила режима под текущий матч — словарь взаимодействий, цели, условия победы/поражения;
и выбор стратегии хода. `GameSession` читает их как данные, не ветвясь по режиму.

Паттерны: `Factory` (`GameModeFactories`, `IInstructionsFactory`), `Strategy` (`ITurnResolver`),
`Null Object`-подобные пустые инструкции.

## Классы и интерфейсы

### GameMode
<a id="game-mode"></a>

**Назначение.** Перечисление задаёт режимы игры.

**Принцип работы.** Тип `GameMode` — это `enum` без поведения. Поведение режима (инструкции и стратегию хода) собирает `GameSessionBuilder` через `GameModeFactories.Resolve`.

Типы:

- <a id="GameMode"></a>`enum GameMode { Blast, Match3 }` — Тип перечисляет режимы игры. Поведение режима тип в себе не несёт.

### InstructionTypes
<a id="instruction-types"></a>

**Назначение.** Файл задаёт словарь взаимодействий: какие действия игрока существуют.

Типы:

- <a id="TileInteractionType"></a>`enum TileInteractionType` — Тип перечисляет действия игрока: `Click`, `Swap` и `UseBooster`. Значения типа — строки протокола: `click`, `swap` и `booster`.
- <a id="IInteraction"></a>`interface IInteraction { Type, Cells, Booster? }` — Интерфейс описывает намерение игрока: вид действия и список клеток. Поле `Booster` заполняет только действие `UseBooster`.

Константы:

- <a id="REJECTED_OUTCOME"></a>`REJECTED_OUTCOME` — Константа задаёт замороженный пустой отказ `{ Steps: [], Accepted: false }`. Заморозка не даёт дополнить отказ шагами. Массив `NO_STEPS` тоже заморожен через `Object.freeze` и общий на все отказы.

### GameInstructionInterfaces
<a id="game-instruction-interfaces"></a>

**Назначение.** Контракты целей, условий победы и поражения и контекста, который читает сессия.

**Принцип работы.** Цель даёт прогресс, цель, готовность и описание для UI. Условие даёт предикат `IsSatisfied`. Набор инструкций даёт данные, которые `GameSession` читает без ветвления по режиму.

Типы:

- <a id="IGameSessionContext"></a>`IGameSessionContext` — Интерфейс даёт целям и условиям доступ к `Board`, `Config`, `Score`, `Moves`, `Timer`, `Boosters`, `Rules`, `TargetScore` и `Goals`.
- <a id="IWinGoalInstruction"></a>`IWinGoalInstruction { GetProgress, GetTarget, IsCompleted, Describe }` — Интерфейс задаёт четыре метода цели: прогресс, цель, готовность и описание.
- <a id="IWinConditionInstruction"></a>`IWinConditionInstruction { IsSatisfied(context) }` — Интерфейс задаёт условие победы: предикат исхода для контекста сессии.
- <a id="ILoseConditionInstruction"></a>`ILoseConditionInstruction { IsSatisfied(context) }` — Интерфейс задаёт условие поражения: предикат исхода для контекста сессии.
- <a id="IGameSessionInstructions"></a>`IGameSessionInstructions { Interactions, Goals, WinConditions, LoseConditions }` — Интерфейс собирает данные режима: словарь действий, цели и оба набора условий.

### IInstructionsFactory
<a id="instructions-factory"></a>

**Назначение.** Порт фабрики режима пересобирает инструкции под матч и выбирает стратегию хода.

Типы:

- <a id="IInstructionsFactory"></a>`IInstructionsFactory` — Интерфейс задаёт фабрику режима. Метод `Create()` даёт набор инструкций, метод `CreateResolver(parts)` даёт стратегию хода.

Методы:

- `Create()` — Метод создаёт новый набор инструкций режима (`IGameSessionInstructions`).
- `CreateResolver(parts)` — Метод создаёт стратегию хода (`ITurnResolver`) из частей матча. `GameSessionBuilder` передаёт её сессии портом.

### GameInstructions
<a id="game-instructions"></a>

**Назначение.** Раздел даёт конкретные инструкции режимов: цели, условия и фабрики.

**Принцип работы.** Цели и условия — мелкие классы по контрактам из `GameInstructionInterfaces`. Эти классы читают только контекст. `GameInstructions` — статический фасад: он отдаёт неизменяемые наборы и добавляет цели с условиями. Фабрики режимов дают готовые инструкции и стратегию хода. Реестр `GameModeFactories` — единственное место, где режим даёт фабрику. Фасад реэкспортирует контракт инструкций (`REJECTED_OUTCOME`, `TileInteractionType`) из `InstructionTypes`.

Цели (`IWinGoalInstruction`):

- <a id="score-goal-instruction-constructor"></a>`ScoreGoalInstruction.constructor(targetScore?)` — Метод задаёт цель по очкам. Без аргумента цель берёт число из `context.TargetScore`.
- <a id="score-goal-instruction-GetProgress"></a>`ScoreGoalInstruction.GetProgress(context)` — Метод возвращает текущий счёт игрока через `Score.Get()`.
- <a id="score-goal-instruction-GetTarget"></a>`ScoreGoalInstruction.GetTarget(context)` — Метод возвращает заданную цель или `context.TargetScore` при её отсутствии.
- <a id="score-goal-instruction-IsCompleted"></a>`ScoreGoalInstruction.IsCompleted(context)` — Метод проверяет, что прогресс не меньше цели.
- <a id="score-goal-instruction-Describe"></a>`ScoreGoalInstruction.Describe(context)` — Метод даёт текст цели для UI: «Набрать N очков».

Поля:

- <a id="score-goal-instruction-_targetScore"></a>`_targetScore` — Поле хранит цель по очкам из конструктора. Значение `null` значит, что цель берётся из `context.TargetScore`.

Цели по ходам и времени (`IWinGoalInstruction`):

- <a id="moves-goal-instruction-constructor"></a>`MovesGoalInstruction.constructor(targetMoves)` — Метод задаёт цель по числу сделанных ходов.
- <a id="moves-goal-instruction-GetProgress"></a>`MovesGoalInstruction.GetProgress(context)` — Метод возвращает число сделанных ходов из `Moves.Made`.
- <a id="moves-goal-instruction-GetTarget"></a>`MovesGoalInstruction.GetTarget(context)` — Метод возвращает сохранённое число ходов цели.
- <a id="moves-goal-instruction-IsCompleted"></a>`MovesGoalInstruction.IsCompleted(context)` — Метод проверяет, что число ходов не меньше цели: `Moves.Made >= targetMoves`.
- <a id="moves-goal-instruction-Describe"></a>`MovesGoalInstruction.Describe(context)` — Метод даёт текст цели для UI с числом ходов.
- <a id="time-goal-instruction-constructor"></a>`TimeGoalInstruction.constructor(targetTime)` — Метод задаёт цель по числу секунд матча.
- <a id="time-goal-instruction-GetProgress"></a>`TimeGoalInstruction.GetProgress(context)` — Метод возвращает истёкшее время из `Timer.Elapsed`.
- <a id="time-goal-instruction-GetTarget"></a>`TimeGoalInstruction.GetTarget(context)` — Метод возвращает сохранённое время цели в секундах.
- <a id="time-goal-instruction-IsCompleted"></a>`TimeGoalInstruction.IsCompleted(context)` — Метод проверяет, что время не меньше цели: `Timer.Elapsed >= targetTime`.
- <a id="time-goal-instruction-Describe"></a>`TimeGoalInstruction.Describe(context)` — Метод даёт текст цели для UI с числом секунд.

Поля:

- <a id="moves-goal-instruction-_targetMoves"></a>`_targetMoves` — Поле хранит цель по числу сделанных ходов.
- <a id="time-goal-instruction-_targetTime"></a>`_targetTime` — Поле хранит цель по числу секунд матча.

Условия:

- <a id="all-goals-completed-win-condition-IsSatisfied"></a>`AllGoalsCompletedWinCondition.IsSatisfied(context)` — Метод отвечает за победу. Он даёт `true`, когда все цели выполнены и целей больше нуля.
- <a id="moves-exhausted-lose-condition-IsSatisfied"></a>`MovesExhaustedLoseCondition.IsSatisfied(context)` — Метод даёт поражение, когда запас ходов пуст: `!Moves.CanSpend()`.
- <a id="time-expired-lose-condition-IsSatisfied"></a>`TimeExpiredLoseCondition.IsSatisfied(context)` — Метод даёт поражение, когда время истекло: `Timer.IsExpired`.

Сборщики (`GameInstructions`, все `static`):

- <a id="game-instructions-Clone"></a>`Clone(instructions)` — Метод копирует все списки инструкций и не делит ссылки с исходным набором.
- <a id="game-instructions-CreateBlast"></a>`CreateBlast()` — Метод строит основу blast: словарь `[Click, UseBooster]` и пустые цели с условиями.
- <a id="game-instructions-CreateMatch3"></a>`CreateMatch3()` — Метод строит основу match-3: словарь `[Swap, UseBooster]` и пустые цели с условиями.
- <a id="game-instructions-SetScoreGoal"></a>`SetScoreGoal(instructions, targetScore)` — Метод ставит цель по очкам через замену такой же цели и добавляет условие победы.
- <a id="game-instructions-AddMovesGoal"></a>`AddMovesGoal(instructions, targetMoves)` — Метод ставит цель по числу ходов с тем же механизмом замены.
- <a id="game-instructions-AddTimeGoal"></a>`AddTimeGoal(instructions, targetTime)` — Метод ставит цель по числу секунд с тем же механизмом замены.
- <a id="game-instructions-AddMovesLoseCondition"></a>`AddMovesLoseCondition(instructions)` — Метод добавляет условие поражения по ходам и не делает дублей.
- <a id="game-instructions-AddTimeLoseCondition"></a>`AddTimeLoseCondition(instructions)` — Метод добавляет условие поражения по времени и не делает дублей.
- <a id="game-instructions-replaceGoal"></a>`replaceGoal(instructions, goal)` — Метод заменяет цель того же типа и гарантирует наличие `AllGoalsCompletedWinCondition`.

Фабрики и реестр:

- <a id="blast-instructions-factory-Create"></a>`BlastInstructionsFactory.Create()` — Метод возвращает новый набор инструкций из `CreateBlast()`.
- <a id="blast-instructions-factory-CreateResolver"></a>`BlastInstructionsFactory.CreateResolver(parts)` — Метод возвращает стратегию хода режима blast: `new BlastTurnResolver(parts)`.
- <a id="match3-instructions-factory-Create"></a>`Match3InstructionsFactory.Create()` — Метод возвращает новый набор инструкций из `CreateMatch3()`.
- <a id="match3-instructions-factory-CreateResolver"></a>`Match3InstructionsFactory.CreateResolver(parts)` — Метод возвращает стратегию хода режима match-3: `new Match3TurnResolver(parts)`.
- <a id="game-mode-factories-Resolve"></a>`GameModeFactories.Resolve(mode)` — Метод даёт новую фабрику по режиму. Неизвестный режим даёт ошибку.

Константы:

- <a id="game-mode-factories-FACTORIES"></a>`FACTORIES` — Константа хранит карту «режим → создатель фабрики инструкций». Метод `Resolve` ищет режим в этой карте.

## Карта файлов

Прямое: `core/gameinstructions/GameInstructions.ts`, `GameInstructionInterfaces.d.ts`,
`IInstructionsFactory.d.ts`, `core/InstructionTypes.ts`, `core/GameMode.ts`; тест
`game-instructions.test.ts`.

Косвенное: `core/GameSession.ts`, `core/GameSessionBuilder.ts`, `core/turn/TurnResolver.ts`.
