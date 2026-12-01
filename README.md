# Chuggy Game public status checks

This repository independently checks two public endpoints on [Chuggy Game](https://chuggygame.com): its homepage and `/healthz`. It contains no application source, question bank, player data, credentials, or private operational reports.

The hourly GitHub Actions workflow uses a standard `ubuntu-latest` runner. It makes only two bounded GET requests, checks successful public responses and matching release versions, and fails the run when a check fails. It uses no custom secrets, artifacts, caches, or larger runners. A manual run is also available through **Actions → Public website health → Run workflow**.

A failed run is evidence of a failed check at that time. GitHub's notifications depend on the account's existing notification settings; this workflow does not send Feishu messages, prove message delivery, or prove anyone has read an alert. It does not test gameplay, submit URLs, or request indexing.

Run locally with Node.js 20 or later:

```sh
node scripts/check-health.mjs
```

Scheduled runs may be delayed by GitHub. For repositories without activity, GitHub may disable scheduled workflows after 60 days; check the workflow's enabled state during monthly maintenance. This monitor is independent of the production Worker's own cron.

Standard GitHub-hosted runners are free in public repositories under GitHub's documented policy: [Actions billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage). This repository does not enable paid runner features.
