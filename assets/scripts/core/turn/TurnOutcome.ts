import { REJECTED_OUTCOME } from '../InstructionTypes';
import { ITurnOutcome, ITurnStep } from './TurnResult';

/**
 * Итог хода для вида: принят ли ход и какие шаги проигрывать.
 *
 * Головы режима возвращают только эти два исхода, поэтому отказ везде выглядит одинаково:
 * замороженный `REJECTED_OUTCOME` без шагов.
 */
export class TurnOutcome {
    public static Accepted(steps: ITurnStep[]): ITurnOutcome {
        return { Steps: steps, Accepted: true };
    }

    public static Rejected(): ITurnOutcome {
        return REJECTED_OUTCOME;
    }
}
