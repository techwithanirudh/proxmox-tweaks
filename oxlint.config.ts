import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";

export default defineConfig({
  env: core.env,
  extends: [core],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    // Programs for the browser that the checks put together from several files.
    "tests/**/*.js",
    // Written by tools/types.
    "src/scripts/types/ext.d.ts",
    "src/scripts/types/proxmox.d.ts",
  ],
  overrides: [
    {
      // Describes globals as they are, so the rules about how to write them don't apply.
      files: ["**/globals.d.ts"],
      rules: {
        "no-implicit-globals": "off",
        "no-redeclare": "off",
        "typescript/consistent-indexed-object-style": "off",
        "typescript/consistent-type-definitions": "off",
        "typescript/method-signature-style": "off",
      },
    },
  ],
  rules: {
    // So no function or file grows past what fits in one read again.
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

    // The fixes these suggest are wrong here: Number("11px"),
    // `value.startsWith()` on fields that Proxmox leaves empty, and dropping the copy
    // that keeps a live DOM list from shrinking while we loop over it.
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

    // TypeScript knows the globals of Ext and Proxmox. This rule does not.
    "no-undef": "off",
    // Much of Ext is only known while it runs: what a window holds, or what a server sends.
    "typescript/no-explicit-any": "off",
  },
});
