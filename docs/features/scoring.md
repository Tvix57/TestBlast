# Фича: счёт и цели по очкам

Назначение: начисление очков за снятие клеток и цель победы «набрать очки».

## Правила

- Формула: `removed * perTile + бонус за группу (≥ groupBonusStartSize) + superTileBonus`
  (`ScoreCalculator.Calculate`). `perTile` может переопределяться эффектом (`scorePerTile`).
- Цель по очкам добавляется, только если `match.targetScore > 0` (`GameSessionBuilder.addTargetScore`).
- Победа — `AllGoalsCompletedWinCondition` (все цели выполнены).

Устройство — [architecture/core/counters.md](../architecture/core/counters.md),
[architecture/core/instructions.md](../architecture/core/instructions.md).

## Карта файлов

`core/ScoreCalculator.ts`, `core/ScoreCounter.ts`, `core/gameinstructions/GameInstructions.ts`;
тесты `score-calculator.test.ts`, `counters.test.ts`, `game-end.test.ts`. Конфиг `game-config.json`
(`score`, `match.targetScore`).
