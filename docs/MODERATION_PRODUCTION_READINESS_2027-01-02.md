# Moderation production readiness · January 2, 2027

## Pilot reviewer placeholders

The owner asked to use demo representatives and dummy timings for now, and replace them before launch. The in-app queue and public child-safety page show:

| Demo identity | Role | Demo assignment |
| --- | --- | --- |
| Demo Safety Representative 01 (`safety-primary-demo`) | Primary reviewer | Default assignment for new reports and appeals |
| Demo Safety Representative 02 (`safety-backup-demo`) | Backup reviewer | Fallback identity when the primary is unavailable |

| Item | Dummy initial-review target |
| --- | ---: |
| Child-safety report | 1 hour |
| Other report | 24 hours |
| Posting-restriction appeal | 72 hours |

These are visibly labeled **demo targets**. They are not staffed coverage, a live service promise, or a launch SLA. The current pilot has no on-call alerts or automatic backup handoff.

The moderation queue records each item's assigned and backup reviewer, due time, review outcome, reviewing staff ID, actual elapsed review time, and whether the dummy target was met. It also summarizes open assignments, completed reviews, average elapsed response time, and target met/missed counts for each known reviewer. These values are useful for pilot walkthroughs only; they do not establish real response capability.

## Secure staff access prepared in code

The hosted service can be switched to secure staff mode with these server-only Netlify environment variables:

- `KOMMENT_MODERATION_MODE=secure`
- `KOMMENT_MODERATOR_TOKENS` set to a JSON object mapping each individual staff ID to a unique random token of at least 32 characters. Example shape only: `{"safety-primary":"REPLACE_WITH_RANDOM_TOKEN_1","safety-backup":"REPLACE_WITH_RANDOM_TOKEN_2"}`.

The app's Moderator access screen sends the staff ID and token only in request headers. It does not save the token in local storage. In secure mode, the demo account cannot read the moderator queue or resolve reports or appeals. Each review action records the staff ID and timestamp. Staff access can be revoked by removing or rotating that individual's server-side token.

Do not use the example strings as credentials. Secure mode remains inactive until the owner configures unique tokens and changes `KOMMENT_MODERATION_MODE` to `secure` in the hosted environment.

## Enforcement already implemented

- Reviewers can dismiss a report, remove its message or conversation, or restrict the reported account.
- Reviewers can uphold or restore a posting restriction after an appeal.
- Report and appeal status, review time, staff ID, and action history are stored in the shared service state.
- Open child-safety reports are marked urgent and sorted ahead of other queue items.
- Dummy reviewer assignment and response targets are attached to reports and appeals; the moderator dashboard shows per-reviewer response-time summaries.

## Still required before launch

- Replace both demo representatives with named, trained people; configure and test individual credentials.
- Confirm, revise, or remove each dummy target only after real staffing coverage is approved. Publish only targets the team can meet.
- Establish the backup handoff, staffing rota, escalation owner, and a way to alert reviewers about urgent reports; the current backup is only a data placeholder.
- Verify secure mode and each reviewer credential in the hosted environment before launch. Deployment still requires the owner's explicit approval.

The queue is manual and has no on-call notification system. Secure role checks do not by themselves establish continuous moderation coverage or store-policy compliance.
