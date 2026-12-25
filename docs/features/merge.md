# Фича: режим Merge (слияние тайлов)

<a id="merge-mode"></a>

Статус: **план, не начат**. Полное описание и решения — [MERGE_PLAN.md](../../MERGE_PLAN.md).

Кратко (по плану):

- Поле обычное (`field-config.json`); у тайла появляется `Tile.Level` (1..`merge.maxLevel`).
- Ход — слияние двух соседних ортогональных тайлов одного цвета и уровня; результат в клетке
  назначения (`second`) уровнем +1, источник получает новый тайл уровня 1.
- Без гравитации/каскадов: `DropTiles`/`ChainFeature`/`Refill` в конвейер режима не входят.
- Очки — `ScoreCalculator` с `perTile * level`.
- Супер-тайлы не спавнятся; «нет ходов» → `Shuffle` (перестановка с уровнями).
- Цель по умолчанию — очки; опционально «собрать тайл N уровня» (`MergeLevelGoalInstruction`).
- Новые сущности: `core/merge/MergeRules.ts`, `MergeTurn.ts`, `MergeTurnResolver.ts`,
  `game/controllers/steps/MergeStepPresenter.ts`; шаг `TurnStepType.Merge`.

Ссылки на затрагиваемые части: [session](../architecture/core/session.md),
[turn](../architecture/core/turn.md), [screen-flow](screen-flow.md).
