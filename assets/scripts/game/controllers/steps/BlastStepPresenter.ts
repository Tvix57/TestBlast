import { ICell } from '../../../core/Cell';
import { IBlastStep, ISuperSpawn, ITurnStep } from '../../../core/turn/TurnResult';
import { TileView } from '../../TileView';
import { IStepScene, ITurnStepPresenter } from './ITurnStepPresenter';

// См. docs/architecture/game/turn-presentation.md#step-presenters
export class BlastStepPresenter implements ITurnStepPresenter {
    public async Present(step: ITurnStep, scene: IStepScene): Promise<void> {
        const blast = step as IBlastStep;
        const token = scene.Epoch;
        const waves = [this.blastCells(scene, blast.Primary, 0, token)];
        if (blast.Chain && blast.Chain.length > 0) {
            waves.push(this.blastCells(scene, blast.Chain, scene.Animation.blast.blastChainDelay, token));
        }
        await Promise.all(waves);
        if (token !== scene.Epoch) {
            return;
        }
        await this.spawnSuper(scene, blast.Spawned);
    }

    private async blastCells(scene: IStepScene, cells: ICell[], startDelay: number, token: number): Promise<void> {
        const animation = scene.Animation.blast;
        const views: TileView[] = [];
        const blasts: Promise<void>[] = [];
        cells.forEach((cell, index) => {
            const view = scene.Tiles.Get(cell);
            if (!view) {
                return;
            }
            views.push(view);
            blasts.push(view.PlayBlast(
                animation.blastDuration, startDelay + index * animation.blastStagger, animation.blastScale,
                animation.blastGrowEasing, animation.blastShrinkEasing
            ));
        });
        await Promise.all(blasts);
        if (token !== scene.Epoch) {
            return;
        }
        views.forEach((view) => scene.Tiles.Destroy(view));
    }

    private async spawnSuper(scene: IStepScene, spawn: ISuperSpawn): Promise<void> {
        if (!spawn) {
            return;
        }
        const view = scene.Tiles.Spawn(spawn.Tile, spawn.Cell, spawn.Cell.Row);
        if (!view) {
            return;
        }
        const animation = scene.Animation.blast;
        await view.PlaySuperSpawn(
            animation.superSpawnDuration, animation.superSpawnGrowEasing, animation.superSpawnShrinkEasing
        );
    }
}
