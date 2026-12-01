import { IBoosterConfigFile } from './Config';
import { GameMode } from './GameMode';
import { GameLevelBuilder, ILevelSetup } from './GameLevelBuilder';
import { GameSession } from './GameSession';
import { GameSessionBuilder } from './GameSessionBuilder';
import { SystemTimeSource, ITimeSource } from './TimeSource';

export class GameSessionFactory {
    constructor(
        private _levelBuilder: GameLevelBuilder,
        private _boosterConfig: IBoosterConfigFile,
        private _time: ITimeSource = new SystemTimeSource()
    ) {}

    public Create(mode: GameMode, level: number, fieldVariant: number): GameSession {
        const setup = this._levelBuilder.Resolve(level, fieldVariant);
        return this.assemble(GameSessionBuilder.Create(mode, setup, this._time), setup);
    }

    public CreateLike(session: GameSession, level: number, fieldVariant: number): GameSession {
        const setup = this._levelBuilder.Resolve(level, fieldVariant);
        return this.assemble(GameSessionBuilder.CreateLike(session, setup, this._time), setup);
    }

    private assemble(builder: GameSessionBuilder, setup: ILevelSetup): GameSession {
        const session = builder
            .addTargetScore(setup.Config.match.targetScore)
            .addTargetMove(setup.Config.match.targetMoves)
            .addTargetTime(setup.Config.match.targetTime)
            .addMoveLimit(setup.Config.match.movesLimit)
            .addTimeLimit(setup.Config.match.timeLimitSeconds)
            .addShuffleLimit(setup.Config.shuffle.maxAttempts)
            .addBoosters(this._boosterConfig)
            .build();
        session.SetBuilder(this);
        return session;
    }
}
