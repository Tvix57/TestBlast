# Фича: вид матча (Config / Endless)

Назначение: откуда берутся цели и условия поражения. Игрок выбирает вид галочкой «Бесконечный» в
главном меню; режимы/уровни/бустеры не меняются.

Решения: [REFACTOR_PLAN.md](../../REFACTOR_PLAN.md) («Вид матча: каталожный `MatchKind`»).

## Правила

- `Config` — цели/лимиты из секции `match` конфига уровня (`ConfigMatchParts`).
- `Endless` — цели и лимиты не добавляются (`EndlessMatchParts`): очки копятся, но матч сам не
  кончается; выход — через паузу. Правила счёта включаются вызовом `addTargetScore(0)`.
- Неизвестный `MatchKind` в `MatchParts.Resolve` падает в `Config`.

Устройство классов — [architecture/core/session/match-parts.md](../architecture/core/session/match-parts.md).
UI — [architecture/game/dialogs.md](../architecture/game/dialogs.md) (`MatchKindOptions`,
`MainMenuDialogView`).

## Карта файлов

`core/MatchParts.ts`; тест `match-parts.test.ts`.
