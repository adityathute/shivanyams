/* File Location: shivanyams/eslint.config.mjs
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 312c7c24b5ab1211f534ce9c2f871004d0441398
 * Both repositories are read-only references.
 */
// Cleanup Status: Clean
// Cleanup Info: Audited Next.js Core Web Vitals and TypeScript flat-config composition; preserved generated/build output ignores and project CI exclusions. Excluded only generated PDF and portrait vendor distributions; first-party workers and source remain linted.

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    ".next/**",
    ".ci/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "**/.venv/**",
    // Runtime distributions copied from dependencies by prepare-pdf-assets.mjs.
    "public/pdf-engine/vendor/**",
    "public/portrait-engine/vendor/**",
  ]),
]);

export default eslintConfig;
