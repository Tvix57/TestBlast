import { ICell } from '../Cell';
import { SpawnShape } from '../SpawnShape';
import { TurnContext } from './TurnContext';
import { ITurnStep } from './TurnResult';

// См. docs/architecture/core/turn/pipeline.md#ITurnDraft
export interface ITurnDraft {
    readonly Primary: ICell[];
    readonly GroupSize: number;
    readonly PerTile: number;
    readonly SpawnCell: ICell;
    readonly Shape?: SpawnShape;
    readonly CostsMove: boolean;
    readonly Steps: ITurnStep[];
}

// См. docs/architecture/core/turn/pipeline.md#ITurnFeature
export interface ITurnFeature {
    Apply(context: TurnContext, draft: ITurnDraft): void;
}
