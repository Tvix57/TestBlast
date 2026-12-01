import { Board } from './Board';
import { BoosterInventory } from './BoosterInventory';
import { BoosterRules, BoosterType } from './BoosterRules';
import { ICell } from './Cell';
import { IGameConfig } from './Config';
import {
    IGameSessionContext, IGameSessionInstructions, IWinGoalInstruction
} from './gameinstructions/GameInstructionInterfaces';
import { GameInstructions } from './gameinstructions/GameInstructions';
import { IInstructionsFactory } from './gameinstructions/IInstructionsFactory';
import { GameResult, GameState } from './GameResult';
import { IGameSessionBuilder } from './GameSessionBuilder';
import { IInteraction, TileInteractionType } from './InstructionTypes';
import { MatchTimer } from './MatchTimer';
import { MovesCounter } from './MovesCounter';
import { ScoreCounter } from './ScoreCounter';
import { ITurnHooks } from './turn/TurnHooks';
import { ITurnOutcome, ITurnResult, ITurnStep } from './turn/TurnResult';
import { ITurnResolver } from './turn/TurnResolver';

export interface IGameInfo {
    Level: number;
    FieldVariant: number;
    Seed: number;
}

/** Параметры следующего матча: сид по ним заново считает `GameLevelBuilder`. */
export interface ILevelInfo {
    Level: number;
    FieldVariant: number;
}

/** Лимиты матча, которые сессия применяет при `Start`. */
export interface IMatchLimits {
    MovesLimit: number;
    TimeLimitSeconds: number;
}

/** Готовые части сессии: их собирает `GameSessionBuilder` до третьей фазы. */
export interface IGameSessionParts {
    Board: Board;
    Score: ScoreCounter;
    Moves: MovesCounter;
    Timer: MatchTimer;
    Boosters: BoosterInventory;
    Rules: BoosterRules;
    Instructions: IGameSessionInstructions;
    InstructionsFactory: IInstructionsFactory;
    Info: IGameInfo;
    TargetScore: number;
    Match: IMatchLimits;
    /** Конфиг уровня: данные для видов и UI, логика сессии его не читает. */
    Config: IGameConfig;
}

export class GameSession implements IGameSessionContext, ITurnHooks {
    private _config: IGameConfig;
    private _rules: BoosterRules;
    private _board: Board;
    private _score: ScoreCounter;
    private _moves: MovesCounter;
    private _timer: MatchTimer;
    private _boosters: BoosterInventory;
    private _resolver: ITurnResolver = null;
    private _state: GameState = GameState.Waiting;
    private _result: GameResult = GameResult.None;
    private _paused: boolean = false;
    private _level: number;
    private _fieldVariant: number;
    private _seed: number;
    private _targetScore: number;
    private _match: IMatchLimits;
    private _instructions: IGameSessionInstructions;
    private _instructionsFactory: IInstructionsFactory;
    private _builder: IGameSessionBuilder = null;

    constructor(parts: IGameSessionParts) {
        this._config = parts.Config;
        this._rules = parts.Rules;
        this._board = parts.Board;
        this._score = parts.Score;
        this._moves = parts.Moves;
        this._timer = parts.Timer;
        this._boosters = parts.Boosters;
        this._level = parts.Info.Level;
        this._fieldVariant = parts.Info.FieldVariant;
        this._seed = parts.Info.Seed;
        this._targetScore = parts.TargetScore;
        this._match = parts.Match;
        this._instructions = GameInstructions.Clone(parts.Instructions);
        this._instructionsFactory = parts.InstructionsFactory;
    }

    /** Фаза 3 сборки: стратегию хода создаёт фабрика режима, когда все части сессии на месте. */
    public AttachResolver(resolver: ITurnResolver): void {
        this._resolver = resolver;
    }

    public get Board(): Board {
        return this._board;
    }

    public get Resolver(): ITurnResolver {
        return this.requireResolver();
    }

    public get Goals(): IWinGoalInstruction[] {
        return this._instructions.Goals;
    }

    public GetInstructionsFactory(): IInstructionsFactory {
        return this._instructionsFactory;
    }

    public SetBuilder(builder: IGameSessionBuilder): void {
        this._builder = builder;
    }

    public get Score(): ScoreCounter {
        return this._score;
    }

    public get Moves(): MovesCounter {
        return this._moves;
    }

    public get Timer(): MatchTimer {
        return this._timer;
    }

    public get Config(): IGameConfig {
        return this._config;
    }

    public get Boosters(): BoosterInventory {
        return this._boosters;
    }

    public get Rules(): BoosterRules {
        return this._rules;
    }

    public get TargetScore(): number {
        return this._targetScore;
    }

    public get Level(): number {
        return this._level;
    }

    public get FieldVariant(): number {
        return this._fieldVariant;
    }

    public get Seed(): number {
        return this._seed;
    }

    public get State(): GameState {
        return this._state;
    }

    public get IsFinished(): boolean {
        return this._state === GameState.Finished;
    }

    public get Result(): GameResult {
        return this._result;
    }

    public Start(): void {
        this._state = GameState.Playing;
        this._result = GameResult.None;
        this._paused = false;
        this._score.Reset();
        this._moves.Configure(this._match.MovesLimit);
        this._timer.Configure(this._match.TimeLimitSeconds);
        this._timer.Start();
        this._boosters.Configure(this._rules.GetBoosters());
        this._board.Clear();
        this._board.Fill();
        this.requireResolver().EnsureStart();
    }

