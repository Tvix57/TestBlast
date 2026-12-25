# План режима Merge (слияние тайлов)

> Статус: не начат. Чеклист остальных работ — [REFACTOR_PLAN.md](REFACTOR_PLAN.md), правила проекта —
> [AGENTS.md](AGENTS.md). Порядок проверок после каждого этапа:
> `npm run typecheck:assets`, `npm run typecheck:test`, `npm test` (+ `npm run build:web`, если менялись
> сцена/prefab), `grep -R "^export function \|^function " assets/scripts` — пусто.

## 1. Правила режима (решения)

| Вопрос | Решение | Почему так / альтернатива |
| --- | --- | --- |
| Поле | обычное поле проекта (`field-config.json` через `FieldLayout`), палитра `board.colors` | новая форма поля не нужна: правила режима от формы не зависят |
| Уровень тайла | есть у каждого тайла: `Tile.Level`, `1..config.merge.maxLevel`; старт — все уровня 1 | альтернатива «уровень = отдельная матрица на доске» разрывает тайл и его свойство |
| Ход игрока | слияние двух **соседних ортогональных** тайлов одного цвета и одного уровня: свайп с A на B или два клика (A, затем B) | 2048-подобный сдвиг всего ряда потребовал бы нового шага `Slide` и правки `Board`; текущий ввод уже отдаёт пару соседних клеток |
| Куда встаёт результат | в клетку, куда игрок свайпнул/кликнул вторым (`second`): её тайл повышается на 1 | так результат остаётся под пальцем игрока |
| Клетка-источник | получает **новый** тайл уровня 1 сразу в модели (`Board.CreateRandomTile()` + `SetTile`) | гравитации в режиме нет; дырка в середине поля ломает и «нет ходов», и вид (`Refill` рассчитан на падение после `DropTiles`) |
| Гравитация / каскады | нет: `DropTiles`, `ChainFeature`, `Refill` в конвейер режима не входят | одно слияние = один ход, без «осыпаний» |
| Очки | `ScoreCalculator.Calculate(score, { removed: 2, groupSize: 0, hasSuperSpawn: false, perTile: perTile * level })` — тем дороже, чем выше уровень | формула переиспользует общий калькулятор; баланс правится `score.perTile` в конфиге |
| Ход | успешное слияние списывает 1 ход через `MovesFeature.Spend` | единственное место списания сохраняется |
| Отказ | не соседи, разные цвет/уровень, супер-тайл, `Level === maxLevel` → `TurnOutcome.Rejected()`, ход не тратится, вид играет `PlayInvalid` | отказ решает модель (`MergeRules`), а не `GameController` |
| Супер-тайлы | не спавнятся: `SuperTileSpawner.PickType` вызывается только в `BlastFeature`, а его в режиме нет; слиянию супер-тайл недоступен (`IsMatchable === false`) | отдельный флаг «без супер-тайлов» в конфиг не нужен |
| Играбельное поле | есть хотя бы одна пара для слияния (`MergeRules.HasAvailableMerge`); иначе `Shuffle` (перестановка тайлов вместе с уровнями) и добор пары, не удалось за `shuffle.maxAttempts` — поражение (`ITurnHooks.ResolveTurnEnd`) | переиспользуется существующий шаг `Shuffle` и его презентер вида |
| Цель по умолчанию | очки: `match.targetScore` + `match.movesLimit` (части матча уже умеет `GameSessionBuilder`) | отдельная цель нужна только для «собрать тайл N уровня» |
| Цель «собрать тайл N уровня» | опционально, `merge.targetLevel`: новый `MergeLevelGoalInstruction` (`GetProgress` = максимальный уровень на доске) | включается конфигом, по умолчанию выключена |
| Бустеры | работают как в blast: путь бустера идёт своим конвейером (`BlastFeature` → `MovesFeature` → `RefillFeature`) и `GroupSwapRule` | альтернатива «отключить бустеры в merge» — лишняя ветка в `BoosterFeature` |

## 2. Модель

### 2.1. Уровень тайла

`assets/scripts/core/Tile.ts`:

```ts
export class Tile {
    public readonly Id: number;
    public readonly Type: TileType;
    private _level: number;

    constructor(id: number, type: TileType, level: number = 1) {
        this.Id = id;
        this.Type = type;
        this._level = level > 0 ? level : 1;
    }

    public get Level(): number {
        return this._level;
    }

    /** Слияние: тот же тайл (тот же `Id`), уровень выше на 1. */
    public Upgrade(): void {
        this._level++;
    }
}
```

