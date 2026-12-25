# Фичи (игровые правила и поведение)

Одна фича — один файл. Здесь описано поведение и правила; устройство классов — в
[architecture/](../architecture/README.md).

| Фича | Файл |
| --- | --- |
| Режим Blast («Взрыв тайлов») | [blast.md](blast.md) |
| Режим Match-3 | [match3.md](match3.md) |
| Режим Merge (план, не начат) | [merge.md](merge.md) |
| Вид матча Config/Endless | [match-kinds.md](match-kinds.md) |
| Счёт и цели по очкам | [scoring.md](scoring.md) |
| Лимиты ходов/времени и пауза | [limits.md](limits.md) |
| Бустеры игрока | [boosters.md](boosters.md) |
| Супер-тайлы | [super-tiles.md](super-tiles.md) |
| Варианты поля | [field-variants.md](field-variants.md) |
| Перемешивание и «нет ходов» | [shuffle.md](shuffle.md) |
| Поток экранов (меню→старт→игра→пауза→финал) | [screen-flow.md](screen-flow.md) |

## Матрица «фича → режим → конфиг → тесты»

| Фича | Режимы | Конфиг | Тесты |
| --- | --- | --- | --- |
| blast | Blast | `game-config.json` (`board`, `score`) | `game-blast.test.ts`, `blast-field-rules.test.ts` |
| match3 | Match3 | `game-config.json` | `match3-turn.test.ts`, `match3-field-rules.test.ts`, `match3-super-tile.test.ts`, `match3-booster.test.ts` |
| merge | Merge (план) | — | — |
| match-kinds | все | `game-config.json` (`match`) | `match-parts.test.ts` |
| scoring | все | `score`, `match.targetScore` | `score-calculator.test.ts`, `counters.test.ts` |
| limits | все | `match.movesLimit`, `match.timeLimitSeconds` | `counters.test.ts`, `match-timer.test.ts` |
| boosters | все | `booster-config.json` (`boosters`) | `booster-inventory.test.ts`, `booster-rules.test.ts`, `game-booster.test.ts` |
| super-tiles | Blast, Match3 | `booster-config.json` (`superTiles`) | `game-super-tile.test.ts`, `effects.test.ts` |
| field-variants | все | `field-config.json` | `field-layout.test.ts`, `board-field.test.ts` |
| shuffle | все | `shuffle.maxAttempts` | `game-shuffle.test.ts` |
| screen-flow | все | — | `dialogs-controller.test.ts`, `main-scene-controller.test.ts` |
