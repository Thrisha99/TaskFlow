
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({

    plugins: [react()],

    test: {

        environment: 'jsdom',

        setupFiles: ['./src/test/setup.js'],

        globals: true,

        clearMocks: true,

        coverage: {

            provider: 'v8',

            reporter: [
                'text',
                'html',
                'json-summary',
                'lcov'
            ],

            reportsDirectory: './coverage',

            include: [
                'src/**/*.{js,jsx}'
            ],

            exclude: [
                '**/*.test.{js,jsx}',
                '**/*.spec.{js,jsx}',
                'src/test/**',
                'src/tests/**',
                'src/main.jsx',
                '**/node_modules/**'
            ],

            clean: true

        }

    }

});
