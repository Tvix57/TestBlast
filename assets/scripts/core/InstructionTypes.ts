import { BoosterType } from './BoosterRules';
import { ICell } from './Cell';
import { ITurnOutcome, ITurnStep } from './turn/TurnResult';

// См. docs/architecture/core/instructions.md#TileInteractionType
export enum TileInteractionType {
    Click = 'click',
    Swap = 'swap',
    UseBooster = 'booster'
}

// См. docs/architecture/core/instructions.md#IInteraction
export interface IInteraction {
    readonly Type: TileInteractionType;
    readonly Cells: ICell[];
    readonly Booster?: BoosterType;
}

const NO_STEPS: ITurnStep[] = [];
Object.freeze(NO_STEPS);

// См. docs/architecture/core/instructions.md#REJECTED_OUTCOME
export const REJECTED_OUTCOME: ITurnOutcome = { Steps: NO_STEPS, Accepted: false };
