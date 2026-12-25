# Core: сессия — вид матча

Назначение: откуда берутся цели и условия поражения. `Config` — из секции `match` конфига уровня;
`Endless` — без целей и лимитов.

Решения: [REFACTOR_PLAN.md](../../../../REFACTOR_PLAN.md) («Вид матча: каталожный `MatchKind`»).

## Классы

### MatchParts
<a id="match-parts"></a>

**Назначение.** Секция задаёт вид матча: откуда берут цели и условия поражения.

**Принцип работы.** Перечисление `MatchKind` выбирает стратегию частей матча. Реестр `MatchParts.Resolve` даёт нужную реализацию, а неизвестный вид он сводит к `Config`. Реализация `Config` читает секцию `match` конфига уровня. Реализация `Endless` не добавляет целей и условий поражения.

Типы:

- <a id="MatchKind"></a>`enum MatchKind` — Тип перечисляет два вида матча: по конфигу уровня и бесконечный.
- <a id="IMatchParts"></a>`interface IMatchParts { Apply(builder, setup) }` — Интерфейс задаёт метод `Apply`, который раскладывает части матча на сборщик сессии.

Константы:

- <a id="match-parts-CONFIG"></a>`CONFIG` — Константа хранит реализацию частей матча по конфигу уровня, `ConfigMatchParts`.
- <a id="match-parts-ENDLESS"></a>`ENDLESS` — Константа хранит реализацию бесконечного матча, `EndlessMatchParts`.

Реализации:

- <a id="config-match-parts-Apply"></a>`ConfigMatchParts.Apply(builder, setup)` — Метод читает секцию `match` конфига уровня и передаёт сборщику цель по очкам, цели по ходам и времени и оба лимита.
- <a id="endless-match-parts-Apply"></a>`EndlessMatchParts.Apply(builder)` — Метод вызывает только `addTargetScore(0)`. Нулевая цель включает правила счёта, но не добавляет условие победы. Поэтому `CheckEndGame` всегда даёт `None`.

Класс `MatchParts`:

- <a id="match-parts-Resolve"></a>`Resolve(kind)` — Метод возвращает `ConfigMatchParts` или `EndlessMatchParts` по виду матча.

## Карта файлов

Прямое: `core/MatchParts.ts`; тест `match-parts.test.ts`.
Косвенное: `core/GameSessionFactory.ts`, `core/GameSessionBuilder.ts`, `core/GameSession.ts`
(`IsEndless`), `game/dialogs/MatchKindOptions.ts`, `game/dialogs/MainMenuDialogView.ts`.
