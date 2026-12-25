# Фича: поток экранов

Назначение: навигация игрока по окнам — главное меню → старт → игра → пауза → финал → снова меню.

## Поток

1. **Главное меню** (`MainMenuDialogView`): выбор режима (`GameModeOptions`) и вида матча
   (`MatchKindOptions`, галочка «Бесконечный»). Недоступный режим гасится через `SetModeEnabled`.
2. **Старт** (`StartDialogView`): правила режима (`TextUtil.BuildRules`).
3. **Игра**: `GameController` принимает жесты, `BoardController.PlaySteps` проигрывает шаги.
4. **Пауза** (`PauseDialogView`): продолжить или в главное меню.
5. **Финал** (`EndDialogView`): результат, «Заново» (`restart` → `NextLevel`/`RestartLevel`) или меню.

Решения: [REFACTOR_PLAN.md](../../REFACTOR_PLAN.md) (вид матча и каталоги — UI-слой, не логика).

Устройство — [architecture/game/composition.md](../architecture/game/composition.md),
[architecture/game/dialogs.md](../architecture/game/dialogs.md).

## Карта файлов

`game/controllers/MainSceneController.ts`, `game/dialogs/*`, `game/MainSceneComponent.ts`; тесты
`main-scene-controller.test.ts`, `dialogs-controller.test.ts`, `main-menu-dialog-view.test.ts`,
`dialog-view.test.ts`, `game-end.test.ts`.
