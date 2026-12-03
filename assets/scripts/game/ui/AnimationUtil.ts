import { IDialogAnimationConfig } from '../../core/Config';

type TweenBuilder = () => cc.Tween;

export class AnimationUtil {
    public static readonly SELECTED_SCALE: number = 1.08;
    public static readonly SELECTED_DURATION: number = 0.12;

    /** Масштабы панели диалога — амплитуды, как и у кадров тайлов, в конфиг не выносятся. */
    public static readonly DIALOG_PANEL_OPEN_SCALE: number = 0.85;
    public static readonly DIALOG_PANEL_CLOSE_SCALE: number = 0.9;
    public static readonly DIALOG_PANEL_SCALE: number = 1;
    public static readonly DIALOG_VISIBLE_OPACITY: number = 255;

    /** Запасной путь, если вид открыт без конфига: значения совпадают с `game-config.json`. */
    public static readonly DIALOG_DEFAULTS: IDialogAnimationConfig = {
        maskFade: 0.18,
        openDuration: 0.22,
        openEasing: 'backOut',
        closeDuration: 0.12,
        closeEasing: 'quadIn'
    };

    private static _pending: WeakMap<cc.Node, () => void> = new WeakMap();

    public static IsPending(node: cc.Node): boolean {
        return !!node && AnimationUtil._pending.has(node);
    }

    public static Begin(node: cc.Node, resolve: () => void): void {
        if (!node) {
            return;
        }
        AnimationUtil.Finish(node);
        AnimationUtil._pending.set(node, resolve);
    }

    public static Finish(node: cc.Node): void {
        if (!node) {
            return;
        }
        const resolve = AnimationUtil._pending.get(node);
        AnimationUtil._pending.delete(node);
        if (resolve) {
            resolve();
        }
    }

    public static Cancel(node: cc.Node): void {
        if (!node) {
            return;
        }
        if (node.isValid) {
            cc.Tween.stopAllByTarget(node);
        }
        AnimationUtil.Finish(node);
    }

    public static Play(node: cc.Node, build: TweenBuilder): Promise<void> {
        AnimationUtil.Cancel(node);
        return new Promise<void>((resolve) => {
            AnimationUtil.Begin(node, resolve);
            build().call(() => AnimationUtil.Finish(node)).start();
        });
    }

    public static Select(node: cc.Node, selected: boolean): void {
        if (!node) {
            return;
        }
        AnimationUtil.Cancel(node);
        cc.tween(node)
            .to(AnimationUtil.SELECTED_DURATION, { scale: selected ? AnimationUtil.SELECTED_SCALE : 1 }, { easing: 'quadOut' })
            .start();
    }

    /** Всплывающее число: подъём с растворением, в конце узел удаляется. */
    public static Float(node: cc.Node, duration: number, rise: number): Promise<void> {
        if (!node) {
            return Promise.resolve();
        }
        const startX = node.x;
        const startY = node.y;
        return AnimationUtil.Play(node, () => cc.tween(node)
            .to(duration, { position: cc.v3(startX, startY + rise, 0), opacity: 0 }, { easing: 'quadOut' })
            .call(() => {
                if (node.isValid) {
                    node.destroy();
                }
            }));
    }

    /** Показ окна: затемнение проявляется, панель выезжает из уменьшенного масштаба. */
    public static ShowDialog(
        mask: cc.Node | null,
        panel: cc.Node | null,
        maskOpacity: number,
        animation?: IDialogAnimationConfig | null
    ): void {
        const config = animation || AnimationUtil.DIALOG_DEFAULTS;
        if (mask) {
            mask.opacity = 0;
            cc.tween(mask).to(config.maskFade, { opacity: maskOpacity }).start();
        }
        if (panel) {
            panel.scale = AnimationUtil.DIALOG_PANEL_OPEN_SCALE;
            panel.opacity = 0;
            cc.tween(panel)
                .to(config.openDuration, {
                    scale: AnimationUtil.DIALOG_PANEL_SCALE,
                    opacity: AnimationUtil.DIALOG_VISIBLE_OPACITY
                }, { easing: config.openEasing })
                .start();
        }
    }

    /** Скрытие окна: панель уменьшается и растворяется, затем вызывается `onHidden`. */
    public static HideDialog(
        panel: cc.Node | null,
        animation: IDialogAnimationConfig | null,
        onHidden: () => void
    ): void {
        if (!panel) {
            onHidden();
            return;
        }
        const config = animation || AnimationUtil.DIALOG_DEFAULTS;
        cc.tween(panel)
            .to(config.closeDuration, { scale: AnimationUtil.DIALOG_PANEL_CLOSE_SCALE, opacity: 0 }, { easing: config.closeEasing })
            .call(onHidden)
            .start();
    }

    public static Shake(node: cc.Node, offset: number, duration: number): cc.Tween {
        const startX = node.x;
        const step = duration / 3;
        return cc.tween(node)
            .by(step, { position: cc.v3(offset, 0, 0) })
            .by(step, { position: cc.v3(-offset * 2, 0, 0) })
            .by(step, { position: cc.v3(offset, 0, 0) })
            .call(() => {
                node.x = startX;
            });
    }

    public static PlayShake(node: cc.Node, offset: number, duration: number): Promise<void> {
        return AnimationUtil.Play(node, () => AnimationUtil.Shake(node, offset, duration));
    }
}
