# Game-слой (представление)

`assets/scripts/game/` — компоненты Cocos, виды, контроллеры и диалоги. Читает `core/`, но не решает
правила игры: решения принимают `core` и контроллеры, виды лишь ловят действие и отображают отклик.

Подчасти:

- [game/composition.md](game/composition.md) — композиция сцены и игровой контроллер (ввод → сессия).
- [game/board.md](game/board.md) — доска: `BoardView`, `BoardController`, `TileStage`, активность ввода.
- [game/turn-presentation.md](game/turn-presentation.md) — проигрывание шагов хода (презентеры).
- [game/hud.md](game/hud.md) — HUD (очки/ходы/время) и панель бустеров.
- [game/dialogs.md](game/dialogs.md) — окна: главное меню, старт, пауза, финал.
- [game/tile-and-ui.md](game/tile-and-ui.md) — тайл, анимации, раскладка поля, сцены, UI-утилиты.

Инварианты слоя:

- единственная точка, где `game/` трогает `cc` для отчёта об ошибке, — `CcLogger` за портом `ILogger`;
- `*View` не содержит проверок бизнес-логики (доступность, лимиты, правила режима);
- кнопки: подписка `node.on('click', …)` в `onLoad`, отписка в `onDestroy`, состояние — `interactable`.
