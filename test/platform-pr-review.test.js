const { test } = require('node:test');
const assert = require('node:assert/strict');
const { run, validate, addedLines, MARKER } = require('../tools/pr-review/run.cjs');

const sha = 'a'.repeat(40);
const file = { filename: 'app/ProfileViewModel.kt', status: 'modified', additions: 1,
  patch: '@@ -3,1 +3,2 @@\n fun load() {\n+    GlobalScope.launch { save() }' };
const finding = { file: file.filename, line: 4, severity: 'CRITICAL',
  evidence: '    GlobalScope.launch { save() }', problem: 'Work outlives the ViewModel.', fix: 'Use viewModelScope.' };

function fixture(options = {}) {
  const event = { pull_request: { number: 7, user: { login: 'maintainer' },
    head: { sha, repo: { full_name: 'owner/app' } }, base: { repo: { full_name: 'owner/app' } } } };
  const env = { GITHUB_EVENT_NAME: 'pull_request', GITHUB_REPOSITORY: 'owner/app',
    REVIEW_GITHUB_TOKEN: 'github-test-secret', REVIEW_MODEL_API_KEY: 'model-test-secret', REVIEW_MODEL: 'test-model' };
  const calls = []; let prReads = 0;
  const fetchImpl = async (url, init) => {
    calls.push({ url, ...init });
    let result;
    if (url.includes('api.openai.com')) {
      if (options.modelFails) return new Response('private-provider-error', { status: 500 });
      if (options.timeout) throw new DOMException('secret timeout details', 'TimeoutError');
      result = { choices: [{ finish_reason: options.finish || 'stop',
        message: { content: options.content ?? JSON.stringify({ findings: options.findings ?? [finding] }) } }] };
    } else if (url.endsWith('/pulls/7')) {
      prReads++;
      result = { state: 'open', head: { sha: options.stale && prReads > 1 ? 'b'.repeat(40) : sha },
        changed_files: options.changedFiles ?? (options.files || [file]).length };
    } else if (url.includes('/files?')) result = options.files || [file];
    else if (init.method) result = { id: 99 };
    else if (url.includes('/comments?')) {
      result = options.comments || [];
      if (options.secondPage && url.endsWith('page=1')) result = Array.from({ length: 100 }, () => ({ body: 'other', user: {} }));
    } else throw new Error('Unexpected route');
    return new Response(JSON.stringify(result), { status: 200 });
  };
  return { event, env, fetchImpl, calls, prompt: 'Trusted Android reviewer' };
}

function report(f) { return JSON.parse(f.calls.find(c => c.method && c.url.includes('api.github.com')).body).body; }

