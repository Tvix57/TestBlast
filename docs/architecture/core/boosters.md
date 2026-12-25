# Core: бустеры и супер-тайлы

Назначение: каталог бустеров и супер-тайлов из `booster-config.json`, заряды игрока и выбор/спавн
супер-тайлов.

Решения: [REFACTOR_PLAN.md](../../../REFACTOR_PLAN.md) (Ф1.3 — `TrySpend`/`CanSpend` у инвентаря),
[MATCH3_PLAN.md](../../../MATCH3_PLAN.md) §3.5 (супер-тайлы и формы), [MERGE_PLAN.md](../../../MERGE_PLAN.md)
(супер-тайлы в Merge не спавнятся — `PickType` зовёт только `BlastFeature`).

## Классы

### BoosterTypes
<a id="booster-types"></a>

**Назначение.** Перечисления задают типы бустеров и способ их наведения. Другого кода в файле нет.

Типы:

- <a id="BoosterType"></a>`enum BoosterType` — Тип перечисляет бустеры игры: `Teleport` и `Bomb`. Значения совпадают со строками поля `type` в конфиге.
- <a id="BoosterTargeting"></a>`enum BoosterTargeting` — Тип перечисляет способы наведения: `Cell` выбирает одну клетку, `Pair` выбирает пару клеток. От наведения зависит ветка применения бустера.

Примечание: оба перечисления реэкспортирует `BoosterRules.ts` вместе с `SpawnShape`, чтобы потребители импортировали их из одного места.

### BoosterRules
<a id="booster-rules"></a>

**Назначение.** Класс даёт каталог бустеров и супер-тайлов из файла `booster-config.json`.

**Принцип работы.** В конструкторе класс строит карты: `_byType` (бустер → `IBoosterConfig`) и `_effects` (тип супер-тайла → `IEffectConfig`). Типы супер-тайлов для совпадения класс выбирает по правилам `spawnRules`: он берёт правило с наибольшим подходящим порогом.

Поля:

- <a id="booster-rules-_configFile"></a>`_configFile` — Поле хранит исходный файл `booster-config.json`. Метод `ConfigFile` возвращает это поле.
- <a id="booster-rules-_byType"></a>`_byType` — Поле хранит карту «тип бустера → конфиг». Конструктор пишет в карту первый конфиг каждого типа.
- <a id="booster-rules-_effects"></a>`_effects` — Поле хранит карту «тип супер-тайла → эффект» из секции `superTiles.effects`.

Методы:

- <a id="booster-rules-constructor"></a>`constructor(configFile)` — Метод строит карты по секциям `boosters` и `superTiles.effects`. Дубли типов бустеров метод отбрасывает: в карту попадает первый конфиг.
- <a id="booster-rules-ConfigFile"></a>`ConfigFile` — Метод возвращает исходный файл конфига. Этот файл класс получает в конструкторе.
- <a id="booster-rules-GetBoosters"></a>`GetBoosters()` — Метод возвращает список конфигов бустеров из файла конфига.
- <a id="booster-rules-GetBooster"></a>`GetBooster(type)` — Метод ищет конфиг бустера по типу. Неизвестный тип даёт `null`.
- <a id="booster-rules-GetSuperEffect"></a>`GetSuperEffect(type)` — Метод ищет эффект супер-тайла по типу. Неизвестный тип даёт `null`.
- <a id="booster-rules-GetSpawnTypes"></a>`GetSpawnTypes(groupSize, shape?)` — Метод выбирает типы супер-тайлов для совпадения. Он идёт по правилам и берёт правило с наибольшим `minGroupSize`, которое подходит по размеру и форме. Форма `Any` подходит любой форме, а без подходящего правила список пуст.
- <a id="booster-rules-GetMinSpawnSize"></a>`GetMinSpawnSize(shape?)` — Метод возвращает минимальный размер совпадения для супер-тайла. Он берёт наименьший порог среди правил нужной формы. Подсказки вида показывают это число.
- <a id="booster-rules-matchesShape"></a>`matchesShape(rule, shape)` — Метод отвечает, подходит ли форма правила к форме совпадения. Правило подходит, если форма не задана, равна `Any` или совпадает с формой совпадения.

### BoosterInventory
<a id="booster-inventory"></a>

