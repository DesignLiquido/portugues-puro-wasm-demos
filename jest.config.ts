import type { Config } from '@jest/types';

export default async (): Promise<Config.InitialOptions> => {
    return {
        verbose: true,
        preset: 'ts-jest',
        testEnvironment: 'node',
        moduleNameMapper: {
            '^@designliquido/portugues-puro$': '<rootDir>/../portugues-puro/dist/index',
            '^@designliquido/portugues-puro/(.*)$': '<rootDir>/../portugues-puro/dist/$1',
            '^@designliquido/portugues-puro-wasm$': '<rootDir>/../portugues-puro-wasm/dist/index',
            '^@designliquido/portugues-puro-wasm/(.*)$': '<rootDir>/../portugues-puro-wasm/dist/$1',
            '^@designliquido/portugues-puro-llvm$': '<rootDir>/../portugues-puro-llvm/dist/index',
            '^@designliquido/portugues-puro-llvm/(.*)$': '<rootDir>/../portugues-puro-llvm/dist/$1'
        }
    };
};
