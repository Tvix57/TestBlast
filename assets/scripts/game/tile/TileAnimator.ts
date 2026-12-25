import { AnimationUtil } from '../ui/AnimationUtil';
import { ITileAnimation, ITileAnimationParams } from './animations/ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#tile-animator
export class TileAnimator {
    private _node: cc.Node = null;

    public Bind(node: cc.Node): void {
        this._node = node;
    }

    public get Node(): cc.Node {
        return this._node;
    }

    public get IsValid(): boolean {
        return !!this._node && this._node.isValid;
    }

    public async Run<T extends ITileAnimationParams>(animation: ITileAnimation<T>, params: T): Promise<void> {
        if (!this._node) {
            return;
        }
        return animation.Play(this, params);
    }

    public PlayTween(build: () => cc.Tween): Promise<void> {
        return AnimationUtil.Play(this._node, build);
    }

    public PlaceAt(x: number, y: number): void {
        if (!this._node) {
            return;
        }
        this._node.setPosition(x, y, 0);
    }

    public SelectNode(selected: boolean): void {
        if (!this.IsValid) {
            return;
        }
        AnimationUtil.Select(this._node, selected);
    }

    public Reset(): void {
        this.Cancel();
        if (!this._node) {
            return;
        }
        this._node.opacity = 255;
        this._node.scale = 1;
        this._node.active = true;
    }

    public Cancel(): void {
        AnimationUtil.Cancel(this._node);
    }
}
