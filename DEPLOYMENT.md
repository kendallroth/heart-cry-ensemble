## Deployment

> [!Note]
> Only intended for human/manual deployments; AI agents should never attempt any changes documented in this file!

- Web is deployed on Netlify

### Environment Provisioning

#### GitHub

- Add environment-specific secrets
  - `NETLIFY_BUILD_HOOK_URL`: Netlify build hook URL (specific to target branch)

#### Netlify

A single Netlify project (`heartcryensemble-web`) serves both environments:

| Environment | Branch       | Deploy context | Domain                        |
| ----------- | ------------ | -------------- | ----------------------------- |
| Production  | `production` | Production     | `heartcryensemble.ca`         |
| Staging     | `staging`    | Branch deploy  | `staging.heartcryensemble.ca` |

- Configure branches and deploy contexts
  - Production branch: `production`
  - Branch deploys: individual branches only (`staging`)
  - Deploy previews: disabled
- Create a build hook per branch (`production`, `staging`) for CI
  - Each hook URL goes in the matching GitHub environment's `NETLIFY_BUILD_HOOK_URL` secret
- Scope any environment-specific variables per deploy context (Production vs. `staging` branch)
- Set `heartcryensemble.ca` (apex) as the primary domain (`www` is redirected automatically)

#### DNS (DigitalOcean)

DNS is _not_ managed by Netlify, so Netlify's "Branch subdomains" feature (requires Netlify DNS) is unavailable. Staging instead uses Netlify's [external DNS workaround](https://answers.netlify.com/t/support-guide-how-to-use-netlify-s-branch-deploy-feature-without-netlify-dns/), where `<branch>.<primary domain>` is routed to that branch's deploy.

| Record    | Type  | Value                                       |
| --------- | ----- | ------------------------------------------- |
| `@`       | A     | `75.2.60.5` (Netlify load balancer)         |
| `www`     | CNAME | `heartcryensemble-web.netlify.app`          |
| `staging` | CNAME | `staging--heartcryensemble-web.netlify.app` |

- Staging SSL is _not_ provisioned automatically; Netlify support must manually add `staging.heartcryensemble.ca` to the site certificate (one-time request)

> [!Note]
> Netlify subdomains are redirected to custom domains in [`web/public/_redirects`](web/public/_redirects). Rules are host-matched, so the same file is safe in both branches.

### Deployment Pipeline

Pushing to `staging`/`production` automatically deploys web (via [`GitHub Action`](.github/workflows/deployment.yaml)).

- Triggers Netlify build and deployment
  - Uses configured build hook URL

> [!Note]
> Disabled Netlify auto-builds (via `netlify.toml`) since they occasionally skip branch-based auto-deployments!

### Manual Updates

#### Web

- Build website with `npm run generate`
  - Set `TZ=America/Toronto` environment variable for `npm run generate` command to use most common visitor timezone for pregenerated/static time-based content
  - Set `COMMIT_REF` environment variable to the deployed commit SHA to include it in debug info
  - ie. `COMMIT_REF=$(git rev-parse HEAD) npm run generate`
- Publish website with `netlify` CLI
  - ie. `netlify deploy --dir=web/.output --prod --no-build`
