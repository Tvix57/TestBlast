import { Board } from './Board';
import { BoosterInventory } from './BoosterInventory';
import { BoosterRules } from './BoosterRules';
import { IBoosterConfigFile, IGameConfig, IScoreConfig } from './Config';
import { GameMode } from './GameMode';
import { ILevelSetup } from './GameLevelBuilder';
import { GameInstructions, GameModeFactories } from './gameinstructions/GameInstructions';
import { IGameSessionInstructions } from './gameinstructions/GameInstructionInterfaces';
import { IInstructionsFactory } from './gameinstructions/IInstructionsFactory';
import { GameSession, IGameInfo, IGameSessionParts } from './GameSession';
import { MatchTimer } from './MatchTimer';
import { MovesCounter } from './MovesCounter';
import { Random } from './Random';
import { ScoreCounter } from './ScoreCounter';
import { SystemTimeSource, ITimeSource } from './TimeSource';
import { ITurnRules } from './turn/TurnRules';

/** Фабрика, которой GameSession делегирует пересоздание себя на новом уровне/поле. */
export interface IGameSessionBuilder {
    CreateLike(session: GameSession, level: number, fieldVariant: number): GameSession;
}

/**
 * Трёхфазная сборка сессии: основа → части матча → стратегия хода.
 *
 * 1. `Create(mode, setup)` — основа: доска и паспорт матча (обязательны), плюс инструкции
 *    режима — словарь взаимодействий без правил победы/поражения.
 * 2. `addTarget*`/`add*Limit` — части матча. Каждый метод сам дополняет инструкции своим
 *    условием победы или поражения, если оно задано.
 * 3. `build()` — просит у фабрики режима резолвер хода (`CreateResolver`) и возвращает
 *    готовую `GameSession`. Режим дальше не хранится: остаются только инструкции и резолвер.
 *
 * Если не задано ни одной цели и ни одного лимита, матч играется в бесконечном режиме.
 */
export class GameSessionBuilder {
    /** Пустые правила бустеров: бустеры и супер-тайлы просто не появляются. */
    private static readonly EMPTY_BOOSTER_CONFIG: IBoosterConfigFile = {
        version: 0,
        boosters: [],
        superTiles: { spawnRules: [], effects: {} }
    };

    /** Правила счёта по умолчанию: очки не начисляются, пока не задана цель по очкам. */
    private static readonly EMPTY_SCORE_CONFIG: IScoreConfig = {
        perTile: 0,
        groupBonusStartSize: 0,
        groupBonusPerTile: 0,
        superTileBonus: 0
    };

    private _factory: IInstructionsFactory;
    private _instructions: IGameSessionInstructions;
    private _random: Random;
    private _board: Board = null;
    private _config: IGameConfig = null;
    private _info: IGameInfo = { Level: 1, FieldVariant: 0, Seed: 0 };
    private _score: ScoreCounter = new ScoreCounter();
    private _moves: MovesCounter = new MovesCounter();
    private _boosters: BoosterInventory = new BoosterInventory();
    private _rules: BoosterRules = new BoosterRules(GameSessionBuilder.EMPTY_BOOSTER_CONFIG);
    private _scoreConfig: IScoreConfig = { ...GameSessionBuilder.EMPTY_SCORE_CONFIG };
    private _minGroupSize: number = 0;
    private _shuffleAttempts: number = 0;
    private _targetScore: number = 0;
    private _movesLimit: number = 0;
    private _timeLimitSeconds: number = 0;
    private _time: ITimeSource;
    private _built: boolean = false;

    private constructor(factory: IInstructionsFactory, setup: ILevelSetup, time: ITimeSource) {
        this._factory = factory;
        this._instructions = factory.Create();
        this._time = time;
        // Генератор матча: сид из паспорта уровня, общий для доски и спавнера супер-тайлов.
        this._random = new Random();
        this._random.Reset(setup.Seed);
        this._board = new Board(setup.Config.board, this._random);
        this._minGroupSize = setup.Config.board.minGroupSize;
        this._config = setup.Config;
        this._info = { Level: setup.Level, FieldVariant: setup.FieldVariant, Seed: setup.Seed };
    }

