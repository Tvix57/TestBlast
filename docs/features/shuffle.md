# Фича: перемешивание и «нет ходов»

Назначение: гарантировать доступный ход на старте и восстанавливать ход после хода; если не удалось —
поражение.

## Правила

- «Есть ли ход» задаёт режим (`IFieldRules.HasAvailableMove`): blast — группа ≥ `minGroupSize` или
  кликабельный супер-тайл; match-3 — обмен, дающий линию.
- `ShuffleFeature.TryShuffle` перетасовывает до первого играбельного поля, не дольше
  `shuffle.maxAttempts`; при успехе дописывает шаг `Shuffle`.
- `EnsureStart` — то же на старте, без шагов для вида (match-3 — `Match3StartBoard`).
- `GameSession.ResolveTurnEnd`: финал → если нет хода и `TryShuffle` вернул `false` — поражение.

Устройство — [architecture/core/turn/features.md](../architecture/core/turn/features.md),
[architecture/core/session/lifecycle.md](../architecture/core/session/lifecycle.md).

## Карта файлов

`core/turn/features/ShuffleFeature.ts`, `core/turn/IFieldRules.ts`, `core/blast/BlastFieldRules.ts`,
`core/match3/Match3FieldRules.ts`, `core/match3/Match3StartBoard.ts`; тесты `game-shuffle.test.ts`,
`blast-field-rules.test.ts`, `match3-field-rules.test.ts`. Конфиг `game-config.json` (`shuffle.maxAttempts`).
