import { IScoreConfig } from '../Config';

export interface ITurnRules {
    readonly Score: IScoreConfig;
    readonly MinGroupSize: number;
    readonly ShuffleAttempts: number;
}
