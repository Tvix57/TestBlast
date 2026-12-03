import { TileAnimator } from '../assets/scripts/game/tile/TileAnimator';
import { AppearAnimation } from '../assets/scripts/game/tile/animations/AppearAnimation';
import { BlastAnimation } from '../assets/scripts/game/tile/animations/BlastAnimation';
import { ITileAnimation } from '../assets/scripts/game/tile/animations/ITileAnimation';
import { MoveAnimation } from '../assets/scripts/game/tile/animations/MoveAnimation';
import { SelectAnimation } from '../assets/scripts/game/tile/animations/SelectAnimation';
import { ShakeAnimation } from '../assets/scripts/game/tile/animations/ShakeAnimation';
import { ShuffleAnimation } from '../assets/scripts/game/tile/animations/ShuffleAnimation';
import { SpawnFallAnimation } from '../assets/scripts/game/tile/animations/SpawnFallAnimation';
import { SuperSpawnAnimation } from '../assets/scripts/game/tile/animations/SuperSpawnAnimation';

/** Шаг записанной цепочки твина: `to/by/delay/call` и его аргументы. */
interface ITweenStep {
    kind: string;
    args: any[];
}

/** Узел-фейк: `AnimationUtil` читает `isValid`, анимации — масштаб, прозрачность и позицию. */
function fakeNode(overrides: any = {}): any {
    const node: any = {
        isValid: true,
        x: 40,
        y: 90,
        scale: 1,
        opacity: 255,
        active: false,
        setPosition(x: number, y: number): void {
            node.x = x;
            node.y = y;
        }
    };
    Object.keys(overrides).forEach((key) => {
        node[key] = overrides[key];
    });
    return node;
}

/** Твин-рекордер: пишет цепочку и выполняет `call`-колбэки на `start()`, как настоящий движок. */
function installTweenRecorder(): ITweenStep[] {
    const steps: ITweenStep[] = [];
    jest.spyOn(cc as any, 'tween').mockImplementation(() => {
        const calls: Array<() => void> = [];
        const tween: any = {
            to: (...args: any[]) => {
                steps.push({ kind: 'to', args: args });
                return tween;
            },
            by: (...args: any[]) => {
                steps.push({ kind: 'by', args: args });
                return tween;
            },
            delay: (...args: any[]) => {
                steps.push({ kind: 'delay', args: args });
                return tween;
            },
            call: (callback: () => void) => {
                calls.push(callback);
                return tween;
            },
            start: () => {
                calls.splice(0).forEach((callback) => callback());
                return tween;
            }
        };
        return tween;
    });
    return steps;
}

function bindAnimator(node: any): TileAnimator {
    const animator = new TileAnimator();
    animator.Bind(node);
    return animator;
}

