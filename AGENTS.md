# Рабочий флоу проекта TestBlast

Этот файл — источник правил разработки и AI-ассистентов в этом проекте. Поверх него действуют общие
правила WF-папки (раздел «Рабочий флоу»). Перед изменением кода прочитай правила ниже.

## «Рабочий флоу» — это инструкции в WF-папке

«Рабочий флоу», «флоу», «по инструкциям флоу» — инструкции в папке `../Tank_agent-Claude-Deepseek-_WF`
(на macOS-хосте; в контейнере та же папка смонтирована как `/wf`). В рабочем дереве этой папки открыта
ветка проекта `my_first_game`, общие правила лежат в ветке `main`. Если один путь не открывается,
проверять второй, а не создавать папку заново.

- `CLAUDE.md` — общие правила, не привязанные к проекту: язык общения, «Пользователь»/«ИИ», проверка
  на противоречие с ранее принятыми решениями, порядок вопросов, ограничение комментариев в коде,
  пайплайн команд агентов и когда в него входить.
- `README.md` — ветки WF-папки, раскладка `Client/` и `tools/`, подключение к рабочим каталогам.
- `Client/CLAUDE.md` — правила другого проекта (`my_first_game`, Cocos Creator 3.8.8). Проектные
  правила TestBlast лежат в этом файле; из `Client/CLAUDE.md` берутся только общие практики.

Как с этим обращаться:

- Начинать работу с чтения `CLAUDE.md` WF-папки, если в этой сессии он ещё не читался. Для мелких
  точечных правок достаточно правил этого файла. Пайплайн команд агентов без явной команды
  Пользователя не запускать.
- Конфликт WF-правила с правилом этого файла не решать молча: назвать оба правила и спросить.
  Общее WF-правило действует везде; проектное правило TestBlast только уточняет его.
- Общие инструкции правятся только в WF-папке, этот файл — здесь же, в TestBlast. Копии
  WF-инструкций внутрь TestBlast не кладутся и в `.gitignore`/`.git/info/exclude` не прописываются.
- TestBlast работает на Cocos Creator 2.4.15. Практики из WF (Cocos 3.8.8) переносятся с пересчётом
  имён API по таблице «UI в Cocos: Widget, Layout, Button» ниже.

## Режим работы: действия — только по явной команде

- По умолчанию ассистент не выполняет действий: не правит файлы, не запускает команды, не меняет
  состояние репозитория.
- «Опиши», «объясни», «расскажи», «проанализируй», «почему», «что дальше по плану» — вопросы на
  описание или анализ. Ответ — текст; код, файлы и тесты не трогаются. Для ответа допустимо только
  чтение: файлы, поиск по коду, `git status` / `git diff` / `git log`.
- Явная команда — глагол действия: «сделай», «добавь», «исправь», «удали», «переименуй», «запусти»,
  «продолжай по плану».
- Если для ответа нужны изменения — сначала описать, что и где будет изменено, и дождаться команды.
- Если команда допускает разные трактовки — уточнить, а не выбирать молча.

## Проверки перед завершением задачи

```bash
npm run typecheck:assets
npm run typecheck:test
npm test            # включает tests/assets.test.ts: проверка prefab и сцен
npm run build:web   # если менялись ассеты, сцены или prefab-структура
```

`npm run verify` вызывает эти же шаги и затем `npm run assets:check`. Скрипт `tools/validate-assets.py`
в репозитории отсутствует, поэтому `verify` падает на последнем шаге.

## TypeScript: функции принадлежат классам

В прикладном коде `assets/scripts/**` нет самостоятельных функций: запрещены `function f() {}`,
`export function f() {}` и `const f = () => {}`. Любая функция — метод класса. Метод без обращения к
состоянию — `public static`, со состоянием — метод экземпляра. Связанные утилиты живут в одном классе,
а не разбросаны по модулю. Инлайн-колбэки внутри методов (`map`, `filter`, `forEach`, обработчики
событий) разрешены.

