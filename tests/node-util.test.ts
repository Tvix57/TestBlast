import { NodeUtil } from '../assets/scripts/game/ui/NodeUtil';

describe('NodeUtil: удаление узла', () => {
    it('невалидный узел не трогается', () => {
        const node: any = { isValid: false, parent: {}, removeFromParent: jest.fn(), destroy: jest.fn() };

        NodeUtil.Destroy(node);

        expect(node.removeFromParent).not.toHaveBeenCalled();
        expect(node.destroy).not.toHaveBeenCalled();
    });

    it('узел без родителя удаляется', () => {
        const node: any = { isValid: true, parent: null, removeFromParent: jest.fn(), destroy: jest.fn() };

        NodeUtil.Destroy(node);

        expect(node.removeFromParent).not.toHaveBeenCalled();
        expect(node.destroy).toHaveBeenCalledTimes(1);
    });

    it('узел в иерархии сначала открепляется от родителя', () => {
        const order: string[] = [];
        const node: any = {
            isValid: true,
            parent: {},
            removeFromParent: () => order.push('remove'),
            destroy: () => order.push('destroy')
        };

        NodeUtil.Destroy(node);

        expect(order).toEqual(['remove', 'destroy']);
    });

    it('отсутствующий узел — не ошибка', () => {
        expect(() => NodeUtil.Destroy(null)).not.toThrow();
    });
});