    /** Фаза 1: основа сессии — доска, паспорт матча и инструкции механики выбранного режима. */
    public static Create(
        mode: GameMode,
        setup: ILevelSetup,
        time: ITimeSource = new SystemTimeSource()
    ): GameSessionBuilder {
        return new GameSessionBuilder(GameModeFactories.Resolve(mode), setup, time);
    }

    /** Сборка для следующего матча: те же инструкции режима, но новая доска и настройки уровня. */
    public static CreateLike(
        session: GameSession,
        setup: ILevelSetup,
        time: ITimeSource = new SystemTimeSource()
    ): GameSessionBuilder {
        return new GameSessionBuilder(session.GetInstructionsFactory(), setup, time);
    }

    /** Цель победы: набрать очки. Добавляется, только если значение задано (> 0). */
    public addTargetScore(targetScore: number): this {
        this._targetScore = Math.max(0, targetScore || 0);
        if (this._config) {
            this._scoreConfig = { ...this._config.score };
        }
        if (targetScore > 0) {
            GameInstructions.SetScoreGoal(this._instructions, targetScore);
        }
        return this;
    }

    /** Цель победы: продержаться N ходов. Добавляется, только если значение задано (> 0). */
    public addTargetMove(targetMoves: number): this {
        if (targetMoves > 0) {
            GameInstructions.AddMovesGoal(this._instructions, targetMoves);
        }
        return this;
    }

    /** Цель победы: продержаться N секунд. Добавляется, только если значение задано (> 0). */
    public addTargetTime(targetTime: number): this {
        if (targetTime > 0) {
            GameInstructions.AddTimeGoal(this._instructions, targetTime);
            if (this._timeLimitSeconds <= 0) {
                this._timeLimitSeconds = targetTime;
            }
        }
        return this;
    }

    /** Лимит ходов: при заданном значении добавляет поражение по исчерпанию ходов. */
    public addMoveLimit(movesLimit: number): this {
        this._movesLimit = Math.max(0, movesLimit || 0);
        if (this._movesLimit > 0) {
            GameInstructions.AddMovesLoseCondition(this._instructions);
        }
        return this;
    }

    /** Лимит времени: при заданном значении добавляет поражение по истечении времени. */
    public addTimeLimit(limitSeconds: number): this {
        this._timeLimitSeconds = Math.max(0, limitSeconds || 0);
        if (this._timeLimitSeconds > 0) {
            GameInstructions.AddTimeLoseCondition(this._instructions);
        }
        return this;
    }

    /** Число попыток перемешивания, когда доступных ходов нет. */
    public addShuffleLimit(maxAttempts: number): this {
        this._shuffleAttempts = Math.max(0, maxAttempts || 0);
        return this;
    }

    /** Правила бустеров и супер-тайлов; инвентарь наполняется на старте матча. */
    public addBoosters(config: IBoosterConfigFile): this {
        this._rules = new BoosterRules(config);
        return this;
    }

    /** Фаза 3: стратегия хода от фабрики режима и готовая сессия. */
    public build(): GameSession {
        if (this._built) {
            throw new Error('GameSessionBuilder: build уже вызван');
        }
        this._built = true;

        // Таймер создаётся один раз — из финального лимита и источника времени сборки.
        const timer = new MatchTimer(this._timeLimitSeconds, this._time);
        const parts: IGameSessionParts = {
            Board: this._board,
            Score: this._score,
            Moves: this._moves,
            Timer: timer,
            Boosters: this._boosters,
            Rules: this._rules,
            Instructions: this._instructions,
            InstructionsFactory: this._factory,
            Info: this._info,
            TargetScore: this._targetScore,
            Match: {
                MovesLimit: this._movesLimit,
                TimeLimitSeconds: this._timeLimitSeconds
            },
            Config: this._config
        };
        const session = new GameSession(parts);
        session.AttachResolver(this._factory.CreateResolver({
            Board: this._board,
            TurnRules: this.buildTurnRules(),
            Rules: this._rules,
            Score: this._score,
            Moves: this._moves,
            Boosters: this._boosters,
            Hooks: session,
            Random: this._random
        }));
        return session;
    }

    private buildTurnRules(): ITurnRules {
        return {
            Score: this._scoreConfig,
            MinGroupSize: this._minGroupSize,
            ShuffleAttempts: this._shuffleAttempts
        };
    }
}

