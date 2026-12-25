# Фича: бустеры игрока

Назначение: действия игрока поверх обычного хода — `Teleport` (обмен пары) и `Bomb` (область по
клетке). Готовность спрашивается у владельца (`GameSession.TrySelectBooster`), вид лишь показывает отклик.

## Правила

- Каталог из `booster-config.json`: `type` (`teleport`/`bomb`), `targeting` (`cell`/`pair`),
  `charges`, `usesMove`, `effect` (для `cell`).
- Парный (`pair`) — обмен двух клеток + совпадение по `ISwapMatchRule` режима; по клетке (`cell`) —
  `EffectArea.Collect` по форме эффекта.
- Заряд списывает `BoosterInventory.TrySpend`; `usesMove` — списание хода через `MovesFeature.Spend`.
- Отказ (нет правила/заряда, пустая цель) — `REJECTED_OUTCOME`, вид играет `PlayUnavailable`/`PlayInvalid`.

Решения: [REFACTOR_PLAN.md](../../REFACTOR_PLAN.md) (Ф1.3 — предусловие бустера у владельца).

Устройство — [architecture/core/boosters.md](../architecture/core/boosters.md),
[architecture/core/turn/features.md](../architecture/core/turn/features.md),
[architecture/game/hud.md](../architecture/game/hud.md).

## Карта файлов

`core/BoosterRules.ts`, `core/BoosterInventory.ts`, `core/turn/features/BoosterFeature.ts`,
`game/GameController.ts`, `game/views/BoostersView.ts`; тесты `game-booster.test.ts`,
`booster-inventory.test.ts`, `booster-rules.test.ts`, `game-controller-booster.test.ts`.
Конфиг `booster-config.json` (`boosters`).
