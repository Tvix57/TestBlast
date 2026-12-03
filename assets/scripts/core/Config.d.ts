import { BoosterTargeting, BoosterType } from './BoosterTypes';
import { CeilType } from './Cell';
import { SpawnShape } from './SpawnShape';
import { TileType } from './Tile';

export interface IFieldDimensions {
    rows: number;
    columns: number;
}

export interface IBoardConfig extends IFieldDimensions {
    cellGapRatio: number;
    minGroupSize: number;
    repeatChance: number;
    colors: TileType[];
    cells?: CeilType[][] | null;
}

export interface IFieldConfig extends IFieldDimensions {
    version: number;
    custom: boolean;
    board?: number[][];
}

export type IFieldConfigFile = IFieldConfig[];

export interface IMatchConfig {
    targetTime?: number;
    targetScore?: number;
    targetMoves?: number;
    timeLimitSeconds?: number;
    movesLimit?: number;
}

export interface IScoreConfig {
    perTile: number;
    groupBonusStartSize: number;
    groupBonusPerTile: number;
    superTileBonus: number;
}

export interface IShuffleConfig {
    maxAttempts: number;
}

export interface IRandomConfig {
    baseSeed: number;
}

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

/** Движение тайлов по полю: обмен, падение, дозаполнение и перемешивание. */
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

/** Взрыв клетки и рождение супер-тайла: кадры одного взрыва. */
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

/** Появление доски и отказ хода: проявление плашек и встряска клетки. */
export interface IBoardAnimationConfig {
    appearDuration: number;
    appearStagger: number;
    appearEasing: string;
    invalidShakeDuration: number;
    invalidShakeOffset: number;
}

/** Такт HUD и всплывающее число очков. */
export interface IHudAnimationConfig {
    /**
     * Такт перерисовки таймера: остаток считает `MatchTimer`, здесь только частота обновления.
     * `0` — каждый кадр (плавная шкала), больше нуля — такт в секундах (шаг подписи без шкалы).
     */
    tickSeconds: number;
    scoreGainDuration: number;
    scoreGainRise: number;
    scoreGainFontSize: number;
}

/** Показ и скрытие окон: только то, что читает `AnimationUtil` в диалогах. */
export interface IDialogAnimationConfig {
    maskFade: number;
    openDuration: number;
    openEasing: string;
    closeDuration: number;
    closeEasing: string;
}

/** Оформление по областям: секция уходит только своим потребителям, агрегат живёт в сессии. */
export interface IAnimationConfig {
    tiles: ITilesAnimationConfig;
    blast: IBlastAnimationConfig;
    board: IBoardAnimationConfig;
    hud: IHudAnimationConfig;
    dialogs: IDialogAnimationConfig;
}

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

export interface IEffectConfig {
    shape: string;
    radius: number;
    scorePerTile: number;
}

export interface IBoosterConfig {
    type: BoosterType;
    targeting: BoosterTargeting;
    charges: number;
    usesMove: boolean;
    effect?: IEffectConfig;
}

export interface ISuperTileRule {
    minGroupSize: number;
    /** Форма совпадения, для которой действует правило; без неё — любая форма. */
    shape?: SpawnShape;
    types: TileType[];
}

export interface ISuperTilesConfig {
    spawnRules: ISuperTileRule[];
    effects: { [type: string]: IEffectConfig };
}

export interface IBoosterConfigFile {
    version: number;
    boosters: IBoosterConfig[];
    superTiles: ISuperTilesConfig;
}
