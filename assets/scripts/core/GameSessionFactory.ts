import { IBoosterConfigFile } from './Config';
import { GameMode } from './GameMode';
import { GameLevelBuilder, ILevelSetup } from './GameLevelBuilder';
import { GameSession } from './GameSession';
import { GameSessionBuilder } from './GameSessionBuilder';
import { IMatchParts, MatchKind, MatchParts } from './MatchParts';
import { SystemTimeSource, ITimeSource } from './TimeSource';

// См. docs/architecture/core/session/assembly.md#game-session-factory
export class GameSessionFactory {
    constructor(
        private _levelBuilder: GameLevelBuilder,
        private _boosterConfig: IBoosterConfigFile,
        private _time: ITimeSource = new SystemTimeSource()
    ) {}

    public Create(
        mode: GameMode,
        level: number,
        fieldVariant: number,
        kind: MatchKind = MatchKind.Config
    ): GameSession {
        const setup = this._levelBuilder.Resolve(level, fieldVariant);
        const parts = MatchParts.Resolve(kind);
        return this.assemble(
            GameSessionBuilder.Create(mode, setup, this._time, this, parts), setup, parts
        );
    }

    public CreateLike(session: GameSession, level: number, fieldVariant: number): GameSession {
        const setup = this._levelBuilder.Resolve(level, fieldVariant);
        const parts = session.MatchParts;
        return this.assemble(
            GameSessionBuilder.CreateLike(session, setup, this._time, this, parts), setup, parts
        );
    }

    private assemble(builder: GameSessionBuilder, setup: ILevelSetup, parts: IMatchParts): GameSession {
        parts.Apply(builder, setup);
        return builder
            .addShuffleLimit(setup.Config.shuffle.maxAttempts)
            .addBoosters(this._boosterConfig)
            .build();
    }
}
