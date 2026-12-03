import { ILevelSetup } from './GameLevelBuilder';
import { GameSessionBuilder } from './GameSessionBuilder';

/**
 * Вид матча: откуда берутся цели и условия поражения.
 * `Config` — правила из секции `match` конфига уровня; `Endless` — без целей и лимитов.
 */
export enum MatchKind {
    Config = 0,
    Endless = 1
}

/** Части матча: фабрика накладывает их на сборщик до того, как он отдаст резолвер хода. */
export interface IMatchParts {
    Apply(builder: GameSessionBuilder, setup: ILevelSetup): void;
}

/** Правила матча из конфига уровня: всё, что лежит в секции `match`. */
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

/**
 * Бесконечный матч: цели и условия поражения не добавляются, поэтому `CheckEndGame`
 * всегда возвращает `None`. Правила счёта берутся из конфига: очки копятся, цели по ним нет.
 */
export class EndlessMatchParts implements IMatchParts {
    public Apply(builder: GameSessionBuilder): void {
        // Нулевая цель включает правила счёта, но не добавляет условие победы.
        builder.addTargetScore(0);
    }
}

/** Каталог поведения по виду матча: одна точка выбора частей для фабрики и контекста. */
export class MatchParts {
    private static readonly CONFIG: IMatchParts = new ConfigMatchParts();
    private static readonly ENDLESS: IMatchParts = new EndlessMatchParts();

    public static Resolve(kind: MatchKind): IMatchParts {
        return kind === MatchKind.Endless ? MatchParts.ENDLESS : MatchParts.CONFIG;
    }
}
