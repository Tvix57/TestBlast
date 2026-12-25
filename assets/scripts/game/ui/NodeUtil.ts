// См. docs/architecture/game/tile-and-ui.md#ui-utils
export class NodeUtil {
    public static Destroy(node: cc.Node | null): void {
        if (!node || !node.isValid) {
            return;
        }
        if (node.parent) {
            node.removeFromParent();
        }
        node.destroy();
    }
}