- `Id` и `Type` остаются `readonly`, уровень меняется через `Upgrade()`: вид находит тайл по `Id`
  (`TileStage._byTileId`), а новый объект на клетке цели потребовал бы уничтожать и создавать вид
  на каждом слиянии.
- `Tile.IsMatchable` не трогаем; проверку «можно сливать» даёт `MergeRules`.

`assets/scripts/core/Board.ts`: `CreateTile(type, level = 1)`, `CreateRandomTile(previousType = null, level = 1)`
— уровень 1 по умолчанию, другие режимы не меняются. Новых методов не нужно: `GetTile`, `SetTile`,
`IsPlayable`, `Shuffle`, `GetPlacements` покрывают слияние.

### 2.2. Правила режима: `core/merge/MergeRules.ts`

Один класс — все решения «можно/нельзя» и формула очков режима:

```ts
export class MergeRules {
    public static CanMerge(context: TurnContext, first: ICell, second: ICell): boolean {
        if (!first || !second || Cell.Same(first, second) || !Cell.IsNeighbor(first, second)) {
            return false;
        }
        if (!context.Board.IsPlayable(first.Row, first.Col) || !context.Board.IsPlayable(second.Row, second.Col)) {
            return false;
        }
        const firstTile = context.Board.GetTile(first.Row, first.Col);
        const secondTile = context.Board.GetTile(second.Row, second.Col);
        if (!firstTile || !secondTile || !firstTile.IsMatchable || !secondTile.IsMatchable) {
            return false;
        }
        return firstTile.Type === secondTile.Type
            && firstTile.Level === secondTile.Level
            && firstTile.Level < context.TurnRules.MergeMaxLevel;
    }

    public static HasAvailableMerge(context: TurnContext): boolean {
        // обход всех клеток: для каждой пары соседей справа и снизу — CanMerge
    }

    public static ScoreOf(context: TurnContext, level: number): number {
        return ScoreCalculator.Calculate(context.TurnRules.Score, {
            removed: 2,
            groupSize: 0,
            hasSuperSpawn: false,
            perTile: context.TurnRules.Score.perTile * level
        });
    }
}
```

`Cell.IsNeighbor` — ровно ортогональное соседство (`|Δrow| + |Δcol| === 1`), поэтому диагональные слияния
отсекаются без новой проверки.

Контекст должен знать предел уровня: `ITurnRules` (`core/turn/ITurnRules.ts`) получает
`readonly MergeMaxLevel: number` (`0` — режим не настроен), его заполняет `GameSessionBuilder.buildTurnRules()`
из `config.merge?.maxLevel ?? 0`. Остальные режимы значение игнорируют, их тесты не ломаются.

### 2.3. Конфиг

`assets/scripts/core/Config.d.ts`:

```ts
export interface IMergeConfig {
    /** Предельный уровень тайла: на нём слияние отклоняется. */
    maxLevel: number;
    /** Цель «собрать тайл такого уровня»; не задана — цель по очкам. */
    targetLevel?: number;
}

export interface IGameConfig {
    // …
    merge?: IMergeConfig;
}
```

`assets/resources/config/merge-config.json` (+ `.meta`): копия `game-config.json`, отличия —
`match: { movesLimit: 40, targetScore: 3000 }` (значения подбираются прогоном),
`merge: { maxLevel: 7, targetLevel: 5 }`, `levels` без роста лимитов, палитра 4 цвета (`board.colors` короче —
легче собирать пары).

Вид матча merge не дублирует: части матча уже вынесены в `core/MatchParts.ts`
(`ConfigMatchParts` читает `match` конфига, `EndlessMatchParts` ничего не добавляет), поэтому merge
играется с `MatchKind.Config` поверх своего `merge-config.json`, а бесконечный вариант доступен тем же
`MatchKind.Endless` без нового кода.

`ConfigValidator.ValidateGame` получает приватную проверку секции: `merge` необязательна, но при наличии
`maxLevel` — целое `>= 2`, `targetLevel` (если есть) — целое `1..maxLevel`. Отсутствие секции для
merge-режима ловится в `Root.Initialize` («конфиг режима merge без секции merge»), а не в валидаторе,
который про режимы не знает.


