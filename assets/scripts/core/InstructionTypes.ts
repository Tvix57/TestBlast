import { BoosterType } from './BoosterRules';
import { ICell } from './Cell';
import { ITurnOutcome, ITurnStep } from './turn/TurnResult';

export enum TileInteractionType {
    Click = 'click',
    Swap = 'swap',
    UseBooster = 'booster'
}

export interface IInteraction {
    readonly Type: TileInteractionType;
    readonly Cells: ICell[];
    readonly Booster?: BoosterType;
}

/** Общий отказ: шагов нет — массив заморожен, чтобы отказ нельзя было дополнить шагами. */
const NO_STEPS: ITurnStep[] = [];
Object.freeze(NO_STEPS);

export const REJECTED_OUTCOME: ITurnOutcome = { Steps: NO_STEPS, Accepted: false };
