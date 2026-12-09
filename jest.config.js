module.exports = {
  roots: ["<rootDir>/src"],
  transform: {
    "^.+\\.tsx?$": "ts-jest",
    // @noble/* and @scure/base 2 ship ES modules only; compile them like the sources.
    "^.+\\.js$": ["ts-jest", { tsconfig: { allowJs: true } }],
  },
  // Everything in node_modules but the ES-module-only noble and scure packages. pnpm keeps
  // them at node_modules/.pnpm/<pkg>/node_modules/@noble/..., hence the .pnpm exception.
  transformIgnorePatterns: ["/node_modules/(?!(\\.pnpm|@noble|@scure)/)"],
  modulePaths: ["<rootDir>/src"],
  testPathIgnorePatterns: ["/node_modules/"],
  // Every source file counts, imported by a test or not, and every one stays fully covered.
  collectCoverageFrom: ["src/**/*.ts", "!src/**/*.spec.ts"],
  coverageThreshold: {
    global: { statements: 100, branches: 100, functions: 100, lines: 100 },
  },
  fakeTimers: {
    enableGlobally: true,
  },
}
