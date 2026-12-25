/** Автотесты логики (assets/scripts/core) — движок Cocos не нужен. */
/** @type {import('jest').Config} */
module.exports = {
    testEnvironment: 'node',
    roots: ['<rootDir>/tests'],
    /** Минимальный `cc` для тестов чистой логики компонентов (без движка). */
    setupFiles: ['<rootDir>/tests/cc-stub.js'],
    clearMocks: true,
    transform: {
        '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.test.json' }]
    },
    moduleFileExtensions: ['ts', 'js', 'json'],
    collectCoverageFrom: [
        'assets/scripts/core/**/*.ts',
        'assets/scripts/game/layout/**/*.ts',
        'assets/scripts/game/TileUtil.ts',
        'assets/scripts/game/tile/**/*.ts',
        'assets/scripts/game/controllers/TileStage.ts',
        'assets/scripts/game/controllers/BoardController.ts',
        'assets/scripts/game/controllers/BoardActivityMachine.ts',
        'assets/scripts/game/controllers/MatchFlow.ts',
        'assets/scripts/game/controllers/MatchTicker.ts',
        'assets/scripts/game/controllers/MainSceneController.ts',
        'assets/scripts/game/GameController.ts',
        'assets/scripts/game/dialogs/DialogsController.ts',
        'assets/scripts/game/ui/**/*.ts',
        'assets/scripts/game/controllers/steps/**/*.ts'
    ],
    coverageDirectory: 'coverage',
    coverageReporters: ['text-summary', 'html'],
    coverageThreshold: {
        global: { statements: 95, branches: 90, functions: 95, lines: 95 }
    }
};