```ts
export class GameModeOptions {
    public static Find(mode: GameMode): IGameModeOption | null { ... }
}
```

Проверка перед завершением задачи: `grep -R "^export function \|^function " assets/scripts` не находит
совпадений.

## Границы слоёв

- `assets/scripts/core/**` — чистая логика без `cc` и без компонентов Cocos.
- `assets/scripts/game/**` — Cocos-компоненты, представления, контроллеры, диалоги. В представлениях
  (`*View`) нет проверок бизнес-логики: только захват действия игрока и отображение отклика системы
  (см. «View: только захват действия и отображение»).
- Новые сущности кладутся в свой слой, а не «рядом с похожим файлом».

## UI в Cocos: Widget, Layout, Button

Проект — Cocos Creator 2.4.15 (глобальный `cc`, типы в `creator.d.ts`, копия движка —
`build/cocos2d-js-min.js`). Референс 3.8.8 — исходники движка
`/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/Resources/resources/3d/engine/cocos/ui/`.
Механика в 2.x и 3.x одна, отличаются только имена API.

| Что | Cocos 2.x (этот проект) | Cocos 3.8.8 |
| --- | --- | --- |
| Импорт | глобальный `cc` | `import { Button, Widget, Layout } from 'cc'` |
| Объявление | `@property(cc.Button)` | `@property(Button)` |
| Клик из кода | `node.on('click', h, this)` | `node.on(Button.EventType.CLICK, h, this)` |
| Клик из инспектора | `cc.Component.EventHandler` в `button.clickEvents` | `EventHandler` в `button.clickEvents` |
| Пересчёт Widget | `widget.updateAlignment()` | `widget.updateAlignment()` |
| Пересчёт Layout | `layout.updateLayout()` | `layout.updateLayout(force?)` |

### Разметка: Widget и Layout

- `cc.Widget` двигает сам узел относительно `target` (по умолчанию родитель): привязки
  `isAlignTop/isAlignBottom/isAlignLeft/isAlignRight/isAlignHorizontalCenter/isAlignVerticalCenter`,
  отступы `top/bottom/left/right/horizontalCenter/verticalCenter`, `isAbsoluteTop/…` — пиксели (`true`)
  или доли размера target, `alignMode` — `ONCE / ON_WINDOW_RESIZE / ALWAYS` (по умолчанию
  `ON_WINDOW_RESIZE`). Пересчёт — `widget.updateAlignment()`, он нужен после программной смены target
  и отступов.
- `cc.Layout` двигает детей контейнера: `type` — `NONE / HORIZONTAL / VERTICAL / GRID`, `resizeMode` —
  `NONE / CONTAINER / CHILDREN`, поля `cellSize`, `startAxis`, `paddingLeft/Right/Top/Bottom`,
  `spacingX/Y`, `horizontalDirection/verticalDirection`, `affectedByScale`. Пересчёт —
  `layout.updateLayout()`. Без вызова пересчёт идёт на следующем кадре (`DirectorEvent.AFTER_UPDATE`)
  или при `childrenSiblingOrderChanged`.
- Layout двигает детей, Widget двигает сам узел. Widget на ребёнке внутри Layout по той же оси не
  вешать: Layout перезапишет позицию на следующем пересчёте.
- Размер узла и, значит, зона клика — `contentSize`. Layout и Widget меняют его во время работы.

### Button: как реально работает клик

Компонент на узле кнопки: `cc.Button`. Свойства: `interactable` (по умолчанию `true`), `transition`
(`NONE / COLOR / SPRITE / SCALE`), `target` (по умолчанию свой узел), `zoomScale`, цвета и спрайты
состояний, `clickEvents` (`Component.EventHandler[]`).

