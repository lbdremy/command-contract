# Security policy

## Reporting a vulnerability

Report it privately, through GitHub: the repository's **Security** tab, then **Report a vulnerability** ([direct link](https://github.com/lbdremy/command-contract/security/advisories/new)). Please do not open a public issue for it.

Say which version you used, what you did, what happened, and what an attacker could gain. A small program that reproduces it helps most.

You get an acknowledgement within 7 days. The package has one maintainer, so there is no promised date for the fix; you are kept informed until it ships, and credited in the advisory if you wish.

## Supported versions

Only the latest release. A fix ships in the next release, with no backport to older versions.

## Scope

In scope: the `@lbdremy/command-contract` npm package and the release workflow that publishes it.

Out of scope: a vulnerability in commander or Effect themselves. Report it to their maintainers.

## Verifying what you install

Each release is published from the release workflow with npm provenance: `npm audit signatures` checks it.
