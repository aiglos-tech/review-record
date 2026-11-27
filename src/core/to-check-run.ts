import type { CheckRunOutput, Finding, LoadResult, PublishTarget, ReviewRecord } from '../types.js';
import { CHECK_NAME, OUTPUT_LIMIT } from './constants.js';

const MAX_ERRORS = 50;
// One reviewer-written string may not crowd out the rest of the summary; the
// limit is generous for a "one line" field and the full text is in the details.
const MAX_CELL = 1_000;
const MIN_STALE_PREFIX = 7;
const TASK_IN_TITLE = /\b[A-Z][A-Z0-9]+-\d+\b/;
const EMBEDDED_NOTE = "Table truncated — the full record is in the check's details.";
const ATTESTED = 'Attested by this repository, not proven.';
// The `&` of `&name;`, `&#123;` or `&#x7b;`: the forms Markdown decodes as entities.
const CHARACTER_REFERENCE_START = /&(?=#[0-9]+;|#[xX][0-9a-fA-F]+;|[A-Za-z][A-Za-z0-9]*;)/g;
// A `\` followed by ASCII punctuation, the only place Markdown reads it as an
// escape, or ending the value, where a caller may put punctuation after it.
const ESCAPING_BACKSLASH = /\\(?=[!-/:-@[-`{-~]|$)/g;

// Record text is untrusted and lands in Markdown: a `|` would split a table
// cell and a line break would end the row, so both are neutralised. GitHub
// renders HTML in Markdown too, so a reviewer's `<details>` or `<img>` would
// become markup and could swallow the rest of the summary; escaping to entities
// shows it as written — except inside a reviewer's own backtick code span,
// where entities show literally: the trade-off the owner chose over code spans
// or stripping (TASK-010). The clip comes first so a cut never falls inside an
// entity, and `&` is escaped first so the other entities are not escaped twice.
// Only an `&` that would start a character reference is escaped: GitHub does not
// decode an entity inside an autolinked URL, so `&amp;` in a ref's query string
// would show literally and break the link (TASK-028). A bare `&` is not markup.
// A backslash before punctuation becomes an entity, before the `|` escape adds
// its own: Markdown would read it as an escape and drop it, as GitHub does with
// a reviewer's `a\|b` (TASK-019). Any other backslash is literal in Markdown, so
// it stays raw: an entity would show as `&#92;` inside a reviewer's backticks
// (TASK-030). This runs after `<` and `>`, so `\<` sees the `&` of `&lt;`. A raw
// `\` left is always followed by a non-punctuation character of the same cell,
// so it cannot pair with the `\|` or with punctuation a caller appends.
function cell(value: string): string {
  const flat = value.replace(/\r\n|\r|\n/g, ' ');
  const clipped = flat.length > MAX_CELL ? `${flat.slice(0, MAX_CELL)}…` : flat;
  return clipped
    .replace(CHARACTER_REFERENCE_START, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(ESCAPING_BACKSLASH, '&#92;')
    .replace(/\|/g, '\\|');
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

type Counts = { readonly total: number; readonly fixed: number; readonly carded: number; readonly dropped: number };

function countBySeverity(findings: ReadonlyArray<Finding>, severity: Finding['severity']): Counts {
  const matching = findings.filter((f) => f.severity === severity);
  const count = (status: Finding['status']): number => matching.filter((f) => f.status === status).length;
  return { total: matching.length, fixed: count('fixed'), carded: count('carded'), dropped: count('dropped') };
}

// Where an unfixed finding went: the card that will fix it, or why it will not
// be fixed. Raw text; every caller passes it through cell().
function destinationOf(finding: Finding): string | undefined {
  switch (finding.status) {
    case 'fixed':
      return undefined;
    case 'carded':
      return finding.ref;
    case 'dropped':
      return finding.reason;
  }
}

function isStale(recordSha: string, headSha: string): boolean {
  // A short prefix could match an unrelated commit, so under 7 characters
  // (git's shortest default abbreviation) the review cannot be tied to the head.
  if (recordSha.length < MIN_STALE_PREFIX) return true;
  return !headSha.toLowerCase().startsWith(recordSha.toLowerCase());
}

// Worth asking GitHub what changed since the reviewed commit only when the
// review is stale by SHA and the SHA is long enough to name one commit: no
// extra call on the common path, and none for a prefix that is stale anyway.
export function needsCompare(recordSha: string, headSha: string): boolean {
  return recordSha.length >= MIN_STALE_PREFIX && isStale(recordSha, headSha);
}

function taskOf(record: ReviewRecord, target: PublishTarget): string {
  if (record.task_ref !== undefined && record.task_ref !== '') return cell(record.task_ref);
  const fromTitle = target.prTitle === undefined ? null : TASK_IN_TITLE.exec(target.prTitle);
  return fromTitle === null ? '—' : `${fromTitle[0]} (from PR title)`;
}

function warningsOf(record: ReviewRecord, target: PublishTarget, recordOnlySince: boolean): ReadonlyArray<string> {
  const expectedRepo = `${target.owner}/${target.repo}`;
  // Warnings only: a stale or misaddressed record is still shown, never blocked.
  const stale = isStale(record.pr.head_sha, target.headSha) && !recordOnlySince
    ? [`> **Stale review:** the record reviewed commit ${cell(record.pr.head_sha)}, but this pull request's head is ${cell(target.headSha)}. Changes after the reviewed commit were not covered.`]
    : [];
  const mismatch = record.pr.repo.toLowerCase() !== expectedRepo.toLowerCase()
    ? [`> **Different repository:** the record names ${cell(record.pr.repo)}, but this check is on ${cell(expectedRepo)}.`]
    : [];
  return [...stale, ...mismatch];
}

function digest(record: ReviewRecord): string {
  const material = countBySeverity(record.findings, 'material');
  const advisory = countBySeverity(record.findings, 'advisory');
  const answered = record.questions.filter((q) => q.answered).length;
  return [
    plural(record.rounds, 'round'),
    `${material.total} material (${material.fixed} fixed)`,
    `${advisory.total} advisory`,
    `${answered}/${record.questions.length} questions answered`,
  ].join(' · ');
}

function overviewTable(record: ReviewRecord, target: PublishTarget): ReadonlyArray<string> {
  const { reviewer } = record;
  const material = countBySeverity(record.findings, 'material');
  const advisory = countBySeverity(record.findings, 'advisory');
  const answered = record.questions.filter((q) => q.answered).length;
  const tier = reviewer.tier === undefined ? '' : `, tier ${cell(reviewer.tier)}`;
  const counts = (c: Counts): string => `${c.total} (${c.fixed} fixed, ${c.carded} carded, ${c.dropped} dropped)`;
  return [
    '| Field | Value |',
    '|---|---|',
    `| Reviewer | ${cell(reviewer.name)} (${reviewer.kind}${tier}) |`,
    `| Rounds | ${record.rounds} |`,
    `| Material findings | ${counts(material)} |`,
    `| Advisory findings | ${counts(advisory)} |`,
    `| Questions answered | ${answered} of ${record.questions.length} |`,
    `| Task | ${taskOf(record, target)} |`,
    `| Recorded at | ${cell(record.recorded_at)} |`,
  ];
}

function join(blocks: ReadonlyArray<ReadonlyArray<string>>): string {
  return blocks.filter((b) => b.length > 0).map((b) => b.join('\n')).join('\n\n');
}

// The unfixed list and the findings table grow with the record; everything
// else is bounded. So rows are added only while the whole summary, closing
// lines included, still fits.
// The note points where the full record really is: the details when it is
// embedded there, otherwise the file itself at the reviewed head.
function truncatedNote(embedded: boolean, path: string, headSha: string): string {
  return embedded ? EMBEDDED_NOTE : `Table truncated — the record is too large to embed; read ${cell(path)} at ${cell(headSha)}.`;
}

// Committing the record after the review is not a change the review missed
// (BRIEF §2.1), so it is stated plainly rather than warned about.
function recordOnlyNote(record: ReviewRecord, recordOnlySince: boolean): ReadonlyArray<string> {
  return recordOnlySince ? [`Reviewed commit ${cell(record.pr.head_sha)}; the only later change is the record file.`] : [];
}

function validSummary(record: ReviewRecord, target: PublishTarget, truncated: string, recordOnlySince: boolean): string {
  const fixedPart = [warningsOf(record, target, recordOnlySince), recordOnlyNote(record, recordOnlySince), overviewTable(record, target)];
  const unfixed = record.findings.filter((f) => f.severity === 'material' && f.status !== 'fixed');
  const unfixedRows = unfixed.map((f) => `- ${cell(f.summary)} — ${f.status}: ${cell(destinationOf(f) ?? '')}`);
  const detailRows = record.findings.map((f) => {
    const destination = destinationOf(f);
    return `| ${f.severity} | ${f.status} | ${destination === undefined ? '—' : cell(destination)} | ${cell(f.summary)} |`;
  });
  const unfixedHead = ['**Material findings not fixed**'];
  const detailHead = ['| Severity | Status | Ref / reason | Summary |', '|---|---|---|---|'];

  const build = (u: number, d: number, isTruncated: boolean): string => join([
    ...fixedPart,
    unfixed.length > 0 ? [...unfixedHead, ...unfixedRows.slice(0, u)] : [],
    record.findings.length > 0 ? [...detailHead, ...detailRows.slice(0, d)] : [],
    isTruncated ? [truncated] : [],
    [ATTESTED],
  ]);

  const full = build(unfixedRows.length, detailRows.length, false);
  if (full.length <= OUTPUT_LIMIT) return full;

  // Each row costs its length plus one newline; fill the unfixed list first,
  // since an unfixed material finding is the one thing BRIEF §2.1 says must be visible.
  let budget = OUTPUT_LIMIT - build(0, 0, true).length;
  let u = 0;
  while (u < unfixedRows.length && budget >= (unfixedRows[u]?.length ?? 0) + 1) {
    budget -= (unfixedRows[u]?.length ?? 0) + 1;
    u += 1;
  }
  let d = 0;
  while (u === unfixedRows.length && d < detailRows.length && budget >= (detailRows[d]?.length ?? 0) + 1) {
    budget -= (detailRows[d]?.length ?? 0) + 1;
    d += 1;
  }
  return build(u, d, true);
}

type ValidText = { readonly text: string; readonly embedded: boolean };

function validText(raw: string, path: string, headSha: string): ValidText {
  // A leading BOM is the file's encoding marker, not record content; embedded,
  // it would sit inside the fence and make the block unparseable as JSON.
  const body = raw.startsWith('\uFEFF') ? raw.slice(1) : raw;
  // The body alone over the limit can never be embedded, so skip the scan.
  if (body.length > OUTPUT_LIMIT) return { text: tooLarge(body.length, path, headSha), embedded: false };
  // A loop, not Math.max(...runs): spreading every run as one argument each
  // can overflow the stack, and the core must not throw.
  let longestRun = 0;
  for (const run of body.match(/`+/g) ?? []) longestRun = Math.max(longestRun, run.length);
  // A fence longer than any backtick run in the content cannot be closed by it.
  const fence = '`'.repeat(Math.max(3, longestRun + 1));
  const text = `${fence}json\n${body}${body.endsWith('\n') ? '' : '\n'}${fence}`;
  return text.length <= OUTPUT_LIMIT
    ? { text, embedded: true }
    : { text: tooLarge(body.length, path, headSha), embedded: false };
}

function tooLarge(length: number, path: string, headSha: string): string {
  return `Record is ${length} characters, too large to embed. Read ${cell(path)} at ${cell(headSha)}.`;
}

// Every outcome maps to success or neutral: the conclusion is decided here, and
// the Conclusion type has no 'failure' to return (BRIEF §1, the never-block rule).
// recordOnlySince is a fact the caller read from GitHub: the only change between
// the record's head_sha and the head is the record file. It stays a parameter,
// not a PublishTarget field, because the entry points build the target and
// never know it; keeping it out also keeps this function pure.
export function toCheckRun(result: LoadResult, target: PublishTarget, recordOnlySince = false): CheckRunOutput {
  const base = { name: CHECK_NAME, headSha: target.headSha };
  switch (result.kind) {
    case 'missing':
      return {
        ...base,
        conclusion: 'neutral',
        output: {
          title: 'No review recorded',
          summary: join([
            [`No review record was found at ${cell(result.path)}.`],
            ['This check never blocks: it is neutral until a reviewer writes the record.'],
          ]),
        },
      };
    case 'invalid': {
      const shown = result.errors.slice(0, MAX_ERRORS).map((e) => `- ${cell(e)}`);
      const rest = result.errors.length - shown.length;
      return {
        ...base,
        conclusion: 'neutral',
        output: {
          title: 'Review record is invalid',
          summary: join([
            [`The review record at ${cell(result.path)} does not match schema review-record/v1:`],
            [...shown, ...(rest > 0 ? [`- …and ${rest} more`] : [])],
            ['This check never blocks: it is neutral until the record is fixed.'],
          ]),
        },
      };
    }
    case 'valid': {
      // The text is decided first: the summary's truncation note depends on it.
      const { text, embedded } = validText(result.raw, result.path, target.headSha);
      return {
        ...base,
        conclusion: 'success',
        output: {
          title: digest(result.record),
          summary: validSummary(result.record, target, truncatedNote(embedded, result.path, target.headSha), recordOnlySince),
          text,
        },
      };
    }
  }
}
