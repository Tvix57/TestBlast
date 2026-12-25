import { IDropTilesStep, ITurnStep } from '../../../core/turn/TurnResult';
import { IStepScene, ITurnStepPresenter } from './ITurnStepPresenter';

// См. docs/architecture/game/turn-presentation.md#step-presenters
export class DropTilesStepPresenter implements ITurnStepPresenter {
    public async Present(step: ITurnStep, scene: IStepScene): Promise<void> {
        const animation = scene.Animation.tiles;
        const falls: Promise<void>[] = [];
        (step as IDropTilesStep).Moves.forEach((move) => {
            const view = scene.Tiles.FindByTile(move.Tile);
            if (!view) {
                return;
            }
            scene.Tiles.Move(view, move.To);
            const target = scene.Tiles.Position(move.To.Row, move.To.Col);
            falls.push(view.MoveTo(target.x, target.y, animation.fallDuration, animation.fallEasing));
        });
        await Promise.all(falls);
    }
}