## 3. Инструкции режима и фабрика

- `core/InstructionTypes.ts`: `TileInteractionType.Merge = 'merge'`.
- `core/GameMode.ts`: `Merge = 2` (`Blast = 0`, `Match3 = 1`). Номер `2` освободился: бесконечный
  матч перестал быть режимом и стал видом матча `MatchKind.Endless` в `core/MatchParts.ts`
  (см. [REFACTOR_PLAN.md](REFACTOR_PLAN.md), раздел «Вид матча»). Числа режимов задают только
  нумерацию, на поведение они не влияют.
- `core/gameinstructions/GameInstructions.ts`:
  - `GameInstructions.CreateMerge(): IGameSessionInstructions` →
    `Interactions: [TileInteractionType.Merge, TileInteractionType.UseBooster]`, `Goals/WinConditions/LoseConditions` пустые
    (цель и лимиты дописывают части матча);
  - `MergeInstructionsFactory implements IInstructionsFactory`: `Create()` → `GameInstructions.CreateMerge()`,
    `CreateResolver(parts)` → `new MergeTurnResolver(parts)`;
  - `GameModeFactories.FACTORIES`: `[GameMode.Merge, () => new MergeInstructionsFactory()]`.
- `core/GameSession.ts`: `MergeCells(first: ICell, second: ICell): ITurnResult` — рядом с `SwapCells`,
  ровно та же защита от `null`: `Interact({ Type: TileInteractionType.Merge, Cells: [first, second] })`.
- Клик в merge объявлен не будет: оба клика собирает `GameController` в пару клеток и зовёт `MergeCells`
  (как `clickSwap` в match-3). Это оставляет модели одно намерение — «слияние пары».

## 4. Стратегия хода

### 4.1. «Голова» хода: `core/merge/MergeTurn.ts`

Слияние — один короткий ход без каскадов, поэтому «голова» делает его целиком (как `BoosterFeature`
делает конвейеро-независимые ветки) и переиспользует общие элементы: `TurnContext`, `TurnOutcome`,
`MovesFeature.Spend`, `ScoreCalculator`, `ITurnHooks`:

```ts
export class MergeTurn {
    constructor(private _context: TurnContext) {}

    public Merge(first: ICell, second: ICell): ITurnOutcome {
        if (!MergeRules.CanMerge(this._context, first, second)) {
            return TurnOutcome.Rejected();
        }
        const target = this._context.Board.GetTile(second.Row, second.Col);
        const source = this._context.Board.GetTile(first.Row, first.Col);
        target.Upgrade();
        const spawned = this._context.Board.CreateRandomTile();
        this._context.Board.SetTile(first.Row, first.Col, spawned);
        const points = MergeRules.ScoreOf(this._context, target.Level);
        this._context.Score.Add(points);
        MovesFeature.Spend(this._context, true);
        const steps: ITurnStep[] = [{
            Type: TurnStepType.Merge,
            Source: { Cell: first, Tile: spawned, Previous: source },
            Target: { Cell: second, Tile: target },
            Points: points
        } as IMergeStep];
        this._context.Hooks.ResolveTurnEnd(steps);
        return TurnOutcome.Accepted(steps);
    }
}
```

Отвергнутая альтернатива: расширить `ITurnDraft` полем «пара слияния» и собрать
`TurnPipeline` из `[MergeFeature, MovesFeature]`. Плюс — единый вид конвейера; минус — общий контракт
`ITurnDraft` («клетки, которые снимаются первыми») получает смысл второго режима ради одной фичи,
которая не переиспользует ни `BlastFeature`, ни `ChainFeature`, ни `RefillFeature`. Если слияние
когда-нибудь обрастёт каскадами, `MergeTurn` переезжает в фичу без правки вида шага.

### 4.2. Стратегия: `core/merge/MergeTurnResolver.ts`