    /**
     * Политика перехода к следующему матчу: победа открывает следующий уровень,
     * любой другой исход — следующий вариант поля на том же уровне.
     */
    public ProgressAfter(result: GameResult): ILevelInfo {
        return result === GameResult.Win
            ? { Level: this.Level + 1, FieldVariant: 0 }
            : { Level: this.Level, FieldVariant: this.FieldVariant + 1 };
    }

    /** Следующий уровень: те же инструкции, новый конфиг уровня. */
    public NextLevel(): GameSession {
        const info = this.ProgressAfter(GameResult.Win);
        return this.requireBuilder().CreateLike(this, info.Level, info.FieldVariant);
    }

    /** Текущий уровень заново, но с другим вариантом поля. */
    public RestartLevel(): GameSession {
        const info = this.ProgressAfter(GameResult.Lose);
        return this.requireBuilder().CreateLike(this, info.Level, info.FieldVariant);
    }

    public LoadField(fieldVariant: number): GameSession {
        return this.requireBuilder().CreateLike(this, this.Level, fieldVariant);
    }

    public Pause(): void {
        if (this._state !== GameState.Playing || this._paused) {
            return;
        }
        this._paused = true;
        this._timer.Pause();
    }

    public Resume(): void {
        if (!this._paused) {
            return;
        }
        this._paused = false;
        if (this._state === GameState.Playing) {
            this._timer.Resume();
        }
    }

    public ExpireTimer(): void {
        if (!this.canPlay() || !this._timer.IsExpired) {
            return;
        }
        this._timer.Expire();
        this.CheckEndGame();
    }

    /**
     * Единственный вход взаимодействий: проверяет жизненный цикл и словарь режима,
     * затем отдаёт намерение стратегии хода.
     */
    public Interact(intent: IInteraction): ITurnResult {
        if (!this.canPlay() || !this.accepts(intent)) {
            return this.createRejected();
        }
        return this.applyOutcome(this.requireResolver().Execute(intent));
    }

    public ClickCell(row: number, col: number): ITurnResult {
        const cell = this._board.GetCell(row, col);
        return cell
            ? this.Interact({ Type: TileInteractionType.Click, Cells: [cell] })
            : this.createRejected();
    }

    public SwapCells(first: ICell, second: ICell): ITurnResult {
        return first && second
            ? this.Interact({ Type: TileInteractionType.Swap, Cells: [first, second] })
            : this.createRejected();
    }

    public UseBooster(type: BoosterType, cells: ICell[]): ITurnResult {
        return this.Interact({ Type: TileInteractionType.UseBooster, Cells: cells || [], Booster: type });
    }

    private canPlay(): boolean {
        return this._state === GameState.Playing && !this._paused;
    }

    /** Режим принимает действие, только если его тип объявлен в словаре инструкций. */
    private accepts(intent: IInteraction): boolean {
        return !!intent && this._instructions.Interactions.indexOf(intent.Type) !== -1;
    }

    private applyOutcome(outcome: ITurnOutcome): ITurnResult {
        return outcome.Accepted ? this.createAccepted(outcome.Steps) : this.createRejected();
    }

    /** Проверка итога хода: победа/поражение и перемешивание, если ходов нет. */
    public ResolveTurnEnd(steps: ITurnStep[]): void {
        if (this.CheckEndGame() !== GameResult.None) {
            return;
        }
        const resolver = this.requireResolver();
        if (resolver.HasAvailableMove()) {
            return;
        }
        if (!resolver.TryShuffle(steps)) {
            this.finish(GameResult.Lose);
        }
    }

    /** Проверка победы/поражения: `GameResult.None` — матч продолжается. */
    public CheckEndGame(): GameResult {
        if (this._state === GameState.Finished) {
            return this._result;
        }
        if (this._instructions.WinConditions.some((condition) => condition.IsSatisfied(this))) {
            return this.finish(GameResult.Win);
        }
        if (this._instructions.LoseConditions.some((condition) => condition.IsSatisfied(this))) {
            return this.finish(GameResult.Lose);
        }
        return GameResult.None;
    }

    private requireResolver(): ITurnResolver {
        if (!this._resolver) {
            throw new Error('GameSession: не задан резолвер хода (Build не завершён)');
        }
        return this._resolver;
    }

    private requireBuilder(): IGameSessionBuilder {
        if (!this._builder) {
            throw new Error('GameSession: не задана фабрика для перехода на новый уровень');
        }
        return this._builder;
    }

    private finish(result: GameResult): GameResult {
        if (this._state === GameState.Finished) {
            return this._result;
        }
        this._state = GameState.Finished;
        this._result = result;
        this._paused = false;
        this._timer.Pause();
        return result;
    }

    private createResult(steps: ITurnStep[], accepted: boolean): ITurnResult {
        return {
            Steps: steps,
            Accepted: accepted,
            Score: this._score.Get(),
            MovesLeft: this._moves.Left,
            TimeLeft: this._timer.Remaining,
            Result: this._result
        };
    }

    private createAccepted(steps: ITurnStep[]): ITurnResult {
        return this.createResult(steps, true);
    }

    private createRejected(): ITurnResult {
        return this.createResult([], false);
    }
}
