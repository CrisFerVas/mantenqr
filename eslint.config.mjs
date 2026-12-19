// Análisis estático del código de la app (npm run lint)
import globals from "globals";
export default [
  {
    files: ["src/app.js", "src/sw.js"],
    languageOptions: {
      ecmaVersion: 2023, sourceType: "script",
      globals: { ...globals.browser, ...globals.serviceworker, supabase: "readonly", qrcode: "readonly", XLSX: "readonly", MANTENQR_CONFIG: "readonly", PLANTILLAS_BASE: "readonly", MANTENQR_VERSION: "readonly" },
    },
    rules: {
      "no-undef": "error", "no-redeclare": "error", "no-dupe-keys": "error", "no-unreachable": "error",
      "no-self-assign": "error", "no-unsafe-finally": "error", "no-fallthrough": "error",
      // las funciones globales se llaman desde los onclick del HTML generado
      "no-unused-vars": ["error", { vars: "local", args: "none", caughtErrors: "none", ignoreRestSiblings: true }],
      "eqeqeq": ["error", "smart"], "no-useless-escape": "error", "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
  {
    files: ["tests/**/*.mjs"],
    languageOptions: { ecmaVersion: 2023, sourceType: "module", globals: { ...globals.node, ...globals.browser } },
    // el código dentro de page.evaluate() usa las variables globales de la app
    rules: { "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }] },
  },
];
