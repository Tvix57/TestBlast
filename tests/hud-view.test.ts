import { AnimationUtil } from '../assets/scripts/game/ui/AnimationUtil';
import { HudView } from '../assets/scripts/game/views/HudView';
import { createGame } from './helpers';

function createView(): any {
    const view: any = new HudView();
    view.node = { on: jest.fn(), off: jest.fn(), isValid: true };
    view.scoreLabel = { string: '' };
    view.movesLabel = { string: '' };
    view.timeLabel = { string: '' };
    view.movesNode = null;
    view.timerRoot = null;
    view.timeBar = null;
    return view;
}

describe('HudView: строка счёта', () => {
    it('с целью по очкам показывает прогресс «набрано / цель»', () => {
        const view = createView();

        view.SetTarget(500);
        view.SetScore(120);

        expect(view.scoreLabel.string).toBe('120 / 500');
    });

    it('без цели по очкам показывает только набранное', () => {
        const view = createView();

        view.SetTarget(0);
        view.SetScore(120);

        expect(view.scoreLabel.string).toBe('120');
    });

    it('без метки в префабе обновление счёта не падает', () => {
        const view = createView();
        view.scoreLabel = null;

        expect(() => view.SetTarget(500)).not.toThrow();
        expect(() => view.SetScore(10)).not.toThrow();
    });
});

describe('HudView: таймер и шкала', () => {
    it('подпись показывает остаток в мм:сс, шкала — долю от лимита', () => {
        const view = createView();
        view.timeBar = { progress: 1 };

        view.SetTime(95, 190, true);

        expect(view.timeLabel.string).toBe('1:35');
        expect(view.timeBar.progress).toBe(0.5);
    });

    it('шкала зажата в 0..1 и не делит на нулевой лимит', () => {
        const view = createView();
        view.timeBar = { progress: 1 };

        view.SetTime(-5, 60, true);
        expect(view.timeBar.progress).toBe(0);

        view.SetTime(75, 60, true);
        expect(view.timeBar.progress).toBe(1);

        view.SetTime(30, 0, true);
        expect(view.timeBar.progress).toBe(0);
    });

    it('без шкалы в префабе остаток всё равно показывается', () => {
        const view = createView();
        view.timeBar = null;

        expect(() => view.SetTime(30, 60, true)).not.toThrow();
        expect(view.timeLabel.string).toBe('0:30');
    });

    it('без лимита времени таймер скрыт, подпись и шкала не трогаются', () => {
        const root = { active: true };
        const view = createView();
        view.timerRoot = root;
        view.timeBar = { progress: 0.7 };

        view.SetTime(0, 0, false);

        expect(root.active).toBe(false);
        expect(view.timeBar.progress).toBe(0.7);
        expect(view.timeLabel.string).toBe('');
    });

    it('такт из сцены передаётся контроллеру сессии', () => {
        const view = createView();
        const refresh = jest.fn();
        view._controller = { RefreshTime: refresh };

        view.RefreshTime();
        expect(refresh).toHaveBeenCalledTimes(1);

        view._controller = null;
        expect(() => view.RefreshTime()).not.toThrow();
    });
});

describe('HudView: всплывающее число очков', () => {
    const globals = global as any;
    const originalNode = globals.cc.Node;

    class FakeLabel {
        public useSystemFont: boolean = false;
        public fontSize: number = 0;
        public lineHeight: number = 0;
        public string: string = '';
    }

    class FakeNode {
        public static Created: FakeNode[] = [];
        public label: any = null;
        public parent: any = null;
        public x: number = 0;
        public y: number = 0;
        constructor(public readonly name: string) {
            FakeNode.Created.push(this);
        }
        public addComponent(): FakeLabel {
            this.label = new FakeLabel();
            return this.label;
        }
        public setPosition(x: number, y: number): void {
            this.x = x;
            this.y = y;
        }
    }

    afterEach(() => {
        globals.cc.Node = originalNode;
        FakeNode.Created = [];
        jest.restoreAllMocks();
    });

    it('длительность, высоту и кегль берёт из конфига сессии', () => {
        globals.cc.Node = FakeNode;
        const float = jest.spyOn(AnimationUtil, 'Float').mockImplementation(() => Promise.resolve());
        const session = createGame();
        session.Config.animation.hud.scoreGainDuration = 0.7;
        session.Config.animation.hud.scoreGainRise = 60;
        session.Config.animation.hud.scoreGainFontSize = 32;
        const parent = {};
        const view = createView();
        view.scoreLabel.node = { parent: parent, x: 5, y: 6 };

        view.Bind(session);
        view.ShowScoreGain(25);

        expect(FakeNode.Created).toHaveLength(1);
        expect(FakeNode.Created[0].parent).toBe(parent);
        expect(FakeNode.Created[0].label.fontSize).toBe(32);
        expect(FakeNode.Created[0].label.lineHeight).toBe(32);
        expect(FakeNode.Created[0].label.string).toBe('+25');
        expect(float).toHaveBeenCalledWith(FakeNode.Created[0], 0.7, 60);
    });

    it('без Bind число не создаётся: оформление неизвестно', () => {
        globals.cc.Node = FakeNode;
        const view = createView();
        view.scoreLabel.node = { parent: {}, x: 0, y: 0 };

        view.ShowScoreGain(10);

        expect(FakeNode.Created).toHaveLength(0);
    });
});