```ts
export class MergeTurnResolver extends TurnResolver {
    private _context: TurnContext;
    private _merge: MergeTurn;
    private _booster: BoosterFeature;
    private _shuffle: ShuffleFeature = new ShuffleFeature((context) => MergeRules.HasAvailableMerge(context));

    constructor(parts: ITurnResolverParts) {
        super(parts.Interactions);
        this._context = new TurnContext(parts);
        this._merge = new MergeTurn(this._context);
        this._booster = new BoosterFeature(this._context, TurnPipeline.Default(), new GroupSwapRule(this._context));
        this.Register(TileInteractionType.Merge, (intent) => this._merge.Merge(intent.Cells[0], intent.Cells[1]));
        this.Register(TileInteractionType.UseBooster, (intent) => this._booster.Use(intent.Booster, intent.Cells));
    }

    public TryShuffle(steps: ITurnStep[]): boolean {
        return this._shuffle.TryShuffle(this._context, steps);
    }
    public EnsureStart(): void {
        this._shuffle.EnsureStart(this._context);
    }
    public HasAvailableMove(): boolean {
        return this._shuffle.HasAvailableMove(this._context);
    }
}
```

`ShuffleFeature` принимает контекст параметром (`HasAvailableMove(context)`), поэтому стратегия только
передаёт `this._context` — сигнатуры `ITurnResolver` не меняются.

Бустерный путь берёт `TurnPipeline.Default()` (взрыв → ход → падение/дозаполнение) и `GroupSwapRule`,
как `BlastTurnResolver`: в режиме нет своих правил совпадения, а бустер-область должен снимать клетки
и заполнять поле привычно.

### 4.3. Правка `ShuffleFeature` (общая, трогает blast и match-3)

Сейчас «доступный ход» задаётся флагом `_bySwap: boolean` — третьего режима он не выражает.
Меняем флаг на предикат с дефолтом:

```ts
constructor(private _findMove: (context: TurnContext) => boolean = ShuffleFeature.HasGroupMove) {}

public static HasGroupMove(context: TurnContext): boolean {
    return context.Board.HasAvailableMove(context.MinGroupSize);
}

public static HasSwapMove(context: TurnContext): boolean {
    return context.Board.HasPossibleSwap(context.MinGroupSize);
}
```

- `BlastTurnResolver`: `new ShuffleFeature()` (дефолт) — без правок;
- `Match3TurnResolver`: `new ShuffleFeature(ShuffleFeature.HasSwapMove)`;
- `MergeTurnResolver`: `new ShuffleFeature((context) => MergeRules.HasAvailableMerge(context))`.

Стрелка — значение параметра внутри конструктора стратегии, правило «функции принадлежат классам»
не нарушается. Проверка: `tests/game-shuffle.test.ts` (перебор попыток и шаг `Shuffle`) должен пройти
без изменения ожиданий; если в тесте создавался `new ShuffleFeature(true)`, он переводится на
`ShuffleFeature.HasSwapMove`.

### 4.4. Стартовое поле

`GameSession.Start()` уже делает `Board.Clear()` → `Board.Fill()` → `resolver.EnsureStart()`, поэтому
merge-старт — это `ShuffleFeature.EnsureStart`: если на залитом поле нет пары для слияния, поле
перемешивается (уровни сохраняются) до первой пары. Отдельный `MergeStartBoard` (как `Match3StartBoard`)
не нужен: требования «без готовых групп» в режиме нет.


## 5. Шаг хода и вид

### 5.1. Контракт шага

`core/turn/TurnStepType.ts`: `Merge = 'merge'`.

`core/turn/TurnResult.d.ts`:

```ts
export interface IMergeStep {
    Type: TurnStepType.Merge;
    /** Клетка-источник: в модели уже стоит новый тайл уровня 1. */
    Source: ITilePlacement & { Previous: Tile };
    /** Клетка-цель: тот же тайл (`Id` сохранён), уровень уже повышен. */
    Target: ITilePlacement;
    Points: number;
}

export type ITurnStep = IBlastStep | IDropTilesStep | IRefillStep | IShuffleStep | ISwapStep | IMergeStep;
```

`Previous` нужен, чтобы презентер шага мог уничтожить старый вид источника: в модели объекта-тайла
на клетке источника уже нет.

### 5.2. Презентер шага: `game/controllers/steps/MergeStepPresenter.ts`

1. `scene.Tiles.Get(step.Source.Cell)` (вид старого тайла источника) → `PlayBlast(animation.blast.blastDuration, 0,
   animation.blast.blastScale, animation.blast.blastGrowEasing, animation.blast.blastShrinkEasing)` →
   `scene.Tiles.Destroy(view)`.
