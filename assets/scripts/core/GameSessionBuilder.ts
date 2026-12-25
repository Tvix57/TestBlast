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
import { IMatchParts, MatchKind, MatchParts } from './MatchParts';
import { MatchTimer } from './MatchTimer';
import { MovesCounter } from './MovesCounter';
import { Random } from './Random';
import { ScoreCounter } from './ScoreCounter';
import { SystemTimeSource, ITimeSource } from './TimeSource';
import { ITurnHooks } from './turn/ITurnHooks';
import { ITurnResolver, ITurnResolverFactory, ITurnResolverSetupParts } from './turn/TurnResolver';
import { ITurnRules } from './turn/ITurnRules';

// См. docs/architecture/core/session/assembly.md#IGameSessionBuilder
export interface IGameSessionBuilder {
    CreateLike(session: GameSession, level: number, fieldVariant: number): GameSession;
}

// См. docs/architecture/core/session/assembly.md#game-session-builder
export class GameSessionBuilder {
    private static readonly EMPTY_BOOSTER_CONFIG: IBoosterConfigFile = {
        version: 0,
        boosters: [],
        superTiles: { spawnRules: [], effects: {} }
    };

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
    private _nextFactory: IGameSessionBuilder;
    private _matchParts: IMatchParts;
    private _built: boolean = false;

    private constructor(
        factory: IInstructionsFactory,
        setup: ILevelSetup,
        time: ITimeSource,
        nextFactory: IGameSessionBuilder,
        matchParts: IMatchParts
    ) {
        this._factory = factory;
        this._instructions = factory.Create();
        this._time = time;
        this._nextFactory = nextFactory;
        this._matchParts = matchParts;
        this._random = new Random();
        this._random.Reset(setup.Seed);
        this._board = new Board(setup.Config.board, this._random);
        this._minGroupSize = setup.Config.board.minGroupSize;
        this._config = setup.Config;
        this._info = { Level: setup.Level, FieldVariant: setup.FieldVariant, Seed: setup.Seed };
    }

    public static Create(
        mode: GameMode,
        setup: ILevelSetup,
        time: ITimeSource = new SystemTimeSource(),
        nextFactory: IGameSessionBuilder = null,
        matchParts: IMatchParts = MatchParts.Resolve(MatchKind.Config)
    ): GameSessionBuilder {
        return new GameSessionBuilder(GameModeFactories.Resolve(mode), setup, time, nextFactory, matchParts);
    }

    public static CreateLike(
        session: GameSession,
        setup: ILevelSetup,
        time: ITimeSource = new SystemTimeSource(),
        nextFactory: IGameSessionBuilder = null,
        matchParts: IMatchParts = session.MatchParts
    ): GameSessionBuilder {
        return new GameSessionBuilder(
            session.GetInstructionsFactory(), setup, time, nextFactory, matchParts
        );
    }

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

    public addTargetMove(targetMoves: number): this {
        if (targetMoves > 0) {
            GameInstructions.AddMovesGoal(this._instructions, targetMoves);
        }
        return this;
    }

    public addTargetTime(targetTime: number): this {
        if (targetTime > 0) {
            GameInstructions.AddTimeGoal(this._instructions, targetTime);
            if (this._timeLimitSeconds <= 0) {
                this._timeLimitSeconds = targetTime;
            }
        }
        return this;
    }

    public addMoveLimit(movesLimit: number): this {
        this._movesLimit = Math.max(0, movesLimit || 0);
        if (this._movesLimit > 0) {
            GameInstructions.AddMovesLoseCondition(this._instructions);
        }
        return this;
    }

    public addTimeLimit(limitSeconds: number): this {
        this._timeLimitSeconds = Math.max(0, limitSeconds || 0);
        if (this._timeLimitSeconds > 0) {
            GameInstructions.AddTimeLoseCondition(this._instructions);
        }
        return this;
    }

    public addShuffleLimit(maxAttempts: number): this {
        this._shuffleAttempts = Math.max(0, maxAttempts || 0);
        return this;
    }

    public addBoosters(config: IBoosterConfigFile): this {
        this._rules = new BoosterRules(config);
        return this;
    }

    public build(): GameSession {
        if (this._built) {
            throw new Error('GameSessionBuilder: build уже вызван');
        }
        this._built = true;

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
            Config: this._config,
            Factory: this._nextFactory,
            MatchParts: this._matchParts,
            ResolverFactory: new TurnResolverFactory(this._factory, {
                Board: this._board,
                TurnRules: this.buildTurnRules(),
                Rules: this._rules,
                Score: this._score,
                Moves: this._moves,
                Boosters: this._boosters,
                Random: this._random,
                Interactions: this._instructions.Interactions
            })
        };
        return new GameSession(parts);
    }

    private buildTurnRules(): ITurnRules {
        return {
            Score: this._scoreConfig,
            MinGroupSize: this._minGroupSize,
            ShuffleAttempts: this._shuffleAttempts
        };
    }
}

// См. docs/architecture/core/session/assembly.md#turn-resolver-factory
class TurnResolverFactory implements ITurnResolverFactory {
    constructor(
        private _factory: IInstructionsFactory,
        private _setupParts: ITurnResolverSetupParts
    ) {}

    public CreateResolver(hooks: ITurnHooks): ITurnResolver {
        return this._factory.CreateResolver({ ...this._setupParts, Hooks: hooks });
    }
}

