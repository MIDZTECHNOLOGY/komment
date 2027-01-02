const HOUR_MS = 60 * 60 * 1000;

const DEMO_REVIEWERS = [
  { id: 'safety-primary-demo', name: 'Demo Safety Representative 01', role: 'Primary reviewer' },
  { id: 'safety-backup-demo', name: 'Demo Safety Representative 02', role: 'Backup reviewer' },
];

const DEMO_RESPONSE_TARGETS = {
  childSafetyReportHours: 1,
  otherReportHours: 24,
  appealHours: 72,
};

function reportTargetHours(reason) {
  return reason === 'child-safety' ? DEMO_RESPONSE_TARGETS.childSafetyReportHours : DEMO_RESPONSE_TARGETS.otherReportHours;
}

function reportSchedule(reason, createdAt) {
  const responseTargetHours = reportTargetHours(reason);
  return {
    responseTargetHours,
    reviewDueAt: createdAt + responseTargetHours * HOUR_MS,
    assignedReviewerId: DEMO_REVIEWERS[0].id,
    backupReviewerId: DEMO_REVIEWERS[1].id,
    scheduleMode: 'demo',
  };
}

function appealSchedule(createdAt) {
  const responseTargetHours = DEMO_RESPONSE_TARGETS.appealHours;
  return {
    responseTargetHours,
    reviewDueAt: createdAt + responseTargetHours * HOUR_MS,
    assignedReviewerId: DEMO_REVIEWERS[0].id,
    backupReviewerId: DEMO_REVIEWERS[1].id,
    scheduleMode: 'demo',
  };
}

function reviewerMetrics(queue = []) {
  const items = Array.isArray(queue) ? queue : [];
  const canonicalId = id => id === 'a' ? DEMO_REVIEWERS[0].id : id;
  const reviewerIds = new Set(DEMO_REVIEWERS.map(reviewer => reviewer.id));
  for (const item of items) {
    if (item.assignedReviewerId) reviewerIds.add(canonicalId(item.assignedReviewerId));
    if (item.reviewedBy) reviewerIds.add(canonicalId(item.reviewedBy));
    for (const action of item.actions || []) if (action.reviewedBy) reviewerIds.add(canonicalId(action.reviewedBy));
  }
  return [...reviewerIds].map(id => {
    const demoReviewer = DEMO_REVIEWERS.find(reviewer => reviewer.id === id);
    const reviewedItems = items.filter(item => {
      const actionReviewer = [...(item.actions || [])].reverse().find(action => action.reviewedBy)?.reviewedBy;
      return canonicalId(item.reviewedBy) === id || (!item.reviewedBy && canonicalId(actionReviewer) === id);
    });
    const responseDurationsMs = reviewedItems
      .map(item => Number(item.reviewedAt) - Number(item.createdAt))
      .filter(duration => Number.isFinite(duration) && duration >= 0);
    const responseTargetMetCount = reviewedItems.filter(item => {
      if (typeof item.reviewTargetMet === 'boolean') return item.reviewTargetMet;
      const targetHours = Number(item.responseTargetHours || (item.queueType === 'appeal'
        ? DEMO_RESPONSE_TARGETS.appealHours : reportTargetHours(item.reason)));
      const dueAt = Number(item.reviewDueAt || (Number(item.createdAt) + targetHours * HOUR_MS));
      return Number(item.reviewedAt) <= dueAt;
    }).length;
    return {
      id,
      name: demoReviewer?.name || id,
      role: demoReviewer?.role || 'Authorized reviewer',
      assignedOpenCount: items.filter(item => item.status === 'open' && canonicalId(item.assignedReviewerId) === id).length,
      reviewedCount: reviewedItems.length,
      averageResponseMs: responseDurationsMs.length
        ? responseDurationsMs.reduce((total, duration) => total + duration, 0) / responseDurationsMs.length : null,
      responseTargetMetCount,
      responseTargetMissedCount: reviewedItems.length - responseTargetMetCount,
    };
  });
}

function formatResponseDuration(durationMs) {
  if (!Number.isFinite(durationMs) || durationMs < 0) return 'not reviewed';
  if (durationMs < 60 * 1000) return 'under 1 minute';
  const totalMinutes = Math.floor(durationMs / (60 * 1000));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

module.exports = {
  HOUR_MS, DEMO_REVIEWERS, DEMO_RESPONSE_TARGETS, reportTargetHours,
  reportSchedule, appealSchedule, reviewerMetrics, formatResponseDuration,
};
