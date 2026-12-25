import { BoosterType } from '../assets/scripts/core/BoosterRules';
import { ICell } from '../assets/scripts/core/Cell';
import { GameSession } from '../assets/scripts/core/GameSession';
import { ITurnResult, ITurnStep } from '../assets/scripts/core/turn/TurnResult';
import { TurnStepType } from '../assets/scripts/core/turn/TurnStepType';
import { checkerboard, createGame, startWithBoard, withCells } from './helpers';

const GROUP_OF_THREE = withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]);
const GROUP_OF_FIVE = withCells(checkerboard(), [[4, 2, 'B'], [4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B'], [4, 6, 'B']]);
const BOMB_TILE = withCells(checkerboard(), [[4, 4, '1']]);
const SUPER_CHAIN = withCells(checkerboard(), [[4, 4, '1'], [5, 5, '1']]);
const TELEPORT_PAIR = withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [0, 7, 'B']]);

const GOLDEN_GROUP_OF_THREE = [
    'blast|4,4 4,3 4,5|chain:-|points:30|spawn:-',
    'droptiles|3,3>4,3#green 2,3>3,3#yellow 1,3>2,3#green 0,3>1,3#yellow ' +
        '3,4>4,4#yellow 2,4>3,4#green 1,4>2,4#yellow 0,4>1,4#green ' +
        '3,5>4,5#green 2,5>3,5#yellow 1,5>2,5#green 0,5>1,5#yellow',
    'refill|-1@0,3#purple -1@0,4#green -1@0,5#green'
];

const GOLDEN_GROUP_OF_FIVE = [
    'blast|4,4 4,3 4,5 4,2 4,6|chain:-|points:180|spawn:4,4#bomb',
    'droptiles|3,2>4,2#yellow 2,2>3,2#green 1,2>2,2#yellow 0,2>1,2#green ' +
        '3,3>4,3#green 2,3>3,3#yellow 1,3>2,3#green 0,3>1,3#yellow ' +
        '3,5>4,5#green 2,5>3,5#yellow 1,5>2,5#green 0,5>1,5#yellow ' +
        '3,6>4,6#yellow 2,6>3,6#green 1,6>2,6#yellow 0,6>1,6#green',
    'refill|-1@0,2#red -1@0,3#red -1@0,5#red -1@0,6#blue'
];

const GOLDEN_BOMB_TILE = [
    'blast|3,3 3,4 3,5 4,3 4,4 4,5 5,3 5,4 5,5|chain:-|points:135|spawn:-',
    'droptiles|2,3>5,3#yellow 1,3>4,3#green 0,3>3,3#yellow ' +
        '2,4>5,4#green 1,4>4,4#yellow 0,4>3,4#green ' +
        '2,5>5,5#yellow 1,5>4,5#green 0,5>3,5#yellow',
    'refill|-3@0,3#purple -2@1,3#green -1@2,3#green ' +
        '-3@0,4#green -2@1,4#blue -1@2,4#blue ' +
        '-3@0,5#blue -2@1,5#yellow -1@2,5#blue'
];

const GOLDEN_SUPER_CHAIN = [
    'blast|3,3 3,4 3,5 4,3 4,4 4,5 5,3 5,4 5,5|chain:4,6 5,6 6,4 6,5 6,6|points:210|spawn:-',
    'droptiles|2,3>5,3#yellow 1,3>4,3#green 0,3>3,3#yellow ' +
        '2,4>6,4#green 1,4>5,4#yellow 0,4>4,4#green ' +
        '2,5>6,5#yellow 1,5>5,5#green 0,5>4,5#yellow ' +
        '3,6>6,6#yellow 2,6>5,6#green 1,6>4,6#yellow 0,6>3,6#green',
    'refill|-3@0,3#purple -2@1,3#green -1@2,3#green ' +
        '-4@0,4#green -3@1,4#blue -2@2,4#blue -1@3,4#blue ' +
        '-4@0,5#yellow -3@1,5#blue -2@2,5#green -1@3,5#blue ' +
        '-3@0,6#yellow -2@1,6#red -1@2,6#red'
];

const GOLDEN_BOMB_BOOSTER = [
    'blast|2,2 2,3 2,4 2,5 2,6 3,2 3,3 3,4 3,5 3,6 4,2 4,3 4,4 4,5 4,6 ' +
        '5,2 5,3 5,4 5,5 5,6 6,2 6,3 6,4 6,5 6,6|chain:-|points:375|spawn:-',
    'droptiles|1,2>6,2#yellow 0,2>5,2#green 1,3>6,3#green 0,3>5,3#yellow ' +
        '1,4>6,4#yellow 0,4>5,4#green 1,5>6,5#green 0,5>5,5#yellow ' +
        '1,6>6,6#yellow 0,6>5,6#green',
    'refill|-5@0,2#purple -4@1,2#green -3@2,2#green -2@3,2#green -1@4,2#blue ' +
        '-5@0,3#blue -4@1,3#blue -3@2,3#yellow -2@3,3#blue -1@4,3#green ' +
        '-5@0,4#blue -4@1,4#yellow -3@2,4#red -2@3,4#red -1@4,4#red ' +
        '-5@0,5#yellow -4@1,5#red -3@2,5#yellow -2@3,5#yellow -1@4,5#yellow ' +
        '-5@0,6#yellow -4@1,6#blue -3@2,6#blue -2@3,6#red -1@4,6#red'
];

const GOLDEN_TELEPORT_PAIR = [
    'swap|0,7<>4,5',
    'blast|4,5 4,4 4,3|chain:-|points:30|spawn:-',
    GOLDEN_GROUP_OF_THREE[1],
    'refill|-1@0,3#purple -1@0,4#green -1@0,5#green'
];


function pointOf(cell: ICell): string {
    return cell.Row + ',' + cell.Col;
}

function describeStep(step: ITurnStep): string {
    switch (step.Type) {
        case TurnStepType.Blast:
            return [
                'blast',
                step.Primary.map(pointOf).join(' '),
                'chain:' + (step.Chain.map(pointOf).join(' ') || '-'),
                'points:' + step.Points,
                'spawn:' + (step.Spawned ? pointOf(step.Spawned.Cell) + '#' + step.Spawned.Type : '-')
            ].join('|');
        case TurnStepType.DropTiles:
            return 'droptiles|' + step.Moves
                .map((move) => pointOf(move.From) + '>' + pointOf(move.To) + '#' + move.Tile.Type).join(' ');
        case TurnStepType.Refill:
            return 'refill|' + step.Spawns
                .map((spawn) => spawn.FromRow + '@' + pointOf(spawn.Cell) + '#' + spawn.Tile.Type).join(' ');
        case TurnStepType.Shuffle:
            return 'shuffle|' + step.Placements
                .map((placement) => pointOf(placement.Cell) + '#' + placement.Tile.Type).join(' ');
        case TurnStepType.Swap:
            return 'swap|' + pointOf(step.First) + '<>' + pointOf(step.Second);
        default:
            return 'unknown';
    }
}

function describeSteps(result: ITurnResult): string[] {
    return result.Steps.map(describeStep);
}

/** Один и тот же вход и сид обязаны давать один и тот же набор шагов — это и фиксируют golden-строки. */
function play(matrix: string[], act: (game: GameSession) => ITurnResult): ITurnResult {
    const game = createGame({ seed: 11, movesLimit: 10, targetScore: 100000 });
    startWithBoard(game, matrix);
    const result = act(game);
    expect(result.Accepted).toBe(true);
    return result;
}

function expectSteps(result: ITurnResult, expected: string[]): void {
    expect(describeSteps(result)).toEqual(expected);
}

describe('Golden: шаги хода не меняются при декомпозиции', () => {
    it('клик по группе из 3: сгорание → падение → дозаполнение', () => {
        const result = play(GROUP_OF_THREE, (game) => game.ClickCell(4, 4));

        expectSteps(result, GOLDEN_GROUP_OF_THREE);
        expect(result.MovesLeft).toBe(9);
    });

    it('клик по группе из 5: супер-тайл появляется в точке клика', () => {
        const result = play(GROUP_OF_FIVE, (game) => game.ClickCell(4, 4));

        expectSteps(result, GOLDEN_GROUP_OF_FIVE);
    });

    it('клик по супер-тайлу: зона эффекта 3×3', () => {
        const result = play(BOMB_TILE, (game) => game.ClickCell(4, 4));

        expectSteps(result, GOLDEN_BOMB_TILE);
        expect(result.MovesLeft).toBe(9);
    });

    it('цепочка супер-тайлов: второй взрыв попадает в Chain', () => {
        const result = play(SUPER_CHAIN, (game) => game.ClickCell(4, 4));

        expectSteps(result, GOLDEN_SUPER_CHAIN);
    });

    it('бустер «Бомба»: зона 5×5, заряд тратится, ход нет', () => {
        const result = play(checkerboard(), (game) => game.UseBooster(
            BoosterType.Bomb, [game.Board.GetCell(4, 4)]
        ));

        expectSteps(result, GOLDEN_BOMB_BOOSTER);
        expect(result.MovesLeft).toBe(10);
    });

    it('бустер «Телепорт»: обмен пары и группа после обмена', () => {
        const result = play(TELEPORT_PAIR, (game) => game.UseBooster(BoosterType.Teleport, [
            game.Board.GetCell(0, 7), game.Board.GetCell(4, 5)
        ]));

        expectSteps(result, GOLDEN_TELEPORT_PAIR);
        expect(result.MovesLeft).toBe(10);
    });

    it('одинаковый вход и сид дают одинаковые шаги', () => {
        const first = play(GROUP_OF_FIVE, (game) => game.ClickCell(4, 4));
        const second = play(GROUP_OF_FIVE, (game) => game.ClickCell(4, 4));

        expect(describeSteps(second)).toEqual(describeSteps(first));
    });
});
