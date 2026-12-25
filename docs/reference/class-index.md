# Индекс классов

Карта «класс/якорь → файл документации». Используется для навигации и как основа для строк-ссылок
`// См. docs/...` в коде.

## core

| Файл | Классы и якоря |
| --- | --- |
| `architecture/core/model.md` | `board`, `cell`, `tile`, `spawn-shape`, `board-effect`, `effect-area`, `field-layout` |
| `architecture/core/config.md` | `config`, `config-validator` |
| `architecture/core/determinism.md` | `random`, `seeds`, `time-source` |
| `architecture/core/counters.md` | `dispatcher`, `score-counter`, `moves-counter`, `match-timer`, `score-calculator` |
| `architecture/core/boosters.md` | `booster-types`, `booster-rules`, `booster-inventory`, `super-tile-spawner` |
| `architecture/core/instructions.md` | `game-mode`, `instruction-types`, `game-instruction-interfaces`, `instructions-factory`, `game-instructions` |
| `architecture/core/session/context-and-levels.md` | `game-context`, `game-level-builder` |
| `architecture/core/session/assembly.md` | `game-session-factory`, `game-session-builder` |
| `architecture/core/session/lifecycle.md` | `game-session`, `game-result`, `session-state-machine`, `transition-table` |
| `architecture/core/session/match-parts.md` | `match-parts` |
| `architecture/core/turn/resolver.md` | `turn-resolver` |
| `architecture/core/turn/pipeline.md` | `turn-pipeline`, `turn-context`, `turn-outcome`, `turn-step-type`, `turn-result`, `turn-feature` |
| `architecture/core/turn/features.md` | `blast-feature`, `chain-feature`, `moves-feature`, `refill-feature`, `shuffle-feature`, `booster-feature` |
| `architecture/core/turn/contracts.md` | `turn-hooks`, `turn-rules`, `field-rules`, `swap-match-rule`, `match-groups` |

## game

| Файл | Классы и якоря |
| --- | --- |
| `architecture/game/composition.md` | `root`, `main-scene-component`, `game-controller`, `main-scene-controller`, `match-flow`, `match-ticker`, `logger` |
| `architecture/game/board.md` | `board-view`, `tile-view`, `tile-stage`, `board-controller`, `board-activity-machine`, `action-epoch` |
| `architecture/game/turn-presentation.md` | `turn-step-presenter`, `step-scene`, `step-presenter-registry`, `step-presenters` |
| `architecture/game/hud.md` | `hud-view`, `hud-controller`, `boosters-view`, `booster-button-view`, `boosters-controller` |
| `architecture/game/dialogs.md` | `dialog-manager-component`, `dialog-view`, `dialogs-controller`, `dialog-views`, `dialogs` |
| `architecture/game/tile-and-ui.md` | `tile-body`, `tile-animator`, `tile-swipe`, `tile-animations`, `board-layout`, `scene-manager`, `ui-utils` |

## features

| Файл | Якорь |
| --- | --- |
| `features/blast.md` | `blast-mode`, `blast-turn-resolver`, `blast-click-feature`, `blast-field-rules`, `group-swap-rule` |
| `features/match3.md` | `match3-mode`, `match3-turn-resolver`, `match3-swap-feature`, `match3-cascade`, `match3-field-rules`, `match3-start-board` |
| `features/merge.md` | `merge-mode` |
