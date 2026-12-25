import { TileStage } from '../assets/scripts/game/controllers/TileStage';
import { BoardLayout } from '../assets/scripts/game/layout/BoardLayout';
import { createBoardStage, createGame } from './helpers';

function createTiles() {
    const game = createGame({ seed: 11 });
    game.Start();
    const stage = createBoardStage();
    const tiles = new TileStage(stage, game.Board.Rows, game.Board.Columns);
    return { game, stage, tiles };
}

describe('TileStage: индекс видов по клеткам', () => {
    it('Reset строит индекс по размерам поля и очищает сцену', () => {
        const { game, stage, tiles } = createTiles();
        const cell = game.Board.GetCell(0, 0);

        tiles.Reset(game.Board.Rows, game.Board.Columns);

        expect(stage.ClearCount).toBe(1);
        expect(tiles.Get(cell)).toBeNull();
    });

    it('Spawn ставит вид в индекс по клетке и по тайлу', () => {
        const { game, stage, tiles } = createTiles();
        const placement = game.Board.GetPlacements()[0];
        tiles.SetMetrics(BoardLayout.Fit(
            game.Board.Rows, game.Board.Columns, stage.GetGridSize(), game.Board.CellGapRatio
        ));

        const view = tiles.Spawn(placement.Tile, placement.Cell, placement.Cell.Row);

        expect(view).toBe(stage.Created[0]);
        expect(view.SetTile).toHaveBeenCalledWith(placement.Tile, placement.Cell);
        expect(tiles.Get(placement.Cell)).toBe(view);
        expect(tiles.FindByTile(placement.Tile)).toBe(view);
        expect(view.PlaceAt).toHaveBeenCalledWith(
            tiles.Position(placement.Cell.Row, placement.Cell.Col).x,
            tiles.Position(placement.Cell.Row, placement.Cell.Col).y
        );
    });

    it('Move переносит вид на другую клетку и снимает прежнюю запись', () => {
        const { game, tiles } = createTiles();
        const placement = game.Board.GetPlacements()[0];
        const view = tiles.Spawn(placement.Tile, placement.Cell, placement.Cell.Row);
        const from = placement.Cell;
        const to = game.Board.GetCell(game.Board.Rows - 1, game.Board.Columns - 1);

        tiles.Move(view, to);

        expect(tiles.Get(from)).toBeNull();
        expect(tiles.Get(to)).toBe(view);
        expect(view.Cell).toEqual(to);
    });

    it('Select подсвечивает клетку и гасит предыдущую', () => {
        const { game, tiles } = createTiles();
        const placements = game.Board.GetPlacements();
        const firstView = tiles.Spawn(placements[0].Tile, placements[0].Cell, placements[0].Cell.Row);
        const secondView = tiles.Spawn(placements[1].Tile, placements[1].Cell, placements[1].Cell.Row);

        tiles.Select(placements[0].Cell);
        tiles.Select(placements[1].Cell);

        expect(firstView.PlaySelected).toHaveBeenCalledWith(true);
        expect(firstView.PlaySelected).toHaveBeenLastCalledWith(false);
        expect(secondView.PlaySelected).toHaveBeenCalledWith(true);
    });

    it('Destroy снимает вид с индексов и забывает выделение', () => {
        const { game, stage, tiles } = createTiles();
        const placements = game.Board.GetPlacements();
        const view = tiles.Spawn(placements[0].Tile, placements[0].Cell, placements[0].Cell.Row);
        const otherView = tiles.Spawn(placements[1].Tile, placements[1].Cell, placements[1].Cell.Row);

        tiles.Select(placements[0].Cell);
        tiles.Destroy(view);
        tiles.Select(placements[1].Cell);

        expect(tiles.Get(placements[0].Cell)).toBeNull();
        expect(tiles.FindByTile(placements[0].Tile)).toBeNull();
        expect(stage.Released).toContain(view);
        expect(view.PlaySelected).not.toHaveBeenCalledWith(false);
        expect(otherView.PlaySelected).toHaveBeenCalledWith(true);
    });

    it('PlaceAll без метрик не трогает позиции видов', () => {
        const { game, tiles } = createTiles();
        const placement = game.Board.GetPlacements()[0];
        const view: any = tiles.Spawn(placement.Tile, placement.Cell, placement.Cell.Row);
        const placesBefore = view.PlaceAt.mock.calls.length;

        tiles.PlaceAll();

        expect(view.PlaceAt.mock.calls.length).toBe(placesBefore);
    });

    it('Spawn возвращает null, если сцена не создала вид', () => {
        const { game, stage, tiles } = createTiles();
        const placement = game.Board.GetPlacements()[0];
        stage.CreateTileView = () => null;

        expect(tiles.Spawn(placement.Tile, placement.Cell, placement.Cell.Row)).toBeNull();
        expect(tiles.Get(placement.Cell)).toBeNull();
    });

    it('Place и Destroy пропускают вид без клетки и невалидный вид', () => {
        const { game, stage, tiles } = createTiles();
        const placement = game.Board.GetPlacements()[0];
        const view: any = tiles.Spawn(placement.Tile, placement.Cell, placement.Cell.Row);
        view.ClearBinding();

        tiles.Place(view);
        view.isValid = false;
        tiles.Destroy(view);

        expect(view.PlaceAt).toHaveBeenCalledTimes(1);
        expect(stage.Released).not.toContain(view);
        expect(tiles.Get(placement.Cell)).toBeNull();
        expect(tiles.FindByTile(placement.Tile)).toBeNull();
    });

    it('Discard забывает виды, не обращаясь к сцене', () => {
        const { game, stage, tiles } = createTiles();
        const placement = game.Board.GetPlacements()[0];
        const view = tiles.Spawn(placement.Tile, placement.Cell, placement.Cell.Row);
        const clearsBefore = stage.ClearCount;

        tiles.Discard();

        expect(tiles.Get(placement.Cell)).toBeNull();
        expect(tiles.FindByTile(placement.Tile)).toBeNull();
        expect(stage.ClearCount).toBe(clearsBefore);
        expect(stage.Released).not.toContain(view);
    });
});
