# TestBlast

Прототип головоломки «Blast» на Cocos Creator 2.4.15 + автотесты чистой логики на Jest.

Игра: https://tvix57.github.io/TestBlast/

Правила разработки и обязательные проверки — в [AGENTS.md](AGENTS.md).

## Режимы и управление

- При запуске открывается главное меню: режим (**«Взрыв тайлов»**, **«Матч-3»**) и вид матча — галочка
  **«Бесконечный»**. Без галочки цели и лимиты берутся из `assets/resources/config/game-config.json`,
  с галочкой матч идёт без целей и лимитов (очки считаются, но кончиться сам матч не может — выходят через паузу).
- После выбора режима открывается стартовый диалог с правилами; «В главное меню» возвращает к выбору режима.
- Во время матча кнопка **«II»** в правом верхнем углу поля открывает паузу: «Продолжить» или «В главное меню».
- Финальный диалог также позволяет выйти в главное меню.
- Вид матча собирается каталогом `core/MatchParts.ts` (`MatchKind.Config` / `MatchKind.Endless`),
  тексты для меню — в `game/dialogs/MatchKindOptions.ts`; правила режимов — в
  [docs/features/](docs/features/README.md), долги рефактора и принятые решения — в
  [REFACTOR_PLAN.md](REFACTOR_PLAN.md), план механики Match-3 — в [MATCH3_PLAN.md](MATCH3_PLAN.md).

## Требования

- Cocos Creator **2.4.15** (путь к редактору можно переопределить переменной `COCOS_CREATOR_BIN`);
- Node.js 18+;
- Python 3 (только для `npm run assets:check` и локального предпросмотра).

## Команды

| Команда | Что делает |
| --- | --- |
| `npm test` | Jest-тесты логики (`assets/scripts/core`, layout) |
| `npm run test:coverage` | Тесты с покрытием (порог 95/90) |
| `npm run typecheck` / `typecheck:assets` / `typecheck:test` | Проверка типов |
| `npm run assets:check` | Валидация метаданных ассетов |
| `npm run verify` | typecheck + тесты + валидация ассетов |
| `npm run build:web` | Сборка web-mobile через CLI Cocos Creator → `build/web-mobile` |
| `npm run pages:prepare` | Копирование сборки в `build/pages/` + `.nojekyll` |
| `npm run pages:build` | `build:web` + `pages:prepare` |
| `npm run pages:publish` | `pages:build` + публикация `build/pages/` в ветку `build` (её корень раздаёт GitHub Pages) |
| `npm run pages:serve` | Локальный предпросмотр `build/pages/` на http://localhost:8080 |

## Публикация на GitHub Pages

Pages в репозитории настроен на ветку **`build`**, папка **`/`** (Settings → Pages → Deploy from a branch).
Ветка `build` — это чистый артефакт: в её корне лежат `index.html`, `assets/`, `cocos2d-js-min.*.js` и `.nojekyll`.

Полный цикл одной командой:

```bash
npm run pages:publish
```

Что происходит:

1. Cocos Creator собирает `web-mobile` (`debug=false`, `md5Cache=true`) в `build/web-mobile`;
2. сборка копируется в `build/pages/` и дополняется `.nojekyll`;
3. `tools/publish-pages.mjs` создаёт коммит поверх `origin/build`, полностью заменяя содержимое ветки файлами из `build/pages/`, и делает `git push`. Рабочая копия и текущая ветка при этом не меняются.

Pages пересобирает сайт примерно за минуту после пуша. Все пути в сборке относительные,
поэтому она корректно работает из подпапки `/TestBlast/`.

`build/pages/` в git не хранится (папка `build/` в `.gitignore`) — источник правды для сайта это ветка `build`.
