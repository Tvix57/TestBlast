import { REJECTED_OUTCOME } from '../InstructionTypes';
import { ITurnOutcome, ITurnStep } from './TurnResult';

// См. docs/architecture/core/turn/pipeline.md#turn-outcome
export class TurnOutcome {
    public static Accepted(steps: ITurnStep[]): ITurnOutcome {
        return { Steps: steps, Accepted: true };
    }

    public static Rejected(): ITurnOutcome {
        return REJECTED_OUTCOME;
    }
}
