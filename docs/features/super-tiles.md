# Фича: супер-тайлы

Назначение: за большие/фигурные совпадения рождается супер-тайл; при снятии он ставит в очередь свою
область эффекта (цепочка).

## Правила

- Правила спавна `superTiles.spawnRules`: `minGroupSize`, `shape?` (`Any/Group/Row/Column/Cross`),
  `types`. Из подходящих правил берётся наибольший порог (`BoosterRules.GetSpawnTypes`).
- Форма совпадения — `SpawnShapes.FromRuns`: линия из 4 → бласт по направлению, пересечение (L/T) →
  бомба, группа blast — без формы.
- Клетка спавна — предпочтение игрока, если оно в самой большой группе, иначе первая клетка группы
  (`SuperTileSpawner.ResolveSpawnCell`).
- Эффект — `superTiles.effects[type]` (`shape`, `radius`, `scorePerTile`); цепочка — `ChainFeature`.

Решения: [MATCH3_PLAN.md](../../MATCH3_PLAN.md) §3.5, [MERGE_PLAN.md](../../MERGE_PLAN.md)
(в Merge супер-тайлы не спавнятся).

Устройство — [architecture/core/boosters.md](../architecture/core/boosters.md),
[architecture/core/model.md](../architecture/core/model.md),
[architecture/core/turn/features.md](../architecture/core/turn/features.md).

## Карта файлов

`core/SuperTileSpawner.ts`, `core/SpawnShape.ts`, `core/effects/BoardEffect.ts`,
`core/turn/features/ChainFeature.ts`; тесты `game-super-tile.test.ts`, `match3-super-tile.test.ts`,
`effects.test.ts`. Конфиг `booster-config.json` (`superTiles`).