- Button подписан на события своего узла: `TOUCH_START`, `TOUCH_MOVE`, `TOUCH_END`, `TOUCH_CANCEL`,
  `MOUSE_ENTER`/`MOUSE_LEAVE`. `TOUCH_START`: при `interactable === false` или `!enabledInHierarchy`
  обработчик выходит сразу и касание не захватывает; иначе ставит `_pressed = true` и
  `event.propagationStopped = true`. `TOUCH_MOVE` меняет только вид (`PRESSED` или `NORMAL`). `TOUCH_END`:
  если `_pressed`, то сначала `clickEvents`, затем `node.emit('click', button)`. Аргумент — компонент
  `Button`: координат клика так не получить. `TOUCH_CANCEL`: `_pressed = false`, клика нет.
- Клик срабатывает и тогда, когда палец ушёл с кнопки: `TOUCH_END` всё равно приходит на узел. Свайпы
  слушать на родителе или доске, а не на кнопках.
- `interactable = false` — не только «серый вид»: клика нет, касание уходит родителю. Перекрыть ввод
  целиком — `cc.BlockInputEvents`. Button глушит всплытие своего касания, поэтому `TOUCH_*` родителя для
  этого касания не сработает.
- Хит-зона — размер узла (`_hitTest` по `contentSize`); `Sprite` не обязателен, но размер должен быть
  больше нуля.
- Подписка: `button.node.on('click', this.onBlastClick, this)` в `onLoad`, отписка в `onDestroy` тем же
  handler и target. `cc.Node.EventType.CLICK` в 2.x нет: событие строковое. `clickEvents` — только для
  вызова по имени из инспектора; в коде предпочитать `node.on`.
- Паттерн проекта: View держит `@property(cc.Button)`, подписка в `onLoad` или через
  `DialogView.BindConfirmButton`/`BindMenuButton`; состояние кнопки показывает `button.interactable`, а не
  `node.active`/`enabled`. Флаг вычисляет контроллер.
- `tests/assets.test.ts` требует `cc.Button` на узле и заполненные свойства View (`blastButton`,
  `match3Button`, `playButton`, …); в юнит-тестах вид подменяется объектом
  `{ interactable, node: { on, off } }`.

### View: только захват действия и отображение

- В `*View` нет проверок бизнес-логики: доступности режима, состояния сессии, лимитов, наличия
  бустеров. Роль View — поймать действие игрока (клик, свайп) и показать отклик системы.
- Публичные методы вида (`SetTexts`, `SetModeEnabled`, `SetCount`, `SetResult`) принимают готовые
  значения и раскладывают их по виджетам: `label.string`, `button.interactable`, `node.opacity`.
- Решение принимает контроллер (`MainSceneController`, `DialogsController`): он владеет каталогом
  `GameModeOptions` и сессией. Пример: `MainMenuDialogView.onMatch3Click` только запускает
  `GameMode.Match3`; закрытый режим отсекает `MainSceneController.selectMode`
  (`GameModeOptions.IsAvailable`), а `DialogsController` гасит кнопку через `SetModeEnabled` и собирает
  подсказку через `TextUtil.BuildModeHint`.
- Хендлеры кнопок — явные методы на действие (`onBlastClick`, `onMatch3Click`), подписка
  `node.on('click', this.onXxxClick, this)`. Обобщённые таблицы биндингов (`bindings`, `_handlers`,
  `bindModeButtons()`) ради двух кнопок — лишняя абстракция.
- Проверки `null`/`isValid` у `@property` — защита от незаполненного префаба, а не логика.
- Проверка правила: в `assets/scripts/game/**/*View.ts` нет обращений к `GameModeOptions`, `BoosterRules`,
  `session.State` и лимитам.

## Правила изменений

- Сначала план и анализ существующих сущностей, затем правки.
- Существующие тесты и контракты не ломать; новые сценарии покрывать тестами.
- После изменения prefab/сцены проверять `tests/assets.test.ts`.
- `GameMode` — только enum; поведение режима собирается в `GameSessionBuilder` (три фазы: основа → части → резолвер).
- `GameSession` — контейнер инструкций (Processor) + жизненный цикл; собирается только через `GameSessionBuilder`, режим после создания не хранится.
