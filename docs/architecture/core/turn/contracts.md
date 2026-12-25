# Core: конвейер хода — контракты

Назначение: порты, по которым режимы расширяют общий код хода. Режим реализует контракт, общий код
на него опирается.

## Контракты

### ITurnHooks
<a id="turn-hooks"></a>

**Назначение.** Обратная связь резолвера хода с сессией.

**Принцип работы.** Резолвер создаётся последним (в конструкторе `GameSession`), поэтому вместо
замыканий получает этот узкий порт.

Типы:

- <a id="ITurnHooks"></a>`ITurnHooks` — Интерфейс задаёт узкий порт обратной связи резолвера хода с сессией.

Методы:

- <a id="turn-hooks-ResolveTurnEnd"></a>`ResolveTurnEnd(steps)` — Метод проверяет итог хода и перемешивает поле, если ходов больше нет.
- <a id="turn-hooks-CheckEndGame"></a>`CheckEndGame()` — Метод проверяет победу и поражение матча. Значение `GameResult.None` означает, что матч идёт дальше.

### ITurnRules
<a id="turn-rules"></a>

**Назначение.** Числа правил хода, общие для всех фич.

Типы:

- <a id="ITurnRules"></a>`ITurnRules { Score: IScoreConfig, MinGroupSize, ShuffleAttempts }` — Тип задаёт числа правил хода, общие для всех фич.

### IFieldRules
<a id="field-rules"></a>

**Назначение.** Правило «есть ли ход» для общего перемешивания.

**Принцип работы.** Режим передаёт сам класс правил (статические методы), а не экземпляр: общему
перемешиванию нужен только `HasAvailableMove`.

Типы:

- <a id="IFieldRules"></a>`IFieldRules { HasAvailableMove(board, minGroupSize) }` — Интерфейс задаёт правило «есть ли ход» для общего перемешивания.

Методы:

- <a id="field-rules-HasAvailableMove"></a>`HasAvailableMove(board, minGroupSize)` — Метод отвечает, есть ли на доске доступный ход при заданном размере группы.

### ISwapMatchRule / SwapMatchRuleBase
<a id="swap-match-rule"></a>

**Назначение.** Правило совпадений режима для парного бустера и свайпа.

**Принцип работы.** `Collect` отвечает, что считать совпадением после обмена, `Continue` доигрывает
ход: match-3 запускает каскад, blast ничего не добавляет (`SwapMatchRuleBase.Continue` пустой).

Типы:

- <a id="IMatchResult"></a>`IMatchResult { Cells, LargestSize, LargestCells, SpawnPreference, Shape? }` — Тип описывает
  итог поиска совпадения: клетки, самую большую линию и её длину, клетку спавна и форму.
  Поле `SpawnPreference` задаёт клетку, где игрок ждёт супер-тайл: клетку обмена, если она вошла
  в совпадение, или пересечение линий. Если предпочтение не попало в `LargestCells`, спавнер берёт
  `LargestCells[0]` — клетку, с которой начинался поиск группы. Поле `Shape` задаёт линию,
  пересечение линий или связную группу blast.
- <a id="ISwapMatchRule"></a>`ISwapMatchRule { Collect(first, second), Continue(steps) }` — Интерфейс задаёт правило совпадений режима для обмена двух клеток. Метод `Collect` находит совпадения, `Continue` доигрывает ход.

Методы `ISwapMatchRule`:

- <a id="iswap-match-rule-Collect"></a>`Collect(first, second)` — Метод находит совпадения, которые образовал обмен двух клеток. Он отдаёт `IMatchResult`.
- <a id="iswap-match-rule-Continue"></a>`Continue(steps)` — Метод доигрывает ход: match-3 запускает каскад, blast ничего не добавляет.

Класс `SwapMatchRuleBase`:

- <a id="swap-match-rule-base-Collect"></a>`Collect(first, second)` — Абстрактный метод возвращает совпадения, которые образовал обмен двух клеток.
- <a id="swap-match-rule-base-Continue"></a>`Continue(steps)` — Метод ничего не делает по умолчанию: каскада нет. Класс `Match3Cascade` переопределяет метод.

### MatchGroups
<a id="match-groups"></a>

**Назначение.** Общая часть правил совпадений blast и match-3: слияние групп.

**Принцип работы.** Из набора групп собирает единый список клеток без повторов (по `Cell.Key`) и
самую большую группу. Порядок групп задаёт tie-break: при равном размере остаётся первая, поэтому
`LargestCells[0]` — клетка, с которой начинался поиск группы.

Типы:

- <a id="IMergedMatches"></a>`IMergedMatches { Cells, LargestSize, LargestCells }` — Тип описывает итог слияния групп: общий список клеток без повторов, размер самой большой группы и клетки этой группы.

Методы:

- <a id="match-groups-Merge"></a>`static Merge(groups, columns)` — Метод собирает группы в единый список клеток без повторов и находит самую большую группу. Метод возвращает `IMergedMatches`.

## Карта файлов

Прямое: `core/turn/ITurnHooks.ts`, `ITurnRules.ts`, `IFieldRules.ts`, `SwapMatchRule.d.ts`,
`SwapMatchRuleBase.ts`, `MatchGroups.ts`; тесты `match-groups.test.ts`, `group-swap-rule.test.ts`.
Косвенное: `core/GameSession.ts`, `core/blast/GroupSwapRule.ts`, `core/match3/Match3Cascade.ts`.
