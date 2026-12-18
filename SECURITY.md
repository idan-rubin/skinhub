# Security policy

## Report a problem privately

[Open a private security report](https://github.com/idan-rubin/skinhub/security/advisories/new) in GitHub. Please keep security reports out of public issues, discussions and pull requests.

Include the affected commit or demo URL, the expected behavior, what happened instead and the impact. Use a minimal fictional tile and redact account details, private destinations, tokens and personal data. Only test on systems you control.

The maintainer will review the report privately, coordinate a correction with the reporter and publish an advisory when appropriate. Please allow time to address the issue before sharing details publicly.

## Supported versions

The latest code on `main` and its official Pages deployment receive fixes. Older snapshots and forks should update from `main`. Report issues in a separately hosted skin to its operator.

## What is public

The demo is a static site. Visitors can read its entire configuration, artwork and highlight text. Do not put personal data, private URLs or credentials in source files, screenshots, builds or Actions logs. Forks that need private content should use a separately authenticated service.

The browser stores layout coordinates, sizes, tile IDs and a pause preference on the current origin. Clearing site data removes these choices. Browser storage is unsuitable for secrets.

## How changes reach visitors

Pull requests run source and type checks, layout and configuration tests, dependency review, an npm audit, and CodeQL analysis. GitHub Actions use commit pins and read-only permissions by default. The Pages build outputs an explicit list of static assets. Only the deployment job can publish a Pages artifact from `main`.

## Authenticated deployment

The optional worker relies on a trusted host that authenticates visitors, restricts the entire site to one owner and authorizes service requests. The host must supply the visitor identity itself and strip any client-supplied identity header. The highlight feed and its service tools are scoped to the deployment. Never expose this worker on an unrestricted origin.

Review changes to the worker, release scripts, dependencies and database migrations before merging. Build in a separate, access-controlled checkout. Keep site credentials, the board profile, brand files, account data and generated owner bundles out of public repositories, logs and Pages artifacts. The [release guide](docs/owner.md) describes how to verify a deployment.
