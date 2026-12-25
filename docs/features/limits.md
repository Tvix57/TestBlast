# Фича: лимиты ходов/времени и пауза

Назначение: поражение по исчерпанию ходов или истечении времени; пауза матча.

## Правила

- Лимит ходов `match.movesLimit` → `addMoveLimit` + `MovesExhaustedLoseCondition`; списание —
  `MovesFeature.Spend` (только когда `CostsMove`).
- Лимит времени `match.timeLimitSeconds` → `addTimeLimit` + `TimeExpiredLoseCondition`; таймер
  `MatchTimer`, финал по времени — `GameSession.ExpireTimer` → `CheckEndGame`.
- Цели «продержаться N ходов/секунд» (`addTargetMove`/`addTargetTime`) — отдельные цели победы.
- Пауза: `SessionStateMachine.TryPause/TryResume` (пауза наружу выглядит как `playing`); HUD-тик
  ставит/снимает `MainSceneController`/`MatchTicker`.

Устройство — [architecture/core/counters.md](../architecture/core/counters.md),
[architecture/core/session/lifecycle.md](../architecture/core/session/lifecycle.md),
[architecture/game/composition.md](../architecture/game/composition.md).

## Карта файлов

`core/MovesCounter.ts`, `core/MatchTimer.ts`, `core/state/*`; тесты `counters.test.ts`,
`match-timer.test.ts`, `game-pause.test.ts`, `game-end.test.ts`. Конфиг `game-config.json` (`match`).
