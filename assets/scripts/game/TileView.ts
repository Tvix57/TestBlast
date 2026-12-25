import { ICell } from '../core/Cell';
import { Tile } from '../core/Tile';
import { AppearAnimation } from './tile/animations/AppearAnimation';
import { BlastAnimation } from './tile/animations/BlastAnimation';
import { MoveAnimation } from './tile/animations/MoveAnimation';
import { SelectAnimation } from './tile/animations/SelectAnimation';
import { ShakeAnimation } from './tile/animations/ShakeAnimation';
import { ShuffleAnimation } from './tile/animations/ShuffleAnimation';
import { SpawnFallAnimation } from './tile/animations/SpawnFallAnimation';
import { SuperSpawnAnimation } from './tile/animations/SuperSpawnAnimation';
import { TileAnimator } from './tile/TileAnimator';
import { TileBody } from './tile/TileBody';
import { ISwipeVector, TileSwipe } from './tile/TileSwipe';

const { ccclass, property } = cc._decorator;

@ccclass
// См. docs/architecture/game/board.md#tile-view
export class TileView extends cc.Component {
    public static readonly CLICK: string = 'tile-click';

    public static readonly SWIPE: string = 'tile-swipe';

    @property(cc.Sprite)
    public body: cc.Sprite | null = null;

    @property(cc.SpriteAtlas)
    public atlas: cc.SpriteAtlas | null = null;

    private _cell: ICell = null;
    private _tile: Tile = null;
    private readonly _body: TileBody = new TileBody();
    private readonly _animator: TileAnimator = new TileAnimator();
    private readonly _appear: AppearAnimation = new AppearAnimation();
    private readonly _blast: BlastAnimation = new BlastAnimation();
    private readonly _move: MoveAnimation = new MoveAnimation();
    private readonly _select: SelectAnimation = new SelectAnimation();
    private readonly _shake: ShakeAnimation = new ShakeAnimation();
    private readonly _shuffle: ShuffleAnimation = new ShuffleAnimation();
    private readonly _spawnFall: SpawnFallAnimation = new SpawnFallAnimation();
    private readonly _superSpawn: SuperSpawnAnimation = new SuperSpawnAnimation();
    private readonly _swipe: TileSwipe = new TileSwipe();

    public get Cell(): ICell {
        return this._cell;
    }

    public get Tile(): Tile {
        return this._tile;
    }

    protected onLoad(): void {
        this._body.Bind(this.node, this.body, this.atlas);
        this._animator.Bind(this.node);
        this.node.on(cc.Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
    }

    protected onDestroy(): void {
        this.node.off(cc.Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.off(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.CancelAnimations();
    }

    public CancelAnimations(): void {
        this._animator.Cancel();
    }

    public ResetVisual(): void {
        this._animator.Reset();
        this._swipe.Reset();
    }

    public SetTile(tile: Tile, cell: ICell): void {
        this._tile = tile;
        this._cell = cell;
        this.ResetVisual();
        this._body.ApplyFrame(tile);
    }

    public SetCellSize(cellSize: number): void {
        this._body.Resize(cellSize);
    }

    public SetCell(cell: ICell): void {
        this._cell = cell;
    }

    public PlaceAt(x: number, y: number): void {
        this._animator.PlaceAt(x, y);
    }

    public ClearBinding(): void {
        this._tile = null;
        this._cell = null;
    }

    public MoveTo(x: number, y: number, duration: number, easing: string = MoveAnimation.DEFAULT_EASING): Promise<void> {
        return this._animator.Run(this._move, { x: x, y: y, duration: duration, easing: easing });
    }

    public PlayBlast(duration: number, delay: number, scaleUp: number, growEasing?: string, shrinkEasing?: string): Promise<void> {
        return this._animator.Run(this._blast, {
            duration: duration, delay: delay, scaleUp: scaleUp, growEasing: growEasing, shrinkEasing: shrinkEasing
        });
    }

    public PlaySpawnFall(x: number, y: number, duration: number, delay: number, easing?: string): Promise<void> {
        return this._animator.Run(this._spawnFall, {
            x: x, y: y, duration: duration, delay: delay, easing: easing
        });
    }

    public PlayAppear(duration: number, delay: number, easing?: string): Promise<void> {
        return this._animator.Run(this._appear, { duration: duration, delay: delay, easing: easing });
    }

    public PlayInvalid(duration: number, offset: number): Promise<void> {
        return this._animator.Run(this._shake, { duration: duration, offset: offset });
    }

    public PlayShuffleMove(x: number, y: number, duration: number, easing?: string): Promise<void> {
        return this._animator.Run(this._shuffle, { x: x, y: y, duration: duration, easing: easing });
    }

    public PlaySuperSpawn(duration: number, growEasing?: string, shrinkEasing?: string): Promise<void> {
        return this._animator.Run(this._superSpawn, {
            duration: duration, growEasing: growEasing, shrinkEasing: shrinkEasing
        });
    }

    public PlaySelected(selected: boolean): void {
        this._animator.Run(this._select, { selected: selected });
    }

    private onTouchStart(event: cc.Event.EventTouch): void {
        const point = event ? event.getLocation() : null;
        if (point) {
            this._swipe.Begin(point.x, point.y);
        }
    }

    private onTouchEnd(event: cc.Event.EventTouch): void {
        if (!this._cell) {
            this._swipe.Reset();
            return;
        }
        const point = event ? event.getLocation() : null;
        const direction: ISwipeVector | null = point ? this._swipe.Finish(point.x, point.y) : null;
        if (direction) {
            this.node.emit(TileView.SWIPE, this._cell, direction);
            return;
        }
        this._swipe.Reset();
        this.node.emit(TileView.CLICK, this._cell);
    }
}
