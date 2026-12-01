# Рабочий флоу проекта TestBlast

Этот файл — источник правил для разработки и AI-ассистентов в этом проекте.
Поверх него действуют инструкции WF-папки (раздел «“Рабочий флоу” — это инструкции в WF-папке»).
Перед изменениями кода прочитай правила ниже и следуй им.

## «Рабочий флоу» — это инструкции в WF-папке

Когда Пользователь говорит «рабочий флоу», «флоу», «по флоу», «по инструкциям флоу» — речь идёт
**об инструкциях в папке `/Users/dmitry/Tank_agent-Claude-Deepseek-_WF`** (WF-папка инструкций
агентов, лежит вне рабочих каталогов проектов). Эти инструкции действуют и в текущем проекте
TestBlast: их читают и им следуют так же, как правилам этого файла. Правила TestBlast ниже уточняют
WF в области этого проекта и не отменяют его молча.

Где что лежит (в рабочем дереве сейчас ветка проекта `my_first_game`; общие правила — в `main`):

- `/Users/dmitry/Tank_agent-Claude-Deepseek-_WF/README.md` — устройство WF-папки: ветки, раскладка
  (`Client/`, `Server/`, `tools/`), как папка подключается к рабочим каталогам (симлинки, контейнер).
- `/Users/dmitry/Tank_agent-Claude-Deepseek-_WF/CLAUDE.md` — общие правила, не привязанные к проекту:
  язык общения (ответы по-русски), явное «Пользователь»/«ИИ» вместо безличных местоимений, проверка
  на противоречие с ранее принятыми решениями, порядок вопросов, ограничение на развёрнутые
  комментарии в коде, пайплайн команд агентов и когда в него входить.
- `/Users/dmitry/Tank_agent-Claude-Deepseek-_WF/Client/CLAUDE.md` — правила клиентского проекта
  (Cocos Creator 3.8.8); `/Users/dmitry/Tank_agent-Claude-Deepseek-_WF/Client/AGENTS.md` — та же копия
  для агентов, читающих `AGENTS.md`.

Как с этим обращаться:

- Начинать работу с чтения `README.md` и `CLAUDE.md` нужного уровня (общий → клиентский), если в этой
  сессии WF ещё не читался. Для мелких точечных правок достаточно правил этого файла и клиентского
  `CLAUDE.md`, пайплайн команд агентов без явного указания Пользователя не запускать.
- Конфликт WF-правила с правилом этого файла не решать молча: назвать оба правила и спросить.
  Общее WF-правило действует везде; проектное правило TestBlast только уточняет его.
- WF-инструкции правятся **только в самой WF-папке**: там источник истины — `CLAUDE.md`, а
  `AGENTS.md` и `.deepseek/instructions/project.md` генерируются конвертером
  (`python3 .deepseek/scripts/convert.py export`). Копии WF-инструкций внутрь TestBlast не кладутся,
  в `.gitignore`/`.git/info/exclude` этого проекта они не прописываются.
- Путь `/Users/dmitry/Tank_agent-Claude-Deepseek-_WF` — вариант для macOS-хоста; в контейнере та же
  папка смонтирована как `/wf`, а рабочие каталоги — `/workspace/client` и `/workspace/server`.
  Если один путь не открывается, проверять второй, а не создавать папку заново.
- Стек в WF-описании клиента — Cocos Creator 3.8.8, а TestBlast — Cocos Creator 2.x. Практики из WF
  переносятся с пересчётом имён API по таблице «UI в Cocos: Widget, Layout, Button» в этом файле.

## Режим работы: действия — только по явной команде

- По умолчанию ассистент **не выполняет действий**: не правит файлы, не запускает команды, не меняет состояние репозитория.
- «Опиши», «объясни», «расскажи», «проанализируй», «почему», «что дальше по плану» — это **вопросы на описание или анализ**. Ответ — текст; код, файлы и тесты не трогаются.
- Для ответа на вопрос допустимо только чтение: просмотр файлов, поиск по коду, `git status` / `git diff` / `git log`.
- Явная команда — это глагол действия: «сделай», «добавь», «исправь», «удали», «переименуй», «запусти», «продолжай по плану».
- Если для ответа нужны изменения — сначала описать, что и где будет изменено, и дождаться команды.
- Если команда допускает разные трактовки — уточнить, а не выбирать молча.

