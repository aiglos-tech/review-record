// Written by hand to match schema/review-record.v1.json, which is the contract.
// A record only becomes a ReviewRecord after validateRecord has checked it.

export type ReviewerKind = 'human' | 'ai';
export type Severity = 'material' | 'advisory';

export type PullRequestRef = {
  readonly repo: string;
  readonly number: number;
  readonly head_sha: string;
};

export type Reviewer = {
  readonly name: string;
  readonly kind: ReviewerKind;
  readonly tier?: string;
};

type FindingBase = {
  readonly severity: Severity;
  readonly summary: string;
};

// A finding not fixed must say where it went (BRIEF §2.1), so the union makes a
// carded finding without a ref, or a dropped one without a reason, unrepresentable.
export type Finding =
  | (FindingBase & { readonly status: 'fixed' })
  | (FindingBase & { readonly status: 'carded'; readonly ref: string })
  | (FindingBase & { readonly status: 'dropped'; readonly reason: string });

export type FindingStatus = Finding['status'];

export type Question = {
  readonly asked_by?: string;
  readonly question: string;
  readonly answer?: string;
  readonly answered: boolean;
};

export type ReviewRecord = {
  readonly schema: 'review-record/v1';
  readonly pr: PullRequestRef;
  readonly task_ref?: string;
  readonly reviewer: Reviewer;
  readonly rounds: number;
  readonly findings: ReadonlyArray<Finding>;
  readonly questions: ReadonlyArray<Question>;
  readonly recorded_at: string;
};

// 'failure' is deliberately absent: review-record never blocks (BRIEF §1).
export type Conclusion = 'success' | 'neutral';

export type LoadResult =
  | { readonly kind: 'missing'; readonly path: string }
  | { readonly kind: 'invalid'; readonly path: string; readonly errors: ReadonlyArray<string> }
  // raw is the file text exactly as read, so the check can embed it unchanged.
  | { readonly kind: 'valid'; readonly path: string; readonly record: ReviewRecord; readonly raw: string };

// The commit the check is attached to. Built by the entry points from the event
// or the CLI's flags; prTitle feeds the task_ref fallback (BRIEF §2.1).
export type PublishTarget = {
  readonly owner: string;
  readonly repo: string;
  readonly headSha: string;
  readonly prTitle?: string;
};

// The publish payload. Kept apart from ReviewRecord (Critical Rule 2): this is
// what GitHub shows, not what the reviewer wrote.
export type CheckRunOutput = {
  readonly name: string;
  readonly headSha: string;
  readonly conclusion: Conclusion;
  readonly output: {
    readonly title: string;
    readonly summary: string;
    readonly text?: string;
  };
};
