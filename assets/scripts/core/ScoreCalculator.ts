import { IScoreConfig } from './Config';

// См. docs/architecture/core/counters.md#IScoreParams
export interface IScoreParams {
    removed: number;
    groupSize: number;
    hasSuperSpawn: boolean;
    perTile?: number;
}

// См. docs/architecture/core/counters.md#score-calculator
export class ScoreCalculator {
    public static Calculate(config: IScoreConfig, params: IScoreParams): number {
        const perTile = params.perTile === undefined ? config.perTile : params.perTile;
        let points = params.removed * perTile;
        if (params.groupSize >= config.groupBonusStartSize) {
            points += (params.groupSize - config.groupBonusStartSize + 1) * config.groupBonusPerTile;
        }
        if (params.hasSuperSpawn) {
            points += config.superTileBonus;
        }
        return points;
    }
}