test('normal review validates added-line evidence and publishes one linked report', async () => {
  const f = fixture();
  assert.deepEqual(await run(f), { status: 'complete', findings: 1, reviewed: 1, omitted: 0 });
  assert.match(report(f), /CRITICAL/);
  assert.match(report(f), /blob\/a{40}\/app\/ProfileViewModel.kt#L4/);
  const model = f.calls.find(c => c.url.includes('api.openai.com'));
  assert.equal(model.headers.Authorization, 'Bearer model-test-secret');
  const body = JSON.parse(model.body);
  assert.equal(body.max_completion_tokens, 2000);
  assert.equal(body.response_format.json_schema.strict, true);
  assert.equal(JSON.stringify(body).includes('github-test-secret'), false);
  assert.equal(report(f).includes('model-test-secret'), false);
});

test('no findings is limited to supplied patches, not release approval', async () => {
  const f = fixture({ findings: [] });
  assert.equal((await run(f)).status, 'complete');
  assert.match(report(f), /No supported findings/);
  assert.match(report(f), /not release approval/);
});

for (const options of [ { modelFails: true }, { timeout: true }, { content: 'not json' },
  { finish: 'length' }, { findings: [{ ...finding, line: 999 }] },
  { findings: [{ ...finding, evidence: 'invented source' }] },
  { findings: [{ ...finding, severity: 'HIGH' }] } ]) {
  test(`failed/incomplete model result never posts clean: ${JSON.stringify(options)}`, async () => {
    const f = fixture(options);
    assert.equal((await run(f)).status, 'failed');
    assert.match(report(f), /No clean verdict/);
    assert.doesNotMatch(report(f), /private-provider-error|secret timeout details|No supported findings/);
  });
}

test('rerun updates bot report, including when found on a later page', async () => {
  const f = fixture({ secondPage: true, comments: [{ id: 123, body: MARKER + '\nold', user: { login: 'github-actions[bot]' } }] });
  await run(f);
  assert.ok(f.calls.some(c => c.method === 'PATCH' && c.url.endsWith('/issues/comments/123')));
  assert.equal(f.calls.filter(c => c.method && c.url.includes('api.github.com')).length, 1);
});

test('user-authored marker cannot be overwritten; model text cannot inject markup or mentions', async () => {
  const f = fixture({ comments: [{ id: 2, body: MARKER, user: { login: 'someone' } }],
    findings: [{ ...finding, problem: '<img src="x"> @everyone\n[click](https://evil.test)' }] });
  await run(f);
  assert.ok(f.calls.some(c => c.method === 'POST' && c.url.endsWith('/issues/7/comments')));
  assert.doesNotMatch(report(f), /<img|@everyone/);
  assert.match(report(f), /&lt;img/);
});

test('fork, unexpected event and Dependabot skip without network or secrets', async () => {
  for (const kind of ['fork', 'event', 'dependabot']) {
    const f = fixture();
    delete f.env.REVIEW_MODEL_API_KEY; delete f.env.REVIEW_GITHUB_TOKEN;
    if (kind === 'fork') f.event.pull_request.head.repo.full_name = 'outsider/app';
    if (kind === 'event') f.env.GITHUB_EVENT_NAME = 'pull_request_target';
    if (kind === 'dependabot') f.event.pull_request.user.login = 'dependabot[bot]';
    assert.equal((await run(f)).status, 'skipped');
    assert.equal(f.calls.length, 0);
  }
});

test('head change discards review without publishing a stale report', async () => {
  const f = fixture({ stale: true });
  assert.equal((await run(f)).status, 'skipped');
  assert.equal(f.calls.filter(c => c.method && c.url.includes('api.github.com')).length, 0);
});

test('missing or truncated patch remains visibly unreviewed', async () => {
  for (const patchFile of [{ ...file, patch: undefined }, { ...file, additions: 10 }]) {
    const f = fixture({ files: [patchFile] });
    assert.equal((await run(f)).status, 'partial');
    assert.equal(f.calls.filter(c => c.url.includes('api.openai.com')).length, 0);
    assert.match(report(f), /Unreviewed/);
  }
});

test('patch and file budgets reject rather than silently truncate', async () => {
  for (const options of [{ changedFiles: 101 }, { files: [{ ...file, patch: file.patch + '\n ' + 'x'.repeat(30001) }] }]) {
    const f = fixture(options);
    assert.equal((await run(f)).status, 'failed');
    assert.equal(f.calls.filter(c => c.url.includes('api.openai.com')).length, 0);
  }
});

test('non-Kotlin PR reports no model review ran', async () => {
  const f = fixture({ files: [{ ...file, filename: 'README.md' }] });
  await run(f);
  assert.equal(f.calls.filter(c => c.url.includes('api.openai.com')).length, 0);
  assert.match(report(f), /No model review ran/);
});

test('diff line accounting handles deletes, multiple hunks and no-newline markers', () => {
  assert.deepEqual([...addedLines('@@ -1,2 +1,2 @@\n-old\n+new\n context\n@@ -20 +30 @@\n-x\n+y\n\\ No newline at end of file')], [[1, 'new'], [30, 'y']]);
  assert.throws(() => validate({ findings: [finding, finding] }, [file]), /Duplicate/);
  assert.throws(() => validate({ findings: [], extra: true }, [file]), /contract/);
});
