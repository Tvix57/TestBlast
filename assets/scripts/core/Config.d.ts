import { BoosterTargeting, BoosterType } from './BoosterTypes';
import { CeilType } from './Cell';
import { SpawnShape } from './SpawnShape';
import { TileType } from './Tile';

// См. docs/architecture/core/config.md#IFieldDimensions
export interface IFieldDimensions {
    rows: number;
    columns: number;
}

// См. docs/architecture/core/config.md#IBoardConfig
export interface IBoardConfig extends IFieldDimensions {
    cellGapRatio: number;
    minGroupSize: number;
    repeatChance: number;
    colors: TileType[];
    cells?: CeilType[][] | null;
}

// См. docs/architecture/core/config.md#IFieldConfig
export interface IFieldConfig extends IFieldDimensions {
    version: number;
    custom: boolean;
    board?: number[][];
}

// См. docs/architecture/core/config.md#IFieldConfigFile
export type IFieldConfigFile = IFieldConfig[];

// См. docs/architecture/core/config.md#IMatchConfig
export interface IMatchConfig {
    targetTime?: number;
    targetScore?: number;
    targetMoves?: number;
    timeLimitSeconds?: number;
    movesLimit?: number;
}

// См. docs/architecture/core/config.md#IScoreConfig
export interface IScoreConfig {
    perTile: number;
    groupBonusStartSize: number;
    groupBonusPerTile: number;
    superTileBonus: number;
}

// См. docs/architecture/core/config.md#IShuffleConfig
export interface IShuffleConfig {
    maxAttempts: number;
}

// См. docs/architecture/core/config.md#IRandomConfig
export interface IRandomConfig {
    baseSeed: number;
}

// См. docs/architecture/core/config.md#ILevelsConfig
export interface ILevelsConfig {
    colorsStart: number;
    colorsPerLevel: number;
    colorsMax: number;
    targetScorePerLevel: number;
    movesPerLevel: number;
    movesLimitMin: number;
    timePerLevel: number;
    timeLimitMinSeconds: number;
}

// См. docs/architecture/core/config.md#ITilesAnimationConfig
export interface ITilesAnimationConfig {
    swapDuration: number;
    swapEasing: string;
    fallDuration: number;
    fallEasing: string;
    spawnDuration: number;
    spawnEasing: string;
    shuffleDuration: number;
    shuffleEasing: string;
}

// См. docs/architecture/core/config.md#IBlastAnimationConfig
export interface IBlastAnimationConfig {
    blastDuration: number;
    blastScale: number;
    blastStagger: number;
    blastChainDelay: number;
    blastGrowEasing: string;
    blastShrinkEasing: string;
    superSpawnDuration: number;
    superSpawnGrowEasing: string;
    superSpawnShrinkEasing: string;
}

// См. docs/architecture/core/config.md#IBoardAnimationConfig
export interface IBoardAnimationConfig {
    appearDuration: number;
    appearStagger: number;
    appearEasing: string;
    invalidShakeDuration: number;
    invalidShakeOffset: number;
}

// См. docs/architecture/core/config.md#IHudAnimationConfig
export interface IHudAnimationConfig {
    tickSeconds: number;
    scoreGainDuration: number;
    scoreGainRise: number;
    scoreGainFontSize: number;
}

// См. docs/architecture/core/config.md#IDialogAnimationConfig
export interface IDialogAnimationConfig {
    maskFade: number;
    openDuration: number;
    openEasing: string;
    closeDuration: number;
    closeEasing: string;
}

// См. docs/architecture/core/config.md#IAnimationConfig
export interface IAnimationConfig {
    tiles: ITilesAnimationConfig;
    blast: IBlastAnimationConfig;
    board: IBoardAnimationConfig;
    hud: IHudAnimationConfig;
    dialogs: IDialogAnimationConfig;
}

// См. docs/architecture/core/config.md#IGameConfig
export interface IGameConfig {
    version: number;
    board: IBoardConfig;
    match: IMatchConfig;
    score: IScoreConfig;
    shuffle: IShuffleConfig;
    random: IRandomConfig;
    levels: ILevelsConfig;
    animation: IAnimationConfig;
}

// См. docs/architecture/core/config.md#IEffectConfig
export interface IEffectConfig {
    shape: string;
    radius: number;
    scorePerTile: number;
}

// См. docs/architecture/core/config.md#IBoosterConfig
export interface IBoosterConfig {
    type: BoosterType;
    targeting: BoosterTargeting;
    charges: number;
    usesMove: boolean;
    effect?: IEffectConfig;
}

// См. docs/architecture/core/config.md#ISuperTileRule
export interface ISuperTileRule {
    minGroupSize: number;
    shape?: SpawnShape;
    types: TileType[];
}

// См. docs/architecture/core/config.md#ISuperTilesConfig
export interface ISuperTilesConfig {
    spawnRules: ISuperTileRule[];
    effects: { [type: string]: IEffectConfig };
}

// См. docs/architecture/core/config.md#IBoosterConfigFile
export interface IBoosterConfigFile {
    version: number;
    boosters: IBoosterConfig[];
    superTiles: ISuperTilesConfig;
}