describe('Кадры анимаций тайла: какая цепочка строится', () => {
    let steps: ITweenStep[];

    beforeEach(() => {
        steps = installTweenRecorder();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('MoveAnimation: перемещение с кривой по умолчанию', async () => {
        const node = fakeNode();

        await new MoveAnimation().Play(bindAnimator(node), { x: 5, y: 6, duration: 0.2 });

        expect(steps).toEqual([{
            kind: 'to',
            args: [0.2, { position: { x: 5, y: 6, z: 0 } }, { easing: 'quadOut' }]
        }]);
    });

    it('MoveAnimation: переданная кривая попадает в твин', async () => {
        const node = fakeNode();

        await new MoveAnimation().Play(bindAnimator(node), { x: 1, y: 2, duration: 0.3, easing: 'sineInOut' });

        expect(steps[0].args[2]).toEqual({ easing: 'sineInOut' });
    });

    it('MoveAnimation: нулевая длительность ставит тайл без твина', async () => {
        const node = fakeNode();

        await new MoveAnimation().Play(bindAnimator(node), { x: 7, y: 8, duration: 0 });

        expect(steps).toEqual([]);
        expect(node.x).toBe(7);
        expect(node.y).toBe(8);
    });

    it('BlastAnimation: раздувание от текущего масштаба и схлопывание в точку', async () => {
        const node = fakeNode({ scale: 0.5 });

        await new BlastAnimation().Play(bindAnimator(node), { duration: 0.2, delay: 0.05, scaleUp: 1.4 });

        expect(steps[0]).toEqual({ kind: 'delay', args: [0.05] });
        expect(steps[1].kind).toBe('to');
        expect(steps[1].args[0]).toBeCloseTo(0.07);
        expect(steps[1].args[1]).toEqual({ scale: 0.7, opacity: 220 });
        expect(steps[1].args[2]).toEqual({ easing: 'quadOut' });
        expect(steps[2].args[0]).toBeCloseTo(0.13);
        expect(steps[2].args[1]).toEqual({ scale: 0.05, opacity: 0 });
        expect(steps[2].args[2]).toEqual({ easing: 'quadIn' });
    });

    it('BlastAnimation: доли и конечный масштаб берутся из параметров', async () => {
        const node = fakeNode({ scale: 1 });

        await new BlastAnimation().Play(bindAnimator(node), {
            duration: 0.1, delay: 0, scaleUp: 2, growShare: 0.5, endScale: 0.2
        });

        expect(steps[1].args[0]).toBeCloseTo(0.05);
        expect(steps[1].args[1]).toEqual({ scale: 2, opacity: 220 });
        expect(steps[2].args[0]).toBeCloseTo(0.05);
        expect(steps[2].args[1]).toEqual({ scale: 0.2, opacity: 0 });
    });

    it('AppearAnimation: старт из точки и рост с отскоком', async () => {
        const node = fakeNode();

        await new AppearAnimation().Play(bindAnimator(node), { duration: 0.18, delay: 0.01 });

        expect(node.scale).toBe(0);
        expect(steps).toEqual([
            { kind: 'delay', args: [0.01] },
            { kind: 'to', args: [0.18, { scale: 1 }, { easing: 'backOut' }] }
        ]);
    });

    it('SpawnFallAnimation: уменьшенный масштаб на задержке и падение в клетку', async () => {
        const node = fakeNode();

        await new SpawnFallAnimation().Play(bindAnimator(node), { x: 3, y: 4, duration: 0.24, delay: 0 });

        expect(node.scale).toBe(0.85);
        expect(steps).toEqual([
            { kind: 'delay', args: [0] },
            { kind: 'to', args: [0.24, { position: { x: 3, y: 4, z: 0 }, scale: 1 }, { easing: 'quadIn' }] }
        ]);
    });

    it('ShuffleAnimation: переезд с уменьшенного масштаба', async () => {
        const node = fakeNode();

        await new ShuffleAnimation().Play(bindAnimator(node), { x: 9, y: 1, duration: 0.32 });

        expect(node.scale).toBe(0.9);
        expect(steps).toEqual([{
            kind: 'to',
            args: [0.32, { position: { x: 9, y: 1, z: 0 }, scale: 1 }, { easing: 'quadInOut' }]
        }]);
    });

    it('SuperSpawnAnimation: перелёт за полный размер, вспышка и возврат', async () => {
        const node = fakeNode();

        await new SuperSpawnAnimation().Play(bindAnimator(node), { duration: 0.5 });

        expect(node.scale).toBe(0);
        expect(steps[0].args[0]).toBeCloseTo(0.3);
        expect(steps[0].args[1]).toEqual({ scale: 1.2, opacity: SuperSpawnAnimation.FLASH_OPACITY });
        expect(steps[1].args[0]).toBeCloseTo(0.2);
        expect(steps[1].args[1]).toEqual({ scale: 1, opacity: 255 });
    });

    it('ShakeAnimation: три шага дрожания и возврат в исходную точку', async () => {
        const node = fakeNode();

        await new ShakeAnimation().Play(bindAnimator(node), { duration: 0.18, offset: 8 });

        expect(steps[0]).toEqual({ kind: 'by', args: [0.06, { position: { x: 8, y: 0, z: 0 } }] });
        expect(steps[1].args[1]).toEqual({ position: { x: -16, y: 0, z: 0 } });
        expect(steps[2].args[1]).toEqual({ position: { x: 8, y: 0, z: 0 } });
        expect(node.x).toBe(40);
    });

    it('SelectAnimation: выделение меняет масштаб и сразу отдаёт управление', async () => {
        const node = fakeNode();

        await expect(new SelectAnimation().Play(bindAnimator(node), { selected: true })).resolves.toBeUndefined();
        expect(steps).toEqual([{ kind: 'to', args: [0.12, { scale: 1.08 }, { easing: 'quadOut' }] }]);
    });

    it('SelectAnimation: снятие выделения возвращает полный размер', async () => {
        const node = fakeNode();

        await new SelectAnimation().Play(bindAnimator(node), { selected: false });

        expect(steps[0].args[1]).toEqual({ scale: 1 });
    });

    it('SelectAnimation: невалидный узел не запускает твин', async () => {
        const node = fakeNode({ isValid: false });

        await new SelectAnimation().Play(bindAnimator(node), { selected: true });

        expect(steps).toEqual([]);
    });

    it('override-параметры кадров переопределяют константы (задел Фазы 6)', async () => {
        const node = fakeNode();

        await new AppearAnimation().Play(bindAnimator(node), { duration: 0.1, delay: 0, startScale: 0.4 });
        expect(node.scale).toBe(0.4);

        await new SpawnFallAnimation().Play(bindAnimator(node), {
            x: 0, y: 0, duration: 0.1, delay: 0, startScale: 0.5
        });
        expect(node.scale).toBe(0.5);

        await new ShuffleAnimation().Play(bindAnimator(node), { x: 0, y: 0, duration: 0.1, startScale: 0.7 });
        expect(node.scale).toBe(0.7);

        steps.length = 0;
        await new SuperSpawnAnimation().Play(bindAnimator(node), { duration: 0.2, overshoot: 1.5, growShare: 0.25 });
        expect(steps[0].args[0]).toBeCloseTo(0.05);
        expect(steps[0].args[1]).toEqual({ scale: 1.5, opacity: SuperSpawnAnimation.FLASH_OPACITY });
        expect(steps[1].args[0]).toBeCloseTo(0.15);
    });

    it('кривые кадров берутся из параметров, константы остаются запасным путём', async () => {
        const node = fakeNode();

        await new AppearAnimation().Play(bindAnimator(node), { duration: 0.1, delay: 0, easing: 'sineOut' });
        expect(steps[1].args[2]).toEqual({ easing: 'sineOut' });

        steps.length = 0;
        await new SpawnFallAnimation().Play(bindAnimator(node), {
            x: 0, y: 0, duration: 0.1, delay: 0, easing: 'cubicIn'
        });
        expect(steps[1].args[2]).toEqual({ easing: 'cubicIn' });

        steps.length = 0;
        await new ShuffleAnimation().Play(bindAnimator(node), { x: 0, y: 0, duration: 0.1, easing: 'sineInOut' });
        expect(steps[0].args[2]).toEqual({ easing: 'sineInOut' });

        steps.length = 0;
        await new BlastAnimation().Play(bindAnimator(node), {
            duration: 0.1, delay: 0, scaleUp: 1.2, growEasing: 'backOut', shrinkEasing: 'backIn'
        });
        expect(steps[1].args[2]).toEqual({ easing: 'backOut' });
        expect(steps[2].args[2]).toEqual({ easing: 'backIn' });

        steps.length = 0;
        await new SuperSpawnAnimation().Play(bindAnimator(node), {
            duration: 0.1, growEasing: 'elasticOut', shrinkEasing: 'sineIn'
        });
        expect(steps[0].args[2]).toEqual({ easing: 'elasticOut' });
        expect(steps[1].args[2]).toEqual({ easing: 'sineIn' });
    });

    it('без параметров кривые остаются прежними константами кадров', async () => {
        const node = fakeNode();

        await new BlastAnimation().Play(bindAnimator(node), { duration: 0.1, delay: 0, scaleUp: 1.2 });
        expect(steps[1].args[2]).toEqual({ easing: BlastAnimation.GROW_EASING });
        expect(steps[2].args[2]).toEqual({ easing: BlastAnimation.SHRINK_EASING });
    });

    it('имена кадров уникальны и не пусты', () => {
        const names = [
            new AppearAnimation(), new BlastAnimation(), new MoveAnimation(), new SelectAnimation(),
            new ShakeAnimation(), new ShuffleAnimation(), new SpawnFallAnimation(), new SuperSpawnAnimation()
        ].map((animation: ITileAnimation) => animation.Name);

        names.forEach((name) => expect(name.length).toBeGreaterThan(0));
        expect(new Set(names).size).toBe(names.length);
    });
});

describe('TileAnimator: единый вход кадров тайла', () => {
    let steps: ITweenStep[];

    beforeEach(() => {
        steps = installTweenRecorder();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('без привязанного узла кадр не запускается', async () => {
        const animation = { Name: 'fake', Play: jest.fn(() => Promise.resolve()) };
        const animator = new TileAnimator();

        await expect(animator.Run(animation, {})).resolves.toBeUndefined();

        expect(animation.Play).not.toHaveBeenCalled();
        expect(animator.IsValid).toBe(false);
    });

    it('с привязанным узлом кадр получает сам аниматор', async () => {
        const animation = { Name: 'fake', Play: jest.fn(() => Promise.resolve()) };
        const node = fakeNode();
        const animator = bindAnimator(node);

        await animator.Run(animation, { value: 1 });

        expect(animation.Play).toHaveBeenCalledWith(animator, { value: 1 });
        expect(animator.Node).toBe(node);
        expect(animator.IsValid).toBe(true);
    });

    it('Reset снимает прозрачность, масштаб и скрытость узла', () => {
        const node = fakeNode({ opacity: 0, scale: 0.3, active: false });

        bindAnimator(node).Reset();

        expect(node.opacity).toBe(255);
        expect(node.scale).toBe(1);
        expect(node.active).toBe(true);
    });

    it('Reset без узла не падает', () => {
        expect(() => new TileAnimator().Reset()).not.toThrow();
    });

    it('Cancel не падает на невалидном узле', () => {
        const animator = bindAnimator(fakeNode({ isValid: false }));

        expect(() => animator.Cancel()).not.toThrow();
    });

    it('PlaceAt без узла ничего не делает', () => {
        expect(() => new TileAnimator().PlaceAt(1, 2)).not.toThrow();
        expect(steps).toEqual([]);
    });

    it('PlaceAt с узлом ставит тайл в точку', () => {
        const node = fakeNode();

        bindAnimator(node).PlaceAt(15, 25);

        expect(node.x).toBe(15);
        expect(node.y).toBe(25);
    });
});