**Назначение.** Класс хранит заряды бустеров игрока и рассылает их изменение.

**Принцип работы.** Класс хранит заряды в `Map<BoosterType, number>`. Правило «есть заряд» живёт в `CanSpend`, поэтому реализация одна. Метод `TrySpend` списывает заряд и рассылает событие.

Типы:

- <a id="IBoosterHandler"></a>`IBoosterHandler` — Интерфейс принимает изменение заряда бустера. Метод `OnBoosterCountChanged(type, count)` передаёт тип бустера и новое число зарядов.

Поля:

- <a id="booster-inventory-_counts"></a>`_counts` — Поле хранит заряды бустеров по типу. Метод `Configure` заменяет карту, а `TrySpend` уменьшает заряд на единицу.

Методы:

- <a id="booster-inventory-Configure"></a>`Configure(boosters)` — Метод задаёт заряды из конфигов бустеров. Он очищает прежние записи, зажимает заряд к нулю снизу и рассылает все типы через `PostAll`.
- <a id="booster-inventory-GetCount"></a>`GetCount(type)` — Метод возвращает текущее число зарядов типа. Тип без записи в карте даёт ноль.
- <a id="booster-inventory-CanSpend"></a>`CanSpend(type)` — Метод отвечает, есть ли заряд у бустера. Заряд больше нуля даёт `true`.
- <a id="booster-inventory-TrySpend"></a>`TrySpend(type)` — Метод списывает один заряд бустера. Без заряда метод даёт `false`; иначе он уменьшает счётчик на единицу, рассылает новое число и даёт `true`.
- <a id="booster-inventory-PostAll"></a>`PostAll()` — Метод рассылает число зарядов всех типов. Его вызывает `Configure` после записи новых зарядов.

### SuperTileSpawner
<a id="super-tile-spawner"></a>

**Назначение.** Класс выбирает тип супер-тайла и ставит тайл на доску.

**Принцип работы.** Класс создаёт `TurnContext` и получает доску, правила и генератор случайности. Метод `PickType` выбирает случайный тип из подходящих, а `Spawn` кладёт тайл на доску.

Поля:

- <a id="super-tile-spawner-_board"></a>`_board` — Поле хранит доску. Метод `Spawn` создаёт на ней тайл и ставит его в клетку.
- <a id="super-tile-spawner-_rules"></a>`_rules` — Поле хранит каталог бустеров. Метод `PickType` берёт из него типы супер-тайлов.
- <a id="super-tile-spawner-_random"></a>`_random` — Поле хранит генератор случайных чисел. Метод `PickType` выбирает по нему тип из списка.

Методы:

- <a id="super-tile-spawner-constructor"></a>`constructor(board, rules, random)` — Метод запоминает зависимости класса: доску, правила и генератор случайности. Других действий конструктор не делает.
- <a id="super-tile-spawner-PickType"></a>`PickType(groupSize, shape?)` — Метод выбирает случайный тип супер-тайла для совпадения. Он берёт список из `BoosterRules.GetSpawnTypes` и номер через `NextInt`. Пустой список даёт `null`.
- <a id="super-tile-spawner-Spawn"></a>`Spawn(row, col, type)` — Метод ставит супер-тайл в клетку. Он создаёт тайл через `Board.CreateTile`, пишет его в клетку через `SetTile` и возвращает `ISuperSpawn`. Без типа метод даёт `null`.
- <a id="super-tile-spawner-ResolveSpawnCell"></a>`ResolveSpawnCell(largestCells, preference)` — Метод выбирает клетку для супер-тайла. Он отдаёт желаемую клетку, если она входит в самую большую группу или группа пуста. Иначе метод отдаёт первую клетку группы, а без клеток даёт `null`.

## Карта файлов

Прямое: `core/BoosterTypes.ts`, `core/BoosterRules.ts`, `core/BoosterInventory.ts`,
`core/SuperTileSpawner.ts`, `core/SpawnShape.ts`; тесты `booster-rules.test.ts`,
`booster-inventory.test.ts`, `game-super-tile.test.ts`.

Косвенное: `core/GameSession.ts` (`TrySelectBooster`), `core/turn/**` (фичи/контекст),
`game/controllers/BoostersController.ts`, `game/views/BoostersView.ts`, конфиг `booster-config.json`.
