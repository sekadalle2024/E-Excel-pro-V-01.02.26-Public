export default {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/tests', '<rootDir>/src'],
    testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
    transform: {
        '^.+\\.ts$': 'ts-jest',
    },
    collectCoverageFrom: [
        'src/**/*.ts',
        '!src/**/*.d.ts',
        '!src/**/*.test.ts',
        '!src/**/*.spec.ts',
        '!src/taskpane/**/*',
    ],
    coverageThreshold: {
        global: {
            branches: 80,
            functions: 80,
            lines: 80,
            statements: 80,
        },
    },
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
        '^@/components/(.*)$': '<rootDir>/src/taskpane/components/$1',
        '^@/services/(.*)$': '<rootDir>/src/taskpane/services/$1',
        '^@/hooks/(.*)$': '<rootDir>/src/taskpane/hooks/$1',
        '^@/types/(.*)$': '<rootDir>/src/shared/types/$1',
        '^@/utils/(.*)$': '<rootDir>/src/shared/utils/$1',
        '^@/server/(.*)$': '<rootDir>/src/server/$1',
    },
    setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
};
