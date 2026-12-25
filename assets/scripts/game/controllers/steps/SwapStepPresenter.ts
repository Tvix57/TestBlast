import { ISwapStep, ITurnStep } from '../../../core/turn/TurnResult';
import { IStepScene, ITurnStepPresenter } from './ITurnStepPresenter';

// См. docs/architecture/game/turn-presentation.md#step-presenters
export class SwapStepPresenter implements ITurnStepPresenter {
    public async Present(step: ITurnStep, scene: IStepScene): Promise<void> {
        const swap = step as ISwapStep;
        const animation = scene.Animation.tiles;
        const first = scene.Tiles.Get(swap.First);
        const second = scene.Tiles.Get(swap.Second);
        if (!first && !second) {
            return;
        }
        scene.Tiles.Move(first, swap.Second);
        scene.Tiles.Move(second, swap.First);
        const slides: Promise<void>[] = [];
        if (first) {
            const target = scene.Tiles.Position(swap.Second.Row, swap.Second.Col);
            slides.push(first.MoveTo(target.x, target.y, animation.swapDuration, animation.swapEasing));
        }
        if (second) {
            const target = scene.Tiles.Position(swap.First.Row, swap.First.Col);
            slides.push(second.MoveTo(target.x, target.y, animation.swapDuration, animation.swapEasing));
        }
        await Promise.all(slides);
    }
}