2. `scene.Tiles.Get(step.Target.Cell)` → `Refresh()` (кадр и подпись уровня из уже повышенного тайла) →
   `PlaySuperSpawn(animation.blast.superSpawnDuration, animation.blast.superSpawnGrowEasing,
   animation.blast.superSpawnShrinkEasing)` — «пульс» переиспользуется, новых полей в `IAnimationConfig`
   (и в трёх конфигах) не появляется.
3. `scene.Tiles.Spawn(step.Source.Tile, step.Source.Cell, step.Source.Cell.Row)` →
   `PlayAppear(animation.tiles.spawnDuration, 0, animation.board.appearEasing)` — новый тайл источника
   проявляется на месте (падения нет, `spawnFall` не подходит).

Шаги 1 и 2 идут параллельно (`Promise.all`), шаг 3 — после 1, чтобы новый тайл не перекрывался со
старым видом в той же клетке. Проверка поколения (`scene.Generation`) — как в `BlastStepPresenter`.

`StepPresenterRegistry.Default()`: `.Register(TurnStepType.Merge, new MergeStepPresenter())`.

### 5.3. Показ уровня на тайле

Атлас `game_obj` содержит только кадры `block_<color>`, кадров по уровням нет, поэтому уровень
показывается подписью:

- `TileView`: `@property(cc.Label) public levelLabel: cc.Label | null = null` и публичный
  `Refresh(): void` → `this._body.ApplyFrame(this._tile)`;
- `TileBody`: `Bind(node, sprite, atlas, levelLabel = null)`, в `ApplyFrame` после установки кадра —
  `levelLabel.string = tile.Level > 1 ? String(tile.Level) : ''` (нет подписи или тайла — тихо выходим);
- `assets/prefabs/Tile.prefab`: дочерний узел `level` с `cc.Label` в правом нижнем углу, ссылка в
  `TileView.levelLabel` (правится в Cocos);
- `TileUtil.FrameName` не меняется: цвет — это тип тайла, уровень — надпись. Кадры по уровням можно
  добавить позже отдельной правкой `TileUtil` + атласа, модель и шаг от этого не зависят.

## 6. Ввод: `game/GameController.ts`

- `OnSwipe(from, to)`: после проверки бустера добавить ветку раньше обмена —
  `if (this._game.Accepts(TileInteractionType.Merge)) { this.clearPicked(); this.playTurn(this._game.MergeCells(from, to), from); return; }`
  (сейчас при отсутствии `Swap` жест превращается в клик).
- `OnTileClick(cell)`: после ветвей `Click` и `Swap` добавить
  `if (this._game.Accepts(TileInteractionType.Merge)) { this.clickMerge(cell); return; }`,
  где `clickMerge` повторяет `clickSwap`: первый клик выделяет, второй по соседу вызывает `MergeCells`,
  клик по несоседней клетке переносит выделение, по той же — снимает.
- Отказ модели (`Accepted === false`) уже обрабатывает `playTurn` → `_boardView.PlayInvalid(cell)`;
  логики правил в контроллере не появляется.

## 7. UI и конфиг в рантайме

- `game/dialogs/GameModeOptions.ts`: пункт `GameMode.Merge` (`Title: 'СЛИЯНИЕ'`,
  `Description: 'Свайпайте одинаковые тайлы друг на друга — пара сливается в тайл уровнем выше.'`).
- `MainMenuDialogView`: `mergeButton`/`mergeLabel`,
  `SetTexts(hint, blastTitle, match3Title, endlessTitle, mergeTitle)`, ветка в `SetModeEnabled`,
  `onMergeClick` + подписка в `onLoad`/отписка в `onDestroy`. Если аргументов `SetTexts` станет больше
  пяти — перейти на `SetModeTitle(mode, title)`.
- `DialogsController.OpenMainMenuDialog`: пятый текст и `SetModeEnabled(GameMode.Merge, …)`.
- `TextUtil.BuildRules(GameMode.Merge)`: свайп или два клика, «сливаются только одинаковые цвет и уровень»,
  «уровень растёт на 1, на предельном уровне слияние запрещено», «если пар нет — поле перемешивается».
- HUD и финальный диалог: очки и ходы печатаются существующими `HudView.SetScore/SetMoves`,
  `EndDialogView` не меняется; цель по очкам работает как в blast.
