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
import { IMatchParts } from './MatchParts';
import { MatchTimer } from './MatchTimer';
import { MovesCounter } from './MovesCounter';
import { ScoreCounter } from './ScoreCounter';
import { SessionStateMachine } from './state/SessionStateMachine';
import { ITurnHooks } from './turn/ITurnHooks';
import { ITurnOutcome, ITurnResult, ITurnStep } from './turn/TurnResult';
import { ITurnResolver, ITurnResolverFactory } from './turn/TurnResolver';

// См. docs/architecture/core/session/lifecycle.md#IGameInfo
export interface IGameInfo {
    Level: number;
    FieldVariant: number;
    Seed: number;
}

// См. docs/architecture/core/session/lifecycle.md#ILevelInfo
export interface ILevelInfo {
    Level: number;
    FieldVariant: number;
}

// См. docs/architecture/core/session/lifecycle.md#IMatchLimits
export interface IMatchLimits {
    MovesLimit: number;
    TimeLimitSeconds: number;
}

// См. docs/architecture/core/session/lifecycle.md#IGameSessionParts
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
    Config: IGameConfig;
    Factory: IGameSessionBuilder | null;
    MatchParts: IMatchParts;
    ResolverFactory: ITurnResolverFactory;
}

// См. docs/architecture/core/session/lifecycle.md#game-session
export class GameSession implements IGameSessionContext, ITurnHooks {
    private _config: IGameConfig;
    private _rules: BoosterRules;
    private _board: Board;
    private _score: ScoreCounter;
    private _moves: MovesCounter;
    private _timer: MatchTimer;
    private _boosters: BoosterInventory;
    private _resolver: ITurnResolver;
    private _machine: SessionStateMachine = new SessionStateMachine();
    private _result: GameResult = GameResult.None;
    private _level: number;
    private _fieldVariant: number;
    private _seed: number;
    private _targetScore: number;
    private _match: IMatchLimits;
    private _instructions: IGameSessionInstructions;
    private _instructionsFactory: IInstructionsFactory;
    private _builder: IGameSessionBuilder;
    private _matchParts: IMatchParts;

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
        this._builder = parts.Factory;
        this._matchParts = parts.MatchParts;
        this._resolver = parts.ResolverFactory.CreateResolver(this);
    }

    public get Board(): Board {
        return this._board;
    }

    public get Resolver(): ITurnResolver {
        return this._resolver;
    }

    public get Goals(): IWinGoalInstruction[] {
        return this._instructions.Goals;
    }

    public get IsEndless(): boolean {
        return this._instructions.Goals.length === 0 && this._instructions.LoseConditions.length === 0;
    }

    public GetInstructionsFactory(): IInstructionsFactory {
        return this._instructionsFactory;
    }

    public get MatchParts(): IMatchParts {
        return this._matchParts;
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

    public get MatchLimits(): IMatchLimits {
        return this._match;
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
        return this._machine.State;
    }

    public get IsFinished(): boolean {
        return this._machine.IsFinished;
    }

    public get Result(): GameResult {
        return this._result;
    }

    public Start(): void {
        this._machine.TryStart();
        this._result = GameResult.None;
        this._score.Reset();
        this._moves.Configure(this._match.MovesLimit);
        this._timer.Configure(this._match.TimeLimitSeconds);
        this._timer.Start();
        this._boosters.Configure(this._rules.GetBoosters());
        this._board.Clear();
        this._board.Fill();
        this._resolver.EnsureStart();
    }

    public ProgressAfter(result: GameResult): ILevelInfo {
        return result === GameResult.Win
            ? { Level: this.Level + 1, FieldVariant: 0 }
            : { Level: this.Level, FieldVariant: this.FieldVariant + 1 };
    }

    public NextLevel(): GameSession {
        const info = this.ProgressAfter(GameResult.Win);
        return this.requireBuilder().CreateLike(this, info.Level, info.FieldVariant);
    }

    public RestartLevel(): GameSession {
        const info = this.ProgressAfter(GameResult.Lose);
        return this.requireBuilder().CreateLike(this, info.Level, info.FieldVariant);
    }

    public LoadField(fieldVariant: number): GameSession {
        return this.requireBuilder().CreateLike(this, this.Level, fieldVariant);
    }

    public Pause(): void {
        if (!this._machine.TryPause()) {
            return;
        }
        this._timer.Pause();
    }

    public Resume(): void {
        if (!this._machine.TryResume()) {
            return;
        }
        this._timer.Resume();
    }

    public ExpireTimer(): void {
        if (!this._machine.CanAcceptInput || !this._timer.IsExpired) {
            return;
        }
        this._timer.Expire();
        this.CheckEndGame();
    }

    public Interact(intent: IInteraction): ITurnResult {
        if (!this._machine.CanAcceptInput || !this.accepts(intent)) {
            return this.createRejected();
        }
        return this.applyOutcome(this._resolver.Execute(intent));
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

    public TrySelectBooster(type: BoosterType): boolean {
        return !!this._rules.GetBooster(type) && this._boosters.CanSpend(type);
    }

    public Accepts(type: TileInteractionType): boolean {
        return this._instructions.Interactions.indexOf(type) !== -1;
    }

    private accepts(intent: IInteraction): boolean {
        return !!intent && this.Accepts(intent.Type);
    }

    private applyOutcome(outcome: ITurnOutcome): ITurnResult {
        return outcome.Accepted ? this.createAccepted(outcome.Steps) : this.createRejected();
    }

    public ResolveTurnEnd(steps: ITurnStep[]): void {
        if (this.CheckEndGame() !== GameResult.None) {
            return;
        }
        const resolver = this._resolver;
        if (resolver.HasAvailableMove()) {
            return;
        }
        if (!resolver.TryShuffle(steps)) {
            this.finish(GameResult.Lose);
        }
    }

    public CheckEndGame(): GameResult {
        if (this._machine.IsFinished) {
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

    private requireBuilder(): IGameSessionBuilder {
        if (!this._builder) {
            throw new Error('GameSession: не задана фабрика для перехода на новый уровень');
        }
        return this._builder;
    }

    private finish(result: GameResult): GameResult {
        if (!this._machine.TryFinish()) {
            return this._result;
        }
        this._result = result;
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
