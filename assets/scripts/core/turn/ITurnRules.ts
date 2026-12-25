import { IScoreConfig } from '../Config';

// См. docs/architecture/core/turn/contracts.md#ITurnRules
export interface ITurnRules {
    readonly Score: IScoreConfig;
    readonly MinGroupSize: number;
    readonly ShuffleAttempts: number;
}
