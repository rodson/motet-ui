import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/.next/**',
      '**/out/**',
      'registry/public/**',
      'registry/.tmp/**',
      '**/.superpowers/**',
      'apps/docs/.source/**',
    ],
  },
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    rules: {
      // Destructuring to omit a key (`{ $schema, ...rest }`) is the idiom the registry generator uses.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      // Mount and media-query reads (portal mount flag, reduced-motion, stream completion) set state in an effect on purpose; fixing them means rewriting component logic.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
)