- Конфиг в рантайме: `RootComponent.mergeConfigAsset` (`cc.JsonAsset`) + карта конфигов на режим
  (`GameContext` держит один `GameLevelBuilder` — его нужно превратить в карту на режим; см.
  [REFACTOR_PLAN.md](REFACTOR_PLAN.md), раздел «Устройство»). Пока ассета нет —
  `GameContext.SupportsMode(GameMode.Merge) === false`, пункт меню погашен, сессия merge не создаётся.
  `assets/scenes/Game.fire` — ссылка на `merge-config.json` (Cocos).


## 8. Тесты

Новые файлы:

- `tests/merge-rules.test.ts` — `CanMerge` (соседи/диагональ/разные цвет и уровень/супер-тайл/`maxLevel`),
  `HasAvailableMerge` (поле с парой и без), `ScoreOf` (рост по уровню);
- `tests/merge-turn.test.ts` — слияние через `session.Interact`: цель +1 уровень, источник получил новый
  тайл уровня 1, ход списан, очки начислены; отказы ход не тратят; шаг `Merge` в `Steps`;
  `ResolveTurnEnd` перемешивает поле без пар и объявляет поражение, когда перемешивание не помогло;
- `tests/merge-golden.test.ts` — детерминированная последовательность слияний на общем сиде
  (по образцу `golden-session.test.ts`, формат — по образцу `turn-steps-parity.test.ts`);
- `tests/merge-config.test.ts` — `merge-config.json` проходит `ConfigValidator.ValidateGame`,
  `ValidateFields(... config.board.minGroupSize)`, `ValidateBoosters`; битая секция `merge` даёт ошибку;
- `tests/step-presenters/merge-step-presenter.test.ts` — уничтожение вида источника, `Refresh`+`PlaySuperSpawn`
  на цели, `Spawn`+`PlayAppear` нового тайла; отмена по смене `Generation`;
- `tests/game-controller-merge.test.ts` — свайп → `MergeCells`, два клика, перенос выделения,
  отказ → `PlayInvalid` без списания хода.

Правятся существующие:

- `tests/game-mode.test.ts` — `GameMode.Merge` резолвится в `MergeInstructionsFactory`;
- `tests/game-instructions.test.ts` — `CreateMerge` (словарь `[Merge, UseBooster]`, пустые цели);
- `tests/game-session-builder.test.ts` — сборка merge-сессии и `MergeCells`;
- `tests/game-shuffle.test.ts` — предикат вместо флага `_bySwap` (ожидания те же);
- `tests/tile-body.test.ts` — подпись уровня (1 → пусто, 3 → `'3'`, нет подписи → без ошибок);
- `tests/board.test.ts` — `CreateTile`/`CreateRandomTile` с уровнем;
- `tests/board-step-presenters.test.ts` — сквозной проигрыш merge-хода на доске;
- `tests/assets.test.ts` — `TileView.levelLabel` в `Tile.prefab`, кнопка merge в `MainMenuDialog.prefab`,
  `mergeConfigAsset` в сцене.

Обязательные прогоны — из шапки файла; после правок сцены/префабов дополнительно `npm run build:web`.

## 9. Этапы работ (порядок и критерии готовности)

Порядок — от модели к виду: каждый этап оставляет проект собираемым и тестируемым.

1. **Уровень тайла** — `Tile.Level`/`Upgrade`, `Board.CreateTile`/`CreateRandomTile` с уровнем.
   DoD: `board.test.ts`, `turn-pipeline.test.ts`, весь набор зелёный; поведение режимов не изменилось.
2. **Конфиг** — `IMergeConfig` в `Config.d.ts`, `ConfigValidator`, `assets/resources/config/merge-config.json`
   (+ `.meta`), `ITurnRules.MergeMaxLevel` и его заполнение в `GameSessionBuilder`.
   DoD: `merge-config.test.ts`, `config.test.ts`, `game-session-builder.test.ts` зелёные.
3. **Правила и стратегия** — `MergeRules`, `MergeTurn`, `MergeTurnResolver`, предикат в `ShuffleFeature`,
   `MergeInstructionsFactory` + `GameModeFactories`, `GameSession.MergeCells`.
   DoD: `merge-rules.test.ts`, `merge-turn.test.ts`, `game-shuffle.test.ts`, `game-mode.test.ts`,
   `game-instructions.test.ts` зелёные.
