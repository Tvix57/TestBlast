import { ILevelSetup } from './GameLevelBuilder';
import { GameSessionBuilder } from './GameSessionBuilder';

// См. docs/architecture/core/session/match-parts.md#MatchKind
export enum MatchKind {
    Config = 0,
    Endless = 1
}

// См. docs/architecture/core/session/match-parts.md#IMatchParts
export interface IMatchParts {
    Apply(builder: GameSessionBuilder, setup: ILevelSetup): void;
}

// См. docs/architecture/core/session/match-parts.md#match-parts
export class ConfigMatchParts implements IMatchParts {
    public Apply(builder: GameSessionBuilder, setup: ILevelSetup): void {
        const match = setup.Config.match;
        builder
            .addTargetScore(match.targetScore)
            .addTargetMove(match.targetMoves)
            .addTargetTime(match.targetTime)
            .addMoveLimit(match.movesLimit)
            .addTimeLimit(match.timeLimitSeconds);
    }
}

// См. docs/architecture/core/session/match-parts.md#match-parts
export class EndlessMatchParts implements IMatchParts {
    public Apply(builder: GameSessionBuilder): void {
        builder.addTargetScore(0);
    }
}

// См. docs/architecture/core/session/match-parts.md#match-parts
export class MatchParts {
    private static readonly CONFIG: IMatchParts = new ConfigMatchParts();
    private static readonly ENDLESS: IMatchParts = new EndlessMatchParts();

    public static Resolve(kind: MatchKind): IMatchParts {
        return kind === MatchKind.Endless ? MatchParts.ENDLESS : MatchParts.CONFIG;
    }
}