## Проверки перед завершением задачи

```bash
npm run typecheck:assets
npm run typecheck:test
npm test
npm run build:web   # если менялись ассеты, сцены или prefab-структура
```

## TypeScript: функции принадлежат классам

В прикладном коде `assets/scripts/**` не должно быть самостоятельных функций.

- Запрещены объявления вида:
  ```ts
  function DoSomething(): void {}
  export function DoSomething(): void {}
  const DoSomething = () => {};
  ```
- Любая функция обязана быть методом класса.
- Если для выполнения функции не нужен объект — это должен быть `public static` метод:
  ```ts
  export class GameModeOptions {
      public static Find(mode: GameMode): IGameModeOption | null { ... }
  }
  ```
- Если нужен доступ к состоянию — обычный метод экземпляра.
- Несколько связанных утилит группируются в один класс, а не разбрасываются по модулю.
- Инлайн-колбэки внутри методов разрешены (`map`, `filter`, `forEach`, обработчики событий).
- Перед завершением задачи проверь отсутствие свободных функций:
  ```bash
  grep -R "^export function \|^function " assets/scripts
  ```
  Команда должна не находить совпадений.

## Границы слоёв

- `assets/scripts/core/**` — чистая логика без `cc` и без компонентов Cocos.
- `assets/scripts/game/**` — Cocos-компоненты, представления, контроллеры, диалоги. В представлениях
  (`*View`) нет проверок бизнес-логики: только захват действия игрока и отображение отклика системы
  (см. «View: только захват действия и отображение»).
- Новые сущности кладутся в свой слой, а не «рядом с похожим файлом».

## UI в Cocos: Widget, Layout, Button

Проект — Cocos Creator 2.x (глобальный `cc`, типы в `creator.d.ts`, движок в сборке `docs/cocos2d-js-min.*.js`).
Референс 3.x — проект `muskoffice` (`/Users/dmitry/OJR/DNKO/muskoffice`, Creator 3.8.1, `import { ... } from 'cc'`,
исходники движка 3.8.8: `/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/Resources/resources/3d/engine/cocos/ui/`).
Механика в 2.x и 3.x одна, отличаются только имена API.

| Что | Cocos 2.x (этот проект) | Cocos 3.x (muskoffice) |
| --- | --- | --- |
| Импорт | глобальный `cc` | `import { Button, Widget, Layout } from 'cc'` |
| Объявление | `@property(cc.Button)` | `@property(Button)` |
| Клик из кода | `node.on('click', h, this)` | `node.on(Button.EventType.CLICK, h, this)` |
| Клик из инспектора | `cc.Component.EventHandler` в `button.clickEvents` | `EventHandler` в `button.clickEvents` |
| Пересчёт Widget | `widget.updateAlignment()` | `widget.updateAlignment()` |
| Пересчёт Layout | `layout.updateLayout()` | `layout.updateLayout(force?)` |

### Разметка: Widget и Layout

- `cc.Widget` (2.x) / `Widget` (3.x) — позиция и растяжение **самого узла** относительно `target`
  (по умолчанию родитель; `target` можно переключить на другой узел-ориентир).
  - привязки: `isAlignTop/isAlignBottom/isAlignLeft/isAlignRight/isAlignHorizontalCenter/isAlignVerticalCenter`;
  - отступы: `top/bottom/left/right/horizontalCenter/verticalCenter`;
  - `isAbsoluteTop/…` — отступ в пикселях (`true`) или в долях размера target (2.x/3.x);
  - `alignMode`: `Widget.AlignMode.ONCE / ON_WINDOW_RESIZE / ALWAYS`; по умолчанию `ON_WINDOW_RESIZE`,
    в 3.8 внутреннее значение по умолчанию — тоже `ON_WINDOW_RESIZE`;
  - ручной пересчёт — `widget.updateAlignment()` (нужен после программной смены target/отступов,
    muskoffice: `ManualAlign.updateAlignment` рекурсивно обходит детей после динамической сборки UI).
