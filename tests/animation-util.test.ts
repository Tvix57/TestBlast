import { AnimationUtil } from '../assets/scripts/game/ui/AnimationUtil';

/** Фейк ноды: AnimationUtil читает только `isValid` и `x`, остальное — контракт cc.Node. */
function fakeNode(isValid: boolean = true): any {
    return { isValid: isValid, x: 10, y: 20 };
}

/** Твин, который «никогда не завершается»: проверяем отмену промиса. */
function neverFinishingTween(): any {
    const tween: any = {
        call: () => tween,
        start: () => tween
    };
    return tween;
}

describe('AnimationUtil: один активный промис анимации узла', () => {
    it('новый Begin завершает предыдущий промис', () => {
        const node = fakeNode();
        const first = jest.fn();
        const second = jest.fn();

        AnimationUtil.Begin(node, first);
        AnimationUtil.Begin(node, second);

        expect(first).toHaveBeenCalledTimes(1);
        expect(second).not.toHaveBeenCalled();
        expect(AnimationUtil.IsPending(node)).toBe(true);
    });

    it('Finish завершает ровно один раз и очищает состояние', () => {
        const node = fakeNode();
        const done = jest.fn();

        AnimationUtil.Begin(node, done);
        AnimationUtil.Finish(node);
        AnimationUtil.Finish(node);

        expect(done).toHaveBeenCalledTimes(1);
        expect(AnimationUtil.IsPending(node)).toBe(false);
    });

    it('Play резолвится, когда твин завершился', async () => {
        const node = fakeNode();

        await expect(AnimationUtil.Play(node, () => cc.tween(node))).resolves.toBeUndefined();
        expect(AnimationUtil.IsPending(node)).toBe(false);
    });

    it('Select отменяет незавершённый Play — промис не зависает', async () => {
        const node = fakeNode();
        const pending = AnimationUtil.Play(node, neverFinishingTween);
        expect(AnimationUtil.IsPending(node)).toBe(true);

        AnimationUtil.Select(node, false);

        await expect(pending).resolves.toBeUndefined();
        expect(AnimationUtil.IsPending(node)).toBe(false);
    });

    it('Cancel завершает промис даже на невалидном узле', async () => {
        const node = fakeNode(false);
        const pending = AnimationUtil.Play(node, neverFinishingTween);

        AnimationUtil.Cancel(node);

        await expect(pending).resolves.toBeUndefined();
    });

    it('PlayShake резолвится и не оставляет активный промис', async () => {
        const node = fakeNode();

        await expect(AnimationUtil.PlayShake(node, 8, 0.18)).resolves.toBeUndefined();
        expect(AnimationUtil.IsPending(node)).toBe(false);
    });

    it('Float поднимает узел, растворяет и удаляет его', async () => {
        const node = fakeNode();
        node.setPosition = jest.fn();
        node.destroy = jest.fn();

        await expect(AnimationUtil.Float(node, 0.45, 48)).resolves.toBeUndefined();

        expect(node.destroy).toHaveBeenCalledTimes(1);
        expect(AnimationUtil.IsPending(node)).toBe(false);
    });

    it('Float без узла завершается сразу', async () => {
        await expect(AnimationUtil.Float(null, 0.45, 48)).resolves.toBeUndefined();
    });

    it('узлы не мешают друг другу', () => {
        const first = fakeNode();
        const second = fakeNode();
        const firstResolve = jest.fn();
        const secondResolve = jest.fn();

        AnimationUtil.Begin(first, firstResolve);
        AnimationUtil.Begin(second, secondResolve);
        AnimationUtil.Finish(first);

        expect(firstResolve).toHaveBeenCalledTimes(1);
        expect(secondResolve).not.toHaveBeenCalled();
        expect(AnimationUtil.IsPending(second)).toBe(true);
    });

    it('защитные проверки не ломают API на пустом узле', () => {
        expect(() => AnimationUtil.Begin(null, jest.fn())).not.toThrow();
        expect(() => AnimationUtil.Finish(null)).not.toThrow();
        expect(() => AnimationUtil.Select(null, true)).not.toThrow();
        expect(AnimationUtil.IsPending(null)).toBe(false);
    });
});

describe('AnimationUtil: показ и скрытие окон', () => {
    /** Узел диалога: утилита пишет `opacity` и `scale` перед твином. */
    function dialogNode(): any {
        return { isValid: true, opacity: 255, scale: 1 };
    }

    function dialogConfig(): any {
        return {
            maskFade: 0.11,
            openDuration: 0.21,
            openEasing: 'openEase',
            closeDuration: 0.31,
            closeEasing: 'closeEase'
        };
    }

    it('ShowDialog готовит затемнение и панель и берёт тайминги из конфига', () => {
        const mask = dialogNode();
        const panel = dialogNode();
        const tween = jest.spyOn(cc as any, 'tween');

        AnimationUtil.ShowDialog(mask, panel, 200, dialogConfig());

        expect(mask.opacity).toBe(0);
        expect(panel.scale).toBe(AnimationUtil.DIALOG_PANEL_OPEN_SCALE);
        expect(panel.opacity).toBe(0);
        expect(tween).toHaveBeenCalledTimes(2);
        expect(tween.mock.results[0].value.tos[0]).toEqual({ duration: 0.11, props: { opacity: 200 }, options: undefined });
        expect(tween.mock.results[1].value.tos[0]).toEqual({
            duration: 0.21,
            props: { scale: AnimationUtil.DIALOG_PANEL_SCALE, opacity: AnimationUtil.DIALOG_VISIBLE_OPACITY },
            options: { easing: 'openEase' }
        });
        tween.mockRestore();
    });

    it('без конфига ShowDialog берёт запасные значения', () => {
        const panel = dialogNode();
        const tween = jest.spyOn(cc as any, 'tween');

        AnimationUtil.ShowDialog(null, panel, 255, null);

        expect(tween).toHaveBeenCalledTimes(1);
        expect(tween.mock.results[0].value.tos[0].duration).toBe(AnimationUtil.DIALOG_DEFAULTS.openDuration);
        expect(tween.mock.results[0].value.tos[0].options)
            .toEqual({ easing: AnimationUtil.DIALOG_DEFAULTS.openEasing });
        tween.mockRestore();
    });

    it('HideDialog уменьшает панель и сообщает о скрытии после твина', () => {
        const panel = dialogNode();
        const onHidden = jest.fn();
        const tween = jest.spyOn(cc as any, 'tween');

        AnimationUtil.HideDialog(panel, dialogConfig(), onHidden);

        expect(onHidden).toHaveBeenCalledTimes(1);
        expect(tween.mock.results[0].value.tos[0]).toEqual({
            duration: 0.31,
            props: { scale: AnimationUtil.DIALOG_PANEL_CLOSE_SCALE, opacity: 0 },
            options: { easing: 'closeEase' }
        });
        tween.mockRestore();
    });

    it('HideDialog без панели сообщает о скрытии сразу', () => {
        const onHidden = jest.fn();

        AnimationUtil.HideDialog(null, null, onHidden);

        expect(onHidden).toHaveBeenCalledTimes(1);
    });
});
