import { IShuffleStep, ITurnStep } from '../../../core/turn/TurnResult';
import { IStepScene, ITurnStepPresenter } from './ITurnStepPresenter';

// См. docs/architecture/game/turn-presentation.md#step-presenters
export class ShuffleStepPresenter implements ITurnStepPresenter {
    public async Present(step: ITurnStep, scene: IStepScene): Promise<void> {
        const animation = scene.Animation.tiles;
        const slides: Promise<void>[] = [];
        (step as IShuffleStep).Placements.forEach((placement) => {
            const view = scene.Tiles.FindByTile(placement.Tile);
            if (!view) {
                return;
            }
            scene.Tiles.Move(view, placement.Cell);
            const target = scene.Tiles.Position(placement.Cell.Row, placement.Cell.Col);
            slides.push(view.PlayShuffleMove(target.x, target.y, animation.shuffleDuration, animation.shuffleEasing));
        });
        await Promise.all(slides);
    }
}
