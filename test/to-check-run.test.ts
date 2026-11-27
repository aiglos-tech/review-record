import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CHECK_NAME, OUTPUT_LIMIT } from '../src/core/constants.js';
import { loadRecord } from '../src/core/load-record.js';
import { toCheckRun } from '../src/core/to-check-run.js';
import type { CheckRunOutput, LoadResult, PublishTarget, ReviewRecord } from '../src/types.js';
import { buildRecord, type RecordShape } from './support/build-record.js';

const PATH = 'review-record.json';
const HEAD = 'abc1234def5678abc1234def5678abc1234def56';
const TARGET: PublishTarget = { owner: 'owner', repo: 'name', headSha: HEAD };

function fixtureText(name: string): string {
  return readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), 'utf8');
}

// Goes through the real loader so `raw` is exactly what an entry point would pass.
async function load(text: string | undefined): Promise<LoadResult> {
  return loadRecord(PATH, async () => text);
}

async function loadShape(shape: RecordShape): Promise<LoadResult> {
  return load(JSON.stringify(shape, null, 2));
}

// Skips the loader, whose size cap would refuse these: the mapper must still
// keep its output within GitHub's limit for any valid result it is handed.
function validResult(shape: RecordShape): LoadResult {
  return { kind: 'valid', path: PATH, record: shape as unknown as ReviewRecord, raw: JSON.stringify(shape, null, 2) };
}

function withSha(sha: string, extra: RecordShape = {}): RecordShape {
  return buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: sha }, ...extra });
}

