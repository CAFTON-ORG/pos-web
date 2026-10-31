import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // UI comes from components/ui (shadcn), styled through theme tokens (AGENTS.md). Outside it,
  // hand-rolled controls and raw colors are errors. A raw element passed as a shadcn component's
  // `render` (e.g. <Item render={<button />}>) is how they compose, so that's allowed.
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXElement:not(JSXAttribute JSXElement) > JSXOpeningElement[name.name=/^(button|select|textarea|details|summary|kbd|hr|dialog|table)$/]",
          message:
            "Use the shadcn component from @/components/ui (Button, Select, Textarea, Collapsible, Kbd, Separator, Dialog, Table).",
        },
        {
          selector:
            "Literal[value=/(^|[\s:])(bg|text|border|ring|outline|fill|stroke|from|to)-(red|green|emerald|amber|yellow|orange|blue|sky|rose|violet|lime|teal|cyan|indigo|purple|pink|slate|gray|zinc|stone|neutral)-[0-9]{2,3}|\[#[0-9a-fA-F]{3,8}\]/]",
          message: "Use a theme token (bg-primary, text-muted-foreground, text-success, text-warning…) instead of a raw color.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
