# Фича: варианты поля

Назначение: разные формы поля через `field-config.json` (стандартная сетка или кастомная матрица
клеток с «дырами»).

## Правила

- `IFieldConfig { version, custom, board? }`: `custom: false` — стандартная сетка `rows×columns`;
  `custom: true` — матрица `board` из `CeilType` (неиграбельные клетки = «дыры»).
- `FieldLayout.FromConfig` → `IFieldLayout { Rows, Columns, Types }` (`Types === null` — стандартная).
- Валидация: playable-область ≥ `board.minGroupSize`, известные типы клеток (`ConfigValidator`).
- Переход «следующий вариант поля» — `GameSession.LoadField`/`ProgressAfter` (победа → следующий
  уровень, иначе следующий вариант).

Устройство — [architecture/core/model.md](../architecture/core/model.md),
[architecture/core/config.md](../architecture/core/config.md).

## Карта файлов

`core/FieldLayout.ts`, `core/ConfigValidator.ts`, `core/Board.ts`; тесты `field-layout.test.ts`,
`board-field.test.ts`, `config.test.ts`. Конфиг `field-config.json`.
