import { Board } from '../core/Board';
import { ICell } from '../core/Cell';
import { IAnimationConfig } from '../core/Config';
import { ITurnStep } from '../core/turn/TurnResult';
import { ITileClickHandler, ISwipeHandler } from './events/MatchEvents';

// См. docs/architecture/game/board.md#IBoardView
export interface IBoardView {
    Init(board: Board, animation: IAnimationConfig): void;
    AddHandler(handler: ITileClickHandler): void;
    RemoveHandler(handler: ITileClickHandler): void;
    AddSwipeHandler(handler: ISwipeHandler): void;
    RemoveSwipeHandler(handler: ISwipeHandler): void;
    SetSelected(cell: ICell | null): void;
    Build(): Promise<void>;
    PlaySteps(steps: ITurnStep[]): Promise<void>;
    PlayInvalid(cell: ICell): Promise<void>;
    Lock(): void;
    Unlock(): void;
}
