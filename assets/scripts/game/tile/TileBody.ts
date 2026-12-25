import { Tile } from '../../core/Tile';
import { ITileSize, TileUtil } from '../TileUtil';

// См. docs/architecture/game/tile-and-ui.md#tile-body
export class TileBody {
    private static _atlasWarned: boolean = false;

    private _node: cc.Node = null;
    private _sprite: cc.Sprite | null = null;
    private _atlas: cc.SpriteAtlas | null = null;
    private _artSize: ITileSize = null;

    public Bind(node: cc.Node, sprite: cc.Sprite | null, atlas: cc.SpriteAtlas | null): void {
        this._node = node;
        this._sprite = sprite;
        this._atlas = atlas;
        this._artSize = null;
    }

    public ApplyFrame(tile: Tile): void {
        const frameName = TileUtil.FrameName(tile);
        if (!this._sprite || !frameName) {
            return;
        }
        const atlas = this.resolveAtlas();
        const frame = atlas ? atlas.getSpriteFrame(frameName) : null;
        if (frame) {
            this._sprite.spriteFrame = frame;
        } else {
            cc.warn('TileView: кадр "' + frameName + '" не найден в атласе');
        }
    }

    public Resize(cellSize: number): void {
        if (!this._node || !(cellSize > 0)) {
            return;
        }
        const size = TileUtil.Fit(this.captureArtSize(), cellSize);
        this._node.setContentSize(size.width, size.height);
    }

    private resolveAtlas(): cc.SpriteAtlas {
        if (this._atlas) {
            return this._atlas;
        }
        if (!TileBody._atlasWarned && this._sprite) {
            TileBody._atlasWarned = true;
            cc.warn('TileView: atlas не задан в префабе, используется атлас спрайта');
        }
        return this._sprite ? (this._sprite as any)._atlas || null : null;
    }

    private captureArtSize(): ITileSize {
        if (!this._artSize) {
            const size = this._node.getContentSize();
            this._artSize = {
                width: size.width > 0 ? size.width : 1,
                height: size.height > 0 ? size.height : 1
            };
        }
        return this._artSize;
    }
}
