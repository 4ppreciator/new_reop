# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues on `4ppreciator/new_reop`. The repo is **public**, so anything written to an issue is visible to everyone: leave out secrets and personal details.

Use `gh api` (REST) for all operations. Claude Code cloud sessions refuse GraphQL, so `gh issue ...`, `gh pr ...`, `gh label ...` and `gh repo view` fail there with HTTP 403. When a skill gives one of those commands, use the REST equivalent below.

## Conventions

In these commands `{owner}/{repo}` is typed literally; `gh` fills it in from the git remote. Write multi-line bodies to a temporary file and pass `-F body=@<file>`.

- **Create an issue**: `gh api repos/{owner}/{repo}/issues -f title="..." -F body=@<file> -f "labels[]=needs-triage"`
- **Read an issue**: `gh api repos/{owner}/{repo}/issues/<n>` and `gh api "repos/{owner}/{repo}/issues/<n>/comments?per_page=100"`
- **List issues**: `gh api "repos/{owner}/{repo}/issues?state=open&labels=<label>&per_page=100&page=1" --jq '[.[] | select(.pull_request == null) | {number, title, body, labels: [.labels[].name]}]'`. This endpoint also returns PRs, hence the filter. Raise `page` until the unfiltered page is empty; don't rely on `--paginate`.
- **Comment**: `gh api repos/{owner}/{repo}/issues/<n>/comments -F body=@<file>`
- **Add a label**: `gh api repos/{owner}/{repo}/issues/<n>/labels -f "labels[]=<label>"`
- **Remove a label**: `gh api -X DELETE repos/{owner}/{repo}/issues/<n>/labels/<label>`
- **Close**: post the explanation as a comment, then `gh api -X PATCH repos/{owner}/{repo}/issues/<n> -f state=closed -f state_reason=completed` (`not_planned` for `wontfix`).
- **Database id**: `gh api repos/{owner}/{repo}/issues/<n> --jq .id`. Sub-issues and blocking need this id, not the `#number`.
- **Make an issue a sub-issue of a parent**: `gh api repos/{owner}/{repo}/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>`. If that is unavailable, put `Part of #<parent>` at the top of the child body.
- **Blocking**: `gh api repos/{owner}/{repo}/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`. If that is unavailable, put `Blocked by: #<n>, #<n>` at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api repos/{owner}/{repo}/issues/<n> --jq .issue_dependencies_summary.blocked_by` (0 means startable).

File issues only into this repo. Never file into `mattpocock/skills`, the repo these skills come from.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues. The label, comment and close commands above work on a PR number too. In addition:

- **Read a PR**: `gh api repos/{owner}/{repo}/pulls/<n>`, and its diff with `gh api repos/{owner}/{repo}/pulls/<n> -H "Accept: application/vnd.github.diff"`
- **List external PRs for triage**: `gh api "repos/{owner}/{repo}/pulls?state=open&per_page=100" --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, labels: [.labels[].name]}'`

GitHub shares one number space across issues and PRs, so a bare `#42` may be either: `gh api repos/{owner}/{repo}/issues/42` returns both, and a PR has a `pull_request` field.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body.
- **Child ticket**: an issue linked to the map as a sub-issue (see Conventions). Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: see **Blocking** under Conventions.
- **Frontier query**: list the map's children with `gh api "repos/{owner}/{repo}/issues/<map>/sub_issues?per_page=100"`, keep the open ones, and drop any with an open blocker or an assignee; first in map order wins.
- **Claim**: `gh api repos/{owner}/{repo}/issues/<n>/assignees -f "assignees[]=<login>"`, the session's first write.
- **Resolve**: comment with the answer, close the issue, then append a context pointer (gist + link) to the map's Decisions-so-far.