- `cc.Layout` (2.x) / `Layout` (3.x) — позиции **детей** внутри контейнера.
  - `type`: `Layout.Type.NONE / HORIZONTAL / VERTICAL / GRID` (в 3.x enum называется `LayoutType`,
    но доступен и как `Layout.Type`);
  - `resizeMode`: `Layout.ResizeMode.NONE / CONTAINER / CHILDREN` (3.x — `LayoutResizeMode`/`Layout.ResizeMode`);
  - `cellSize`, `startAxis`, `paddingLeft/Right/Top/Bottom`, `spacingX/Y`,
    `horizontalDirection/verticalDirection`, `affectedByScale`;
  - пересчёт — `layout.updateLayout()`; в 3.x есть `layout.updateLayout(true)` (принудительно, сразу);
  - без явного вызова пересчёт происходит на следующем кадре (`DirectorEvent.AFTER_UPDATE`)
    или при `childrenSiblingOrderChanged`.
- Разделение ответственности: Layout двигает детей, Widget двигает сам узел. Не вешать Widget на ребёнка
  внутри Layout по той же оси — Layout перезапишет его позицию на следующем пересчёте.
- Размер узла (и, значит, зона клика) — это `contentSize` UITransform; Layout/Widget меняют его во время работы,
  поэтому кнопки и хит-зоны не нужно «пересчитывать» руками.

### Button: как реально работает клик

Компонент на узле кнопки: `cc.Button` (2.x) / `Button` (3.x).

- Свойства: `interactable` (по умолчанию `true`), `transition` (`Transition.NONE / COLOR / SPRITE / SCALE`),
  `target` (по умолчанию свой узел), `duration`, `zoomScale`,
  цвета `normalColor/pressedColor/hoverColor/disabledColor`, спрайты `normalSprite/pressedSprite/hoverSprite/disabledSprite`,
  `clickEvents` (`Component.EventHandler[]`).
- Button сам подписывается на события своего узла: `TOUCH_START`, `TOUCH_MOVE`, `TOUCH_END`, `TOUCH_CANCEL`
  (+ `MOUSE_ENTER/MOUSE_LEAVE`; в 3.x ещё XR-события).
- `TOUCH_START` (`_onTouchBegan`): если `interactable === false` или `!enabledInHierarchy` — выход сразу,
  иначе `_pressed = true` и `event.propagationStopped = true`.
- `TOUCH_MOVE` (`_onTouchMove`): только визуал — `hitTest` решает `PRESSED` или `NORMAL`; `_pressed` не сбрасывается.
- `TOUCH_END` (`_onTouchEnded`): если `_pressed` — сначала `clickEvents` (обработчики из инспектора,
  аргументы `(event, customEventData)`), затем `node.emit('click', button)`; и в 2.x, и в 3.x
  аргумент — сам компонент `Button`, координаты клика так не получить.
- `TOUCH_CANCEL` (`_onTouchCancel`): `_pressed = false`, клика нет.
- Следствия, которые ломают UI при невнимательной вёрстке:
  - клик сработает, даже если палец ушёл с кнопки и отпущен вне её (TOUCH_END всё равно приходит на узел);
    для свайпов слушаем `TOUCH_END` на родителе/доске, а не на кнопках;
  - `interactable = false` — это не только «серый вид»: `TOUCH_START` выходит до `propagationStopped`,
    клика нет, касание уходит родителю; чтобы область вообще не пропускала ввод — `cc.BlockInputEvents` (2.x/3.x);
  - Button глушит всплытие своего касания (`propagationStopped = true`), поэтому `TOUCH_*` на родителе
    для этого касания не сработает;
  - хит-зона = размер узла (`_hitTest` по `contentSize`); `Sprite` не обязателен, но размер должен быть > 0.
