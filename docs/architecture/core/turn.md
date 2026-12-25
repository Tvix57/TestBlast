# Core: конвейер хода (обзор)

Один ход: «голова» режима строит замысел `ITurnDraft`, общий `TurnPipeline` прогоняет фичи
(`BlastFeature → MovesFeature → RefillFeature`), фичи меняют модель и дописывают шаги `ITurnStep`.
Отказ = тип не объявлен в словаре режима или обработчик вернул `REJECTED_OUTCOME`.

Подчасти:

- [resolver.md](turn/resolver.md) — стратегия хода режима и реестр обработчиков.
- [pipeline.md](turn/pipeline.md) — конвейер, контекст, замысел, типы шагов.
- [features.md](turn/features.md) — фичи хода (взрыв, цепочка, списание, рефилл, перемешивание, бустеры).
- [contracts.md](turn/contracts.md) — контракты правил и хуков, общие для режимов.

Решения: [REFACTOR_PLAN.md](../../../REFACTOR_PLAN.md) («Устройство»), [MATCH3_PLAN.md](../../../MATCH3_PLAN.md)
§3 (общий конвейер, различие — правило матча).
