# Contributing

Thanks for helping improve the Qeet Pay React SDK.

## Ground rules

- **`react` is a peer dependency** — never bundle it. Keep runtime dependencies at
  zero (the browser provides `fetch`).
- **No `@qeetrix/ui` dependency.** The built-in components must stay dependency-free
  so external teams can install the SDK without the design system. The richer,
  design-system-styled checkout lives in the Qeet Pay console.
- **Browser-safe auth.** Prefer a publishable/checkout key (or a short-lived key via
  `getToken`) — never ship a full secret key (`qp_live_…`) in browser code.
- **Money is integer minor units (paise).** Never do float math on money — carry it
  on `*Minor` fields and format with `formatMoney`.
- **Imports.** Use the `@/*` path alias for cross-directory imports (not `../../`);
  keep `./sibling` for same-directory imports and the `.js` extension.
- Follow the Rules of Hooks; `eslint-plugin-react-hooks` is enforced.
- Run `bun run check` (typecheck + lint + test) before pushing.

## Adding a hook

1. Add the hook under `src/hooks/`, using `useClient()` to reach the client.
2. Return a stable shape (`{ data, loading, error, refetch }`; mutations add `reset`);
   clean up in the effect's teardown; memoize callbacks with `useCallback`.
3. Add any new client method to `src/client/client.ts` (and its wire types to
   `src/types.ts`).
4. Re-export from `src/hooks/index.ts` and `src/index.ts`.
5. Add a `test/*.test.tsx` using `@testing-library/react` `renderHook` with a
   `QeetPayProvider` wrapper and a stubbed `fetch`.

## Releasing

Bump `package.json`, update the changelog, tag `vX.Y.Z`, and push the tag — the
release workflow runs `check` + `build` and publishes to npm.
