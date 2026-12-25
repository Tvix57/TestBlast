# Core-слой (чистая логика)

`assets/scripts/core/` — игровая логика без движка. Всё прогоняется в Node и покрыто Jest.

Подчасти:

- [core/model.md](core/model.md) — поле, клетка, тайл, геометрия совпадений и эффектов.
- [core/config.md](core/config.md) — схемы конфигов и их валидация.
- [core/determinism.md](core/determinism.md) — генератор случайности, сиды, источник времени.
- [core/counters.md](core/counters.md) — диспетчер событий, счётчики очков/ходов и таймер.
- [core/boosters.md](core/boosters.md) — правила бустеров и супер-тайлов, инвентарь, спавнер.
- [core/instructions.md](core/instructions.md) — цели, условия победы/поражения, фабрики режима.
- [core/session.md](core/session.md) — сборка и жизненный цикл сессии (обзор + подчасти).
- [core/turn.md](core/turn.md) — конвейер хода (обзор + подчасти).

Инварианты слоя:

- импортов `core → game/` — нет; `cc`/`director`/`Node` в `core/` — 0;
- свободных функций нет: вся функция — метод класса (статический или экземпляра);
- время и случайность приходят параметром (`ITimeSource`, `IRandom`), `Date.now()`/`Math.random()`
  в логике нет (исключение — осознанный сид в `Seeds.Random`, см. [determinism.md](core/determinism.md)).
