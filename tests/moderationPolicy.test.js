const test = require('node:test');
const assert = require('node:assert/strict');
const moderationPolicy = require('../src/moderationPolicy');
const { initialState, applyAction } = require('../src/onlineState');

test('demo moderation schedules identify primary and backup reviewers with separate dummy targets', () => {
  const now = 2_000_000_000_000;
  const childSafety = moderationPolicy.reportSchedule('child-safety', now);
  const otherReport = moderationPolicy.reportSchedule('harassment', now);
  const appeal = moderationPolicy.appealSchedule(now);

  assert.equal(childSafety.responseTargetHours, 1);
  assert.equal(childSafety.reviewDueAt, now + moderationPolicy.HOUR_MS);
  assert.equal(childSafety.assignedReviewerId, 'safety-primary-demo');
  assert.equal(childSafety.backupReviewerId, 'safety-backup-demo');
  assert.equal(otherReport.responseTargetHours, 24);
  assert.equal(appeal.responseTargetHours, 72);
  assert.equal(appeal.reviewDueAt, now + 72 * moderationPolicy.HOUR_MS);
  assert.equal(childSafety.scheduleMode, 'demo');
});

test('reviewer metrics calculate open assignment, actual response average, and target outcomes', () => {
  const now = 2_000_000_000_000;
  const queue = [
    { id: 'urgent-1', reason: 'child-safety', status: 'open', createdAt: now,
      assignedReviewerId: 'safety-primary-demo', responseTargetHours: 1, reviewDueAt: now + moderationPolicy.HOUR_MS },
    { id: 'report-1', reason: 'harassment', status: 'dismissed', createdAt: now,
      reviewedAt: now + moderationPolicy.HOUR_MS / 2, reviewedBy: 'safety-primary-demo', reviewTargetMet: true },
    { id: 'report-2', reason: 'spam', status: 'actioned', createdAt: now,
      reviewedAt: now + 30 * moderationPolicy.HOUR_MS, reviewedBy: 'safety-primary-demo', reviewTargetMet: false },
    { id: 'appeal-1', queueType: 'appeal', status: 'restored', createdAt: now,
      reviewedAt: now + 71 * moderationPolicy.HOUR_MS, reviewedBy: 'safety-backup-demo', reviewTargetMet: true },
  ];

  const primary = moderationPolicy.reviewerMetrics(queue).find(item => item.id === 'safety-primary-demo');
  const backup = moderationPolicy.reviewerMetrics(queue).find(item => item.id === 'safety-backup-demo');
  assert.equal(primary.assignedOpenCount, 1);
  assert.equal(primary.reviewedCount, 2);
  assert.equal(primary.averageResponseMs, 15.25 * moderationPolicy.HOUR_MS);
  assert.equal(primary.responseTargetMetCount, 1);
  assert.equal(primary.responseTargetMissedCount, 1);
  assert.equal(backup.reviewedCount, 1);
  assert.equal(backup.responseTargetMetCount, 1);
  assert.equal(moderationPolicy.formatResponseDuration(65 * 60 * 1000), '1h 5m');
});

test('reports and appeals persist demo assignments and real elapsed review time', () => {
  const now = 2_000_000_000_000;
  let state = initialState(now);
  state = applyAction(state, { type: 'report', actor: 'b', data: {
    id: 'child-report-demo', targetType: 'user', targetId: 'c', reason: 'child-safety', details: 'Demo report for timing.',
  } }, now);
  const report = state.reports[0];
  assert.equal(report.assignedReviewerId, 'safety-primary-demo');
  assert.equal(report.backupReviewerId, 'safety-backup-demo');
  assert.equal(report.priority, 'urgent');

  state = applyAction(state, { type: 'resolveReport', actor: 'a', data: {
    reportId: report.id, outcome: 'dismiss',
  } }, now + 20 * 60 * 1000);
  assert.equal(state.reports[0].reviewedBy, 'safety-primary-demo');
  assert.equal(state.reports[0].reviewTargetMet, true);
  assert.equal(state.reports[0].reviewedAt - state.reports[0].createdAt, 20 * 60 * 1000);

  state = { ...state, restrictedUsers: { b: true } };
  state = applyAction(state, { type: 'appealRestriction', actor: 'b', data: {
    id: 'appeal-demo', details: 'Please review this demo restriction.',
  } }, now + 30 * 60 * 1000);
  assert.equal(state.appeals[0].responseTargetHours, 72);
  assert.equal(state.appeals[0].backupReviewerId, 'safety-backup-demo');
  state = applyAction(state, { type: 'resolveAppeal', actor: 'a', data: {
    appealId: 'appeal-demo', outcome: 'restore',
  } }, now + 60 * 60 * 1000);
  assert.equal(state.appeals[0].reviewedBy, 'safety-primary-demo');
  assert.equal(state.appeals[0].reviewTargetMet, true);
  assert.equal(state.restrictedUsers.b, undefined);
});

test('a client supplied moderator id does not grant report review access', () => {
  const now = 2_000_000_000_000;
  let state = initialState(now);
  state = applyAction(state, { type: 'report', actor: 'b', data: {
    id: 'report-spoof-check', targetType: 'user', targetId: 'c', reason: 'other',
  } }, now);
  assert.throws(() => applyAction(state, {
    type: 'resolveReport', actor: 'b', moderatorId: 'safety-primary-demo',
    data: { reportId: 'report-spoof-check', outcome: 'dismiss' },
  }, now + 1), /Only an authorized moderator/);
});
