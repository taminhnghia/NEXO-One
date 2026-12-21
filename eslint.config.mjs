import securityRules from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'server/**/*', 'api/**/*', 'tests/**/*'],
  },
  {
    ...securityRules.configs['flat/recommended'],
    files: ['DRAFT_firestore.rules', 'firestore.rules'],
  },
];