- Подписка из кода:
  - 2.x: `button.node.on('click', this.onBlastClick, this)`; отписка в `onDestroy` — `off` с **тем же** handler и target.
    `cc.Node.EventType.CLICK` в 2.x не существует, событие строковое;
  - 3.x: `button.node.on(Button.EventType.CLICK, this.onBlastClick, this)` (`ButtonEventType.CLICK = 'click'`);
  - `clickEvents.push(new cc.Component.EventHandler())` / `new EventHandler()` — только когда нужен вызов
    по имени из инспектора; в коде предпочитаем `node.on` (типизировано и легко отписаться).
- Паттерн проекта: View держит `@property(cc.Button)`, подписывается в `onLoad` (или через хелперы
  `DialogView.BindConfirmButton/BindMenuButton`), отписывается в `onDestroy`, состояние кнопки показывает
  через `button.interactable` (в muskoffice это инкапсулирует `ButtonStateComponent.SetState`), а не через
  `node.active`/`enabled`. Само значение флага вычисляет контроллер — см. «View: только захват действия
  и отображение».
- Проверки: `tests/assets.test.ts` требует `cc.Button` на узле и заполненные свойства View
  (`blastButton`, `match3Button`, `playButton`, …); в юнит-тестах вид подменяется объектом
  `{ interactable, node: { on, off } }`.

### View: только захват действия и отображение

- Класс `*View` не решает «можно или нельзя»: в нём нет логических проверок доступности функционала,
  состояния сессии, лимитов, правил режима и прочих условий бизнес-логики. Нет `if` вида
  «режим недоступен», «ходов не осталось», «бустеров нет» — это не дело вида.
- Роль View — ровно две вещи: поймать действие игрока (клик, свайп) и показать отклик системы на него.
  Публичные методы вида (`SetTexts`, `SetModeEnabled`, `SetCount`, `SetResult`) принимают **готовые**
  значения и раскладывают их по виджетам: `label.string`, `button.interactable`, `node.opacity`.
- Решение принимает контроллер (`MainSceneController`, `DialogsController`, `*Controller`): он владеет
  каталогом (`GameModeOptions`), сессией и её состоянием и передаёт виду готовые флаги и тексты.
  View лишь применяет флаг: `SetModeEnabled(mode, enabled)` — не более.
- Пример: `MainMenuDialogView.onMatch3Click` только запускает `GameMode.Match3`; «режим закрыт» отсекает
  `MainSceneController.selectMode` (`GameModeOptions.IsAvailable`), а `DialogsController` заранее гасит
  кнопку через `SetModeEnabled` и собирает подсказку через `TextUtil.BuildModeHint`.
- Хендлеры кнопок — явные методы на каждое действие (`onBlastClick`, `onMatch3Click`), подписка
  `node.on('click', this.onXxxClick, this)` в `onLoad`, отписка в `onDestroy`. Обобщённые таблицы
  биндингов (`bindings`, `_handlers`, `bindModeButtons()`) ради двух кнопок — лишняя абстракция.
- Проверки на `null`/`isValid` у `@property` — это защита от незаполненного префаба, а не логика: они
  допустимы и нужны.
- Проверка соблюдения правила: в `assets/scripts/game/**/*View.ts` не должно быть обращений к правилам
  и каталогам (`GameModeOptions`, `BoosterRules`, `session.State`, лимиты) — только к своим виджетам.

## Правила изменений

- Сначала план и анализ существующих сущностей, затем правки.
- Существующие тесты и контракты не ломать; новые сценарии покрывать тестами.
- После изменения prefab/сцены проверять `tests/assets.test.ts`.
- `GameMode` — только enum; поведение режима собирается в `GameSessionBuilder` (три фазы: основа → части → резолвер).
- `GameSession` — контейнер инструкций (Processor) + жизненный цикл; собирается только через `GameSessionBuilder`, режим после создания не хранится.
