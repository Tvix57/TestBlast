import { Tile, TileType } from '../assets/scripts/core/Tile';
import { TileBody } from '../assets/scripts/game/tile/TileBody';

/** Спрайт-фейк: `TileBody` пишет кадр и (если свойства нет) читает `_atlas`. */
function fakeSprite(atlas: any = null): any {
    return { spriteFrame: null, _atlas: atlas };
}

/** Атлас-фейк: кадр по имени или `null`. */
function fakeAtlas(frames: { [name: string]: any }): any {
    return {
        getSpriteFrame: (name: string) => frames[name] || null
    };
}

/** Узел-фейк: размер тайла и его постановка. */
function fakeNode(width: number = 100, height: number = 80): any {
    const node: any = {
        width: width,
        height: height,
        measured: 0,
        placed: { width: 0, height: 0 },
        getContentSize(): any {
            node.measured++;
            return { width: node.width, height: node.height };
        },
        setContentSize(w: number, h: number): void {
            node.placed = { width: w, height: h };
        }
    };
    return node;
}

function tile(type: TileType): Tile {
    return new Tile(1, type);
}

describe('TileBody: кадр и размер тайла', () => {
    beforeEach(() => {
        (TileBody as any)._atlasWarned = false;
        jest.restoreAllMocks();
    });

    it('кадр берётся из атласа свойства по типу тайла', () => {
        const frame = { name: 'block_blue' };
        const sprite = fakeSprite();
        const body = new TileBody();
        body.Bind(fakeNode(), sprite, fakeAtlas({ block_blue: frame }));

        body.ApplyFrame(tile(TileType.Blue));

        expect(sprite.spriteFrame).toBe(frame);
    });

    it('отсутствующий в атласе кадр пишет предупреждение и не меняет спрайт', () => {
        const warn = jest.spyOn(cc as any, 'warn').mockImplementation(() => undefined);
        const sprite = fakeSprite();
        const body = new TileBody();
        body.Bind(fakeNode(), sprite, fakeAtlas({}));

        body.ApplyFrame(tile(TileType.Red));

        expect(sprite.spriteFrame).toBe(null);
        expect(warn).toHaveBeenCalledWith('TileView: кадр "block_red" не найден в атласе');
    });

    it('пустой тайл не трогает спрайт и не пишет в лог', () => {
        const warn = jest.spyOn(cc as any, 'warn').mockImplementation(() => undefined);
        const sprite = fakeSprite();
        const body = new TileBody();
        body.Bind(fakeNode(), sprite, fakeAtlas({}));

        body.ApplyFrame(null);

        expect(sprite.spriteFrame).toBe(null);
        expect(warn).not.toHaveBeenCalled();
    });

    it('без атласа в префабе берётся атлас спрайта, предупреждение — один раз', () => {
        const warn = jest.spyOn(cc as any, 'warn').mockImplementation(() => undefined);
        const frame = { name: 'block_green' };
        const sprite = fakeSprite(fakeAtlas({ block_green: frame }));
        const body = new TileBody();
        body.Bind(fakeNode(), sprite, null);

        body.ApplyFrame(tile(TileType.Green));
        body.ApplyFrame(tile(TileType.Green));

        expect(sprite.spriteFrame).toBe(frame);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledWith('TileView: atlas не задан в префабе, используется атлас спрайта');
    });

    it('без атласа и спрайта кадр не применяется', () => {
        const body = new TileBody();
        body.Bind(fakeNode(), null, null);

        expect(() => body.ApplyFrame(tile(TileType.Blue))).not.toThrow();
    });

    it('размер тайла вписывается в клетку по арт-размеру первого замера', () => {
        const node = fakeNode(100, 80);
        const body = new TileBody();
        body.Bind(node, fakeSprite(), null);

        body.Resize(50);
        body.Resize(100);

        expect(node.placed).toEqual({ width: 100, height: 80 });
        expect(node.measured).toBe(1);
    });

    it('клетка больше арта — тайл растягивается по меньшей стороне', () => {
        const node = fakeNode(100, 80);
        const body = new TileBody();
        body.Bind(node, fakeSprite(), null);

        body.Resize(200);

        expect(node.placed).toEqual({ width: 200, height: 160 });
    });

    it('неположительный и нечисловой размер клетки ничего не меняет', () => {
        const node = fakeNode(100, 80);
        const body = new TileBody();
        body.Bind(node, fakeSprite(), null);

        body.Resize(0);
        body.Resize(-10);
        body.Resize(NaN);

        expect(node.placed).toEqual({ width: 0, height: 0 });
        expect(node.measured).toBe(0);
    });

    it('без атласа свойства и без атласа спрайта кадр не применяется', () => {
        const warn = jest.spyOn(cc as any, 'warn').mockImplementation(() => undefined);
        const sprite = fakeSprite(null);
        const body = new TileBody();
        body.Bind(fakeNode(), sprite, null);

        body.ApplyFrame(tile(TileType.Blue));

        expect(sprite.spriteFrame).toBe(null);
        expect(warn).toHaveBeenCalledWith('TileView: кадр "block_blue" не найден в атласе');
    });

    it('пустой contentSize узла считается единичным арт-размером', () => {
        const node = fakeNode(0, 0);
        const body = new TileBody();
        body.Bind(node, fakeSprite(), null);

        body.Resize(30);

        expect(node.placed).toEqual({ width: 30, height: 30 });
    });

    it('не привязанный TileBody не падает', () => {
        const body = new TileBody();

        expect(() => body.ApplyFrame(tile(TileType.Blue))).not.toThrow();
        expect(() => body.Resize(40)).not.toThrow();
    });
});
