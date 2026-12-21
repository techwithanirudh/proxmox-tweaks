import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";

export default defineConfig({
  env: core.env,
  extends: [core],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "tests/**/*.js",
    "src/scripts/types/ext.d.ts",
    "src/scripts/types/proxmox.d.ts",
  ],
  overrides: [
    {
      // Still to type. The generated .d.ts files are ignored above.
      files: [
        "src/scripts/dialogs/**",
        "src/scripts/lib/ext.ts",
        "src/scripts/tables/**",
        "src/scripts/types/**",
        "tools/**",
      ],
      rules: { "typescript/no-explicit-any": "off" },
    },
    {
      files: ["**/globals.d.ts"],
      rules: {
        "no-implicit-globals": "off",
        "no-redeclare": "off",
        "typescript/consistent-indexed-object-style": "off",
        "typescript/consistent-type-definitions": "off",
        // An empty interface that extends a class adds a mixin's members to it.
        "typescript/no-empty-interface": "off",
        "typescript/no-empty-object-type": "off",
        "typescript/method-signature-style": "off",
      },
    },
  ],
  rules: {
    complexity: ["error", 20],
    "max-depth": ["error", 3],
    "max-lines": ["error", 400],
    "max-lines-per-function": ["error", 100],
    "no-nested-ternary": "error",

    eqeqeq: ["error", "always", { null: "ignore" }],
    "no-eq-null": "off",

    // Ext finds the parent method through `arguments` and a plain function's caller.
    "func-names": "off",
    "func-style": "off",
    "prefer-rest-params": "off",
    "unicorn/prefer-reflect-apply": "off",
    "unicorn/prefer-spread": "off",

    "no-use-before-define": ["error", { functions: false, variables: false }],

    "unicorn/no-useless-spread": "off",
    "unicorn/prefer-number-coercion": "off",
    "unicorn/prefer-string-starts-ends-with": "off",
    "unicorn/text-encoding-identifier-case": "off",

    "no-await-in-loop": "off",
    "no-empty-function": ["error", { allow: ["arrowFunctions"] }],
    "no-inline-comments": "off",
    "no-plusplus": "off",
    "no-void": "off",
    "one-var": ["error", "never"],
    "prefer-destructuring": "off",
    "prefer-named-capture-group": "off",
    "promise/avoid-new": "off",
    "require-unicode-regexp": "off",
    "sort-vars": "off",
    "unicorn/consistent-function-scoping": "off",
    "unicorn/import-style": "off",
    "unicorn/no-array-for-each": "off",
    "unicorn/no-array-reduce": "off",
    "unicorn/no-array-sort": "off",
    "unicorn/no-this-assignment": "off",
    "unicorn/no-unreadable-array-destructuring": "off",
    "unicorn/prefer-add-event-listener": "off",

    "no-undef": "off",
  },
});