// The fenced block, as a reader of output.text would cut it out.
function fencedJson(text: string | undefined): string {
  const match = /^(`{3,})json\n([\s\S]*)\n\1$/.exec(text ?? '');
  if (match === null) throw new Error(`no fenced json block in: ${String(text).slice(0, 200)}`);
  return match[2] ?? '';
}

function hugeRecord(): RecordShape {
  // Under the loader's size cap, yet too large to embed and to fit the table.
  const findings = Array.from({ length: 1_000 }, (_, i) => ({
    severity: i % 2 === 0 ? 'material' : 'advisory',
    summary: `Finding number ${i} with enough words to take up some room in the table`,
    ...(i % 3 === 0 ? { status: 'carded', ref: `VOVO-${i}` } : { status: 'fixed' }),
  }));
  return withSha(HEAD, { findings });
}

describe('toCheckRun', () => {
  it('is success on a valid record, and output.text parses back to the input (§5.2)', async () => {
    const text = fixtureText('brief-example.json');
    const run = toCheckRun(await load(text), TARGET);
    expect(run.name).toBe(CHECK_NAME);
    expect(run.headSha).toBe(HEAD);
    expect(run.conclusion).toBe('success');
    expect(JSON.parse(fencedJson(run.output.text))).toEqual(JSON.parse(text));
  });

  it('embeds a record saved with a UTF-8 BOM so it still parses back to the input', async () => {
    const text = fixtureText('brief-example.json');
    const run = toCheckRun(await load('\uFEFF' + text), TARGET);
    expect(JSON.parse(fencedJson(run.output.text))).toEqual(JSON.parse(text));
  });

  it('titles a valid record with a one-line digest', async () => {
    const run = toCheckRun(await load(fixtureText('brief-example.json')), TARGET);
    expect(run.output.title).toBe('2 rounds · 1 material (1 fixed) · 2 advisory · 1/1 questions answered');
  });

  it('shows the summary table with the reviewer, counts and task', async () => {
    const run = toCheckRun(await load(fixtureText('brief-example.json')), TARGET);
    const summary = run.output.summary;
    expect(summary).toContain('| Reviewer | Claude Code Review (ai, tier high) |');
    expect(summary).toContain('| Rounds | 2 |');
    expect(summary).toContain('| Material findings | 1 (1 fixed, 0 carded, 0 dropped) |');
    expect(summary).toContain('| Advisory findings | 2 (0 fixed, 1 carded, 1 dropped) |');
    expect(summary).toContain('| Questions answered | 1 of 1 |');
    expect(summary).toContain('| Task | VOVO-123 |');
    expect(summary).toContain('| Recorded at | 2026-10-22T10:00:00Z |');
    expect(summary).toContain('| Severity | Status | Ref / reason | Summary |');
    expect(summary).toContain('| material | fixed | — | Discount applied twice on retry |');
    expect(summary).toContain('| advisory | carded | VOVO-131 | Retry helper has no timeout |');
    expect(summary).toContain('| advisory | dropped | Naming only, no behaviour change. | Rename helper for clarity |');
    expect(summary.trimEnd().endsWith('Attested by this repository, not proven.')).toBe(true);
  });

  it('is neutral with "No review recorded" when the file is missing (§5.3)', async () => {
    const run = toCheckRun(await load(undefined), TARGET);
    expect(run.conclusion).toBe('neutral');
    expect(run.output.title).toBe('No review recorded');
    expect(run.output.summary).toContain(PATH);
    expect(run.output.summary).toMatch(/never blocks/);
    expect(run.output.text).toBeUndefined();
  });

  it('is neutral and lists every error when the record is invalid (§5.3)', async () => {
    const result: LoadResult = { kind: 'invalid', path: PATH, errors: ['/rounds must be >= 1', '/pr must have required property \'repo\''] };
    const run = toCheckRun(result, TARGET);
    expect(run.conclusion).toBe('neutral');
    expect(run.output.title).toBe('Review record is invalid');
    // Escaped like all record-derived text; GitHub displays it as `>=`.
    expect(run.output.summary).toContain('- /rounds must be &gt;= 1');
    expect(run.output.summary).toContain("- /pr must have required property 'repo'");
  });

  it('caps the invalid list at 50 errors with a count of the rest', () => {
    const errors = Array.from({ length: 70 }, (_, i) => `/findings/${i} is wrong`);
    const run = toCheckRun({ kind: 'invalid', path: PATH, errors }, TARGET);
    expect(run.output.summary).toContain('- /findings/49 is wrong');
    expect(run.output.summary).not.toContain('- /findings/50 is wrong');
    expect(run.output.summary).toContain('…and 20 more');
  });

  it('warns that the review is stale when head_sha does not prefix the head (§5.4)', async () => {
    const run = toCheckRun(await loadShape(withSha('0000000deadbeef')), TARGET);
    expect(run.conclusion).toBe('success');
    expect(run.output.summary).toMatch(/stale/i);
    expect(run.output.summary).toContain('0000000deadbeef');
    expect(run.output.summary).toContain(HEAD);
  });

  it('warns that the brief example is stale', async () => {
    const run = toCheckRun(await load(fixtureText('brief-example.json')), TARGET);
    expect(run.output.summary).toMatch(/stale/i);
  });

  it('does not warn on a matching full SHA, a 7-character prefix, or a different case', async () => {
    for (const sha of [HEAD, HEAD.slice(0, 7), HEAD.toUpperCase()]) {
      const run = toCheckRun(await loadShape(withSha(sha)), TARGET);
      expect(run.output.summary, sha).not.toMatch(/stale/i);
    }
  });

  it('treats a prefix shorter than 7 characters as stale', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD.slice(0, 6))), TARGET);
    expect(run.output.summary).toMatch(/stale/i);
  });

  it('warns on a repo mismatch, case-insensitively, and stays success', async () => {
    const other = toCheckRun(await loadShape(buildRecord({ pr: { repo: 'someone/else', number: 1, head_sha: HEAD } })), TARGET);
    expect(other.conclusion).toBe('success');
    expect(other.output.summary).toContain('someone/else');
    expect(other.output.summary).toMatch(/different repository/i);
    const sameRepo = toCheckRun(await loadShape(buildRecord({ pr: { repo: 'Owner/Name', number: 1, head_sha: HEAD } })), TARGET);
    expect(sameRepo.output.summary).not.toMatch(/different repository/i);
  });

  it('lists material findings left unfixed, each with its ref or reason', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      findings: [
        { severity: 'material', summary: 'Race on retry', status: 'carded', ref: 'VOVO-131' },
        { severity: 'material', summary: 'Fixed thing', status: 'fixed' },
        { severity: 'material', summary: 'Legacy path', status: 'dropped', reason: 'Removed next release.' },
        { severity: 'advisory', summary: 'Naming', status: 'dropped', reason: 'Style only.' },
      ],
    })), TARGET);
    const summary = run.output.summary;
    expect(summary).toContain('Material findings not fixed');
    expect(summary).toContain('- Race on retry — carded: VOVO-131');
    expect(summary).toContain('- Legacy path — dropped: Removed next release.');
    expect(summary).not.toContain('- Fixed thing');
    expect(summary).not.toContain('- Naming');
    expect(summary).toContain('| Material findings | 3 (1 fixed, 1 carded, 1 dropped) |');
    expect(summary).toContain('| Advisory findings | 1 (0 fixed, 0 carded, 1 dropped) |');
  });

  it('neutralises | and line breaks in a ref or reason', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      findings: [{ severity: 'material', summary: 's', status: 'dropped', reason: 'a | b\nc' }],
    })), TARGET);
    expect(run.output.summary).toContain('- s — dropped: a \\| b c');
    expect(run.output.summary).toContain('| material | dropped | a \\| b c | s |');
  });

  it('has no unfixed section when every material finding is fixed', async () => {
    const run = toCheckRun(await load(fixtureText('brief-example.json')), TARGET);
    expect(run.output.summary).not.toContain('Material findings not fixed');
  });

  it('reads the task from the PR title when task_ref is absent', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD)), { ...TARGET, prTitle: 'VOVO-77 fix login' });
    expect(run.output.summary).toContain('| Task | VOVO-77 (from PR title) |');
  });

  it('shows — for the task when neither task_ref nor a key in the title exists', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD)), { ...TARGET, prTitle: 'fix login' });
    expect(run.output.summary).toContain('| Task | — |');
  });

  it('renders a summary with |, a newline and four backticks without breaking the table or fence', async () => {
    const nasty = 'a | b\nc\r\nd ```` e';
    const shape = withSha(HEAD, {
      reviewer: { name: 'Eve | x\ny', kind: 'human' },
      findings: [{ severity: 'advisory', summary: nasty, status: 'fixed' }],
    });
    const run = toCheckRun(await loadShape(shape), TARGET);
    expect(run.output.summary).toContain('| advisory | fixed | — | a \\| b c d ```` e |');
    expect(run.output.summary).toContain('| Reviewer | Eve \\| x y (human) |');
    // The fence is longer than any backtick run, so the block still parses back.
    expect(JSON.parse(fencedJson(run.output.text))).toEqual(shape);
    expect(run.output.text?.startsWith('`````json\n')).toBe(true);
  });

  it('shows HTML in record text as written, so it cannot hide the rows after it', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      reviewer: { name: 'Eve <details>', kind: 'human' },
      findings: [
        { severity: 'material', summary: 'Missing alt on <img src=x onerror=alert(1)>', status: 'carded', ref: '<b>VOVO-1' },
        { severity: 'advisory', summary: 'Second finding', status: 'dropped', reason: 'a <!-- b' },
      ],
    })), TARGET);
    const summary = run.output.summary;
    // The summary's own markup uses no `<`, so any `<` would be the record's.
    expect(summary).not.toContain('<');
    expect(summary).toContain('| Reviewer | Eve &lt;details&gt; (human) |');
    expect(summary).toContain('| material | carded | &lt;b&gt;VOVO-1 | Missing alt on &lt;img src=x onerror=alert(1)&gt; |');
    expect(summary).toContain('| advisory | dropped | a &lt;!-- b | Second finding |');
    expect(summary).toContain('- Missing alt on &lt;img src=x onerror=alert(1)&gt; — carded: &lt;b&gt;VOVO-1');
  });

  it('escapes an existing entity, so the text displays exactly as written', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      findings: [{ severity: 'advisory', summary: 'Use &amp; not & | x', status: 'fixed' }],
    })), TARGET);
    expect(run.output.summary).toContain('| advisory | fixed | — | Use &amp;amp; not & \\| x |');
  });

  it('keeps a bare & raw, so a ref URL with a query string links to the right address', async () => {
    const ref = 'https://example.com/issues?q=a&label=bug';
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      findings: [
        { severity: 'material', summary: 'Query & entity', status: 'carded', ref },
        { severity: 'advisory', summary: 'Typed &lt;b&gt; literally', status: 'fixed' },
      ],
    })), TARGET);
    const summary = run.output.summary;
    expect(summary).toContain(`| material | carded | ${ref} | Query & entity |`);
    expect(summary).not.toContain('&amp;label');
    // An entity the reviewer typed is still escaped, so it shows as written.
    expect(summary).toContain('| advisory | fixed | — | Typed &amp;lt;b&amp;gt; literally |');
  });

  it('keeps a backslash before a pipe as written, in one cell', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      findings: [{ severity: 'advisory', summary: 'a\\|b', status: 'fixed' }],
    })), TARGET);
    // GitHub drops a raw backslash before an escaped pipe; as an entity it shows.
    const row = run.output.summary.split('\n').find((line) => line.startsWith('| advisory |'));
    expect(row).toBe('| advisory | fixed | — | a&#92;\\|b |');
    // Four cells: GFM pairs a backslash with the character after it, so once the
    // pairs are removed only the row's own five delimiters are left.
    expect(row?.replace(/\\./g, '').split('|')).toHaveLength(6);
  });

  // GFM does not decode entities inside a code span, so a backslash Markdown
  // would read literally anyway stays raw; one before punctuation is an escape
  // and must become an entity to show (TASK-030).
  it.each([
    ['use `a\\d+` here', 'use `a\\d+` here'],
    ['`C:\\Users\\x`', '`C:\\Users\\x`'],
    ['a\\*b', 'a&#92;*b'],
    ['a\\\\b', 'a&#92;\\b'],
    ['\\<b>', '&#92;&lt;b&gt;'],
    ['a\\|b', 'a&#92;\\|b'],
  ])('escapes a backslash only before punctuation: %s', async (summary, expected) => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      findings: [{ severity: 'advisory', summary, status: 'fixed' }],
    })), TARGET);
    const row = run.output.summary.split('\n').find((line) => line.startsWith('| advisory |'));
    expect(row).toBe(`| advisory | fixed | — | ${expected} |`);
    expect(row?.replace(/\\./g, '').split('|')).toHaveLength(6);
  });

  it('keeps a backslash that ends a cell, though the caller puts punctuation after it', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      reviewer: { name: 'R', kind: 'ai', tier: 'high\\' },
    })), TARGET);
    // Raw, the `)` the overview row adds after the tier would make `\)` an escape.
    expect(run.output.summary).toContain('| Reviewer | R (ai, tier high&#92;) |');
  });

  it('never cuts a long cell inside an entity', async () => {
    const run = toCheckRun(await loadShape(withSha(HEAD, {
      findings: [{ severity: 'advisory', summary: '<'.repeat(2_000), status: 'fixed' }],
    })), TARGET);
    expect(run.output.summary).toContain(`| ${'&lt;'.repeat(1_000)}… |`);
  });

  it('escapes HTML in the target repo and head SHA the warnings quote', async () => {
    const target: PublishTarget = { owner: '<b>x', repo: 'y</b>', headSha: '<i>deadbeef' };
    const run = toCheckRun(await loadShape(withSha('abc1234', { pr: { repo: 'owner/name', number: 1, head_sha: 'abc1234' } })), target);
    expect(run.output.summary).not.toContain('<');
    expect(run.output.summary).toContain('this check is on &lt;b&gt;x/y&lt;/b&gt;.');
    expect(run.output.summary).toContain("this pull request's head is &lt;i&gt;deadbeef.");
  });

  it('escapes HTML in the path and head SHA of the too-large note and the truncation note', () => {
    const shape = hugeRecord();
    const result: LoadResult = { kind: 'valid', path: '<x>.json', record: shape as unknown as ReviewRecord, raw: JSON.stringify(shape, null, 2) };
    const run = toCheckRun(result, { ...TARGET, headSha: '<i>' });
    expect(run.output.text).not.toContain('<');
    expect(run.output.text).toContain('Read &lt;x&gt;.json at &lt;i&gt;.');
    expect(run.output.summary).not.toContain('<');
    expect(run.output.summary).toContain('read &lt;x&gt;.json at &lt;i&gt;.');
  });

  it('returns the too-large note, not a throw, for a multi-megabyte record full of backtick runs', async () => {
    const findings = Array.from({ length: 70_000 }, () => ({ severity: 'advisory', summary: '`a` `b` `c`', status: 'fixed' }));
    const run = toCheckRun(validResult(withSha(HEAD, { findings })), TARGET);
    expect(run.conclusion).toBe('success');
    expect(run.output.text).toMatch(/too large to embed/);
  });

  it('keeps summary and text within the limit for a huge record, with the truncation note', async () => {
    const result = await loadShape(hugeRecord());
    if (result.kind !== 'valid') throw new Error('huge record should be valid');
    expect(result.raw.length).toBeGreaterThan(OUTPUT_LIMIT);
    const run = toCheckRun(result, TARGET);
    expect(run.output.summary.length).toBeLessThanOrEqual(OUTPUT_LIMIT);
    expect(run.output.text?.length ?? 0).toBeLessThanOrEqual(OUTPUT_LIMIT);
    // The record is not in the details, so the note must not send the reader there.
    expect(run.output.summary).toContain(`Table truncated — the record is too large to embed; read ${PATH} at ${HEAD}.`);
    expect(run.output.summary).not.toContain("the full record is in the check's details");
    expect(run.output.summary.trimEnd().endsWith('Attested by this repository, not proven.')).toBe(true);
    expect(run.output.text).toBe(`Record is ${result.raw.length} characters, too large to embed. Read ${PATH} at ${HEAD}.`);
  });

  it('says the full record is in the details when the table is truncated but the record is embedded', async () => {
    // Unfixed material findings appear twice in the summary (the list and the
    // table) but once in the file, so the table can overflow while the record fits.
    const findings = Array.from({ length: 40 }, (_, i) => ({
      severity: 'material', summary: `${i} ${'w'.repeat(900)}`, status: 'carded', ref: `VOVO-${i}`,
    }));
    const result = await load(JSON.stringify(withSha(HEAD, { findings })));
    if (result.kind !== 'valid') throw new Error('record should be valid');
    const run = toCheckRun(result, TARGET);
    expect(run.output.summary).toContain("Table truncated — the full record is in the check's details.");
    expect(JSON.parse(fencedJson(run.output.text))).toEqual(JSON.parse(result.raw));
  });

  it('keeps the summary within the limit when a single field is huge', async () => {
    const run = toCheckRun(validResult(withSha(HEAD, { reviewer: { name: 'x'.repeat(200_000), kind: 'ai' }, task_ref: 'y'.repeat(200_000) })), TARGET);
    expect(run.output.summary.length).toBeLessThanOrEqual(OUTPUT_LIMIT);
  });

  it('never concludes failure, whatever the input (§5.5)', async () => {
    const inputs: ReadonlyArray<LoadResult> = [
      await load(undefined),
      await load('{ not json'),
      await load(fixtureText('invalid-rounds-zero.json')),
      await load(fixtureText('brief-example.json')),
      await loadShape(withSha('0000000')),
      await loadShape(buildRecord({ pr: { repo: 'someone/else', number: 1, head_sha: HEAD } })),
      await loadShape(hugeRecord()),
    ];
    const conclusions = inputs.map((r): CheckRunOutput['conclusion'] => toCheckRun(r, TARGET).conclusion);
    for (const c of conclusions) {
      expect(['success', 'neutral']).toContain(c);
      expect(c as string).not.toBe('failure');
    }
  });
});
