// ESLint 9 flat config. Applies to new/repo tooling files; legacy frontend files are excluded
// until Stage 3 migration. Install tools with: npm install -D eslint prettier typescript
// (deferred while the legacy dependency tree is still in place).
export default [
    {
        ignores: [
            'node_modules/**',
            'bower_components/**',
            'libs/**',
            'docs/**',
            'css/**',
            'fonts/**',
            'images/**',
            'main.js',
            'vendors.js',
            'tests/fixtures/**'
        ]
    },
    {
        files: ['tests/**/*.js', 'scripts/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: {
                require: 'readonly',
                module: 'readonly',
                exports: 'readonly',
                __dirname: 'readonly',
                process: 'readonly',
                console: 'readonly',
                Buffer: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
                setInterval: 'readonly',
                clearInterval: 'readonly',
                fetch: 'readonly',
                WebSocket: 'readonly',
                URL: 'readonly'
            }
        },
        rules: {
            'no-unused-vars': ['warn', { args: 'none' }],
            'no-undef': 'error'
        }
    }
];
