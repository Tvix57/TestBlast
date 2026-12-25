# Core: сессия (обзор)

Сессия — контейнер инструкций + жизненный цикл одного матча, собирается только через билдер.
Общая цепочка: `GameContext` → `GameSessionFactory` → `GameSessionBuilder` (три фазы) → `GameSession`.

Подчасти:

- [context-and-levels.md](session/context-and-levels.md) — владение сессией и построитель уровней.
- [assembly.md](session/assembly.md) — фабрика и трёхфазная сборка.
- [lifecycle.md](session/lifecycle.md) — жизненный цикл матча и вход взаимодействий.
- [match-parts.md](session/match-parts.md) — вид матча (Config/Endless).

Инвариант: режим после создания сессии не хранится; сессия без фабрики (`Factory === null`) отвечает
ошибкой на переходы `NextLevel`/`RestartLevel`/`LoadField`.