4. **Шаг и вид** — `TurnStepType.Merge`, `IMergeStep`, `MergeStepPresenter` + регистрация, `TileView.Refresh`
   и `levelLabel`, `TileBody` с подписью, `Tile.prefab` (Cocos).
   DoD: `merge-step-presenter.test.ts`, `board-step-presenters.test.ts`, `tile-body.test.ts`, `assets.test.ts`.
5. **Ввод** — ветки `OnSwipe`/`OnTileClick`/`clickMerge` в `GameController`.
   DoD: `game-controller-merge.test.ts`, `game-controller.test.ts`, `game-controller-booster.test.ts`.
6. **UI и запуск** — пункт меню, кнопка в `MainMenuDialog.prefab`, правила в `TextUtil`, `mergeConfigAsset`
   в сцене и карте конфигов `GameContext`.
   DoD: `main-menu-dialog-view.test.ts`, `dialogs-controller.test.ts`, `text-util.test.ts`,
   `game-context.test.ts`, `main-scene-controller.test.ts`, `assets.test.ts`, ручной прогон в Cocos.
7. **Гонка правил и баланс** — `merge-golden.test.ts`, подбор `match.movesLimit`/`match.targetScore`/
   `score.perTile` прогоном, `npm run build:web`.
8. **Цель «собрать тайл N уровня» (опционально)** — `MergeLevelGoalInstruction` +
   `GameInstructions.AddMergeLevelGoal`, текст цели в стартовом диалоге и HUD, `merge.targetLevel`
   в конфиге. DoD: `merge-goal.test.ts`, `text-util.test.ts`, `hud-controller.test.ts`.
9. **README** — раздел «Режимы и управление»: четвёртый режим, управление слиянием, `merge-config.json`.

## 10. Риски и открытые вопросы

- **Арт уровней.** Сейчас уровень — подпись под тайлом; если появится арт `block_<color>_lvl<N>`,
  меняется только `TileUtil.FrameName` + `TileBody.ApplyFrame` (fallback на базовый кадр сохраняется).
- **Баланс.** Слияние «2 в 1 с повышением» быстро забивает поле высокими тайлами при 4 цветах: без
  прогона (этап 7) `maxLevel`/`movesLimit` подбирать нельзя.
- **Бустеры в merge.** Путь бустера использует `RefillFeature` (падение + дозаполнение) — после бустера
  поле «осыпается», хотя обычные ходы не осыпаются. Это осознанно (бустер — сторонний эффект), но
  стоит проверить глазами на этапе 6; при неприятии — свой конвейер бустера без `RefillFeature`
  в `MergeTurnResolver`.
- **`Level` в `Tile`.** Меняемый уровень при `readonly` `Id`/`Type` — единственное место, где тайл
  мутируется после создания; альтернатива (новый объект тайла на слиянии) требует пересоздавать вид
  цели. Решение зафиксировано тестом `merge-turn.test.ts` («тот же `Id` у цели»).
- **Порядок с конфигами режимов.** Набор конфигов на режим и `GameContext.SupportsMode` выгодно сделать
  раньше этапа 6 этого плана: тогда merge включается тем же механизмом, без второй правки
  `Root`/`GameContext`.

## 11. Журнал

- 2026-12-03 — имена шага приведены к общей терминологии проекта: `MergeStepPlayer` → `MergeStepPresenter`,
  `StepPlayerRegistry` → `StepPresenterRegistry`, тесты шагов лежат в `tests/step-presenters/`. Код
  режима не менялся, правка только в именах будущих файлов и ссылках плана.

- 2026-12-03 — ссылка на контракт обновлена: `ITurnRules` лежит в `core/turn/ITurnRules.ts` (файл
  переименован по имени единственного объявления, импорты правлены).

- 2026-12-02 — план создан: правила режима (§1), модель с уровнем тайла (§2), инструкции и фабрика (§3),
  ход `MergeTurn` + `MergeTurnResolver` + предикат в `ShuffleFeature` (§4), шаг `Merge` и его игрок,
  подпись уровня на тайле (§5), ввод свайпом и двумя кликами (§6), UI и конфиг в рантайме (§7),
  тесты (§8), этапы работ с критериями готовности (§9), риски (§10). Код не менялся.
