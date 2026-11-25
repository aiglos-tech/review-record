import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Read from disk rather than imported, so the test checks the real manifest npm will publish.
function packageJson(): Record<string, unknown> {
  const url = new URL('../package.json', import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf8')) as Record<string, unknown>;
}

describe('package.json', () => {
  // BRIEF §2.3: `npx review-record validate <file>` must work without a clone.
  it('is publishable: not private', () => {
    const pkg = packageJson();
    expect(pkg['private'] === undefined || pkg['private'] === false).toBe(true);
  });

  // Without a `files` list npm would pack the tests, the sources and the workflow docs.
  it('ships only the bundled CLI and the schema', () => {
    // Exact, not "contains": an extra entry such as `src/` would ship code users never run.
    expect(packageJson()['files']).toEqual(['dist/', 'schema/']);
  });

  // ncc inlines every import into dist/, so the published CLI needs nothing at run time.
  // A runtime dependency would only make `npx review-record` download packages it never loads.
  it('has no runtime dependencies', () => {
    const deps = packageJson()['dependencies'];
    expect(deps === undefined || Object.keys(deps as object).length === 0).toBe(true);
  });
});
