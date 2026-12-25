import { IBoosterConfigFile, IGameConfig } from './Config';
import { IFieldLayout } from './FieldLayout';
import { GameMode } from './GameMode';
import { GameSession } from './GameSession';
import { GameSessionFactory } from './GameSessionFactory';
import { GameLevelBuilder } from './GameLevelBuilder';
import { MatchKind } from './MatchParts';
import { ITimeSource } from './TimeSource';

// См. docs/architecture/core/session/context-and-levels.md#game-context
export class GameContext {
    private _levelBuilder: GameLevelBuilder;
    private _sessionFactory: GameSessionFactory;
    private _session: GameSession = null;

    constructor(
        config: IGameConfig,
        boosterConfig: IBoosterConfigFile,
        fields?: IFieldLayout[],
        baseSeed?: number,
        time?: ITimeSource
    ) {
        this._levelBuilder = new GameLevelBuilder(config, baseSeed, fields);
        this._sessionFactory = new GameSessionFactory(this._levelBuilder, boosterConfig, time);
    }

    public get Session(): GameSession {
        return this._session;
    }

    public get HasSession(): boolean {
        return this._session !== null;
    }

    public get LevelBuilder(): GameLevelBuilder {
        return this._levelBuilder;
    }

    public get FieldCount(): number {
        return this._levelBuilder.FieldCount;
    }

    public CreateSession(
        mode: GameMode,
        level: number = 1,
        fieldVariant: number = 0,
        kind: MatchKind = MatchKind.Config
    ): GameSession {
        this._session = this._sessionFactory.Create(mode, Math.max(1, level), fieldVariant, kind);
        return this._session;
    }

    public ReplaceSession(session: GameSession): void {
        this._session = session;
    }

    public ClearSession(): void {
        this._session = null;
    }
}
