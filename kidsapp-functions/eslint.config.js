import eslint from "@eslint/js"
import tseslint from "typescript-eslint"

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { args: "none" }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "TSEnumDeclaration",
          message: "Use `as const` objects instead of enums (GraalVM compat)",
        },
        {
          selector: "TSModuleDeclaration",
          message: "Namespaces emit runtime code incompatible with GraalVM",
        },
        {
          selector: "ClassDeclaration",
          message: "Use arrow functions, not classes",
        },
        {
          selector: "AwaitExpression",
          message: "async/await is not supported — SDK methods are synchronous",
        },
        {
          selector: "ImportExpression",
          message: "Dynamic import() not available in GraalVM eval",
        },
        {
          selector: "FunctionDeclaration",
          message: "Use arrow functions, not function declarations",
        },
        {
          selector:
            "ForStatement, ForInStatement, ForOfStatement, WhileStatement, DoWhileStatement",
          message:
            "Use functional iteration (.map/.filter/.reduce/.forEach) instead of loops",
        },
      ],
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message:
            "fetch is not available in the platform runtime — use context.http instead",
        },
        {
          name: "XMLHttpRequest",
          message:
            "XMLHttpRequest is not available in the platform runtime — use context.http instead",
        },
        {
          name: "WebSocket",
          message: "WebSocket is not available in the platform runtime",
        },
        {
          name: "process",
          message:
            "process is not available in the platform runtime — use context.versionValue.get(key) for configuration",
        },
        {
          name: "setTimeout",
          message: "Timers are not available in the platform runtime",
        },
        {
          name: "setInterval",
          message: "Timers are not available in the platform runtime",
        },
        {
          name: "clearTimeout",
          message: "Timers are not available in the platform runtime",
        },
        {
          name: "clearInterval",
          message: "Timers are not available in the platform runtime",
        },
        {
          name: "setImmediate",
          message: "Timers are not available in the platform runtime",
        },
        {
          name: "queueMicrotask",
          message:
            "Task scheduling is not available in the platform runtime — handlers are synchronous",
        },
        {
          name: "require",
          message:
            "Modules cannot be loaded at runtime — only the canonical SDK imports are allowed",
        },
        {
          name: "Buffer",
          message: "Node.js Buffer is not available in the platform runtime",
        },
        {
          name: "__dirname",
          message: "There is no filesystem in the platform runtime",
        },
        {
          name: "__filename",
          message: "There is no filesystem in the platform runtime",
        },
      ],
    },
  },
  {
    files: ["**/test.ts", "**/*.test.ts"],
    rules: {
      "no-restricted-syntax": "off",
      "no-restricted-globals": "off",
    },
  }
)
