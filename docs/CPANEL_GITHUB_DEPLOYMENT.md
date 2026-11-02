# Jameel: GitHub → cPanel automatic updates

Repository: https://github.com/mohammednafees1007-hub/system-design-truck-tracking-system
Website: https://navionrobotics.com/trk-tracking/

The repository stays private. Nafees must give your GitHub account collaborator access if you cannot open it. Do not make the repository public just to deploy it.

## One-time hosting setup

1. Confirm this cPanel account supports SSH, bash, PHP 8.1+ and rsync. If it has no SSH, the automatic SSH job cannot run: download the Actions artifact and upload its contents manually, or ask the host to enable SSH. A GitHub link alone does not deploy a website.
2. Keep the existing working `index.php`, `.htaccess` and CSP modifications. Confirm the existing private folder containing `config.php` and `core.php` is outside `public_html`. Use its actual path; do not generate replacement production keys.
3. Create a dedicated deployment SSH key; authorize its public key on this hosting account. Put only its private key in GitHub repository Settings → Secrets and variables → Actions. Do not commit it.
4. Add repository **secrets**: `CPANEL_HOST`, `CPANEL_USER`, `CPANEL_PORT` (usually 22), `CPANEL_SSH_KEY`, `CPANEL_KNOWN_HOSTS`. Obtain/verify the hosting SSH host fingerprint through your hosting provider before recording the known_hosts line; do not blindly trust a scan. For a nonstandard port the known_hosts name is `[host]:port`.
5. Add repository **variables**: `CPANEL_WEB_ROOT` = the actual absolute directory ending `/trk-tracking`, e.g. `/home/ACCOUNT/public_html/trk-tracking`; `CPANEL_PRIVATE_ROOT` = actual existing private folder, e.g. `/home/ACCOUNT/truck-tracking-private`. The router must already load config from this location. Paths must have no spaces or trailing slash. Deployment deliberately rejects paths outside `/home/` or private paths under `public_html`; adapt the reviewed script if your host uses a different layout.
6. First run Actions → Build and deploy cPanel website without enabling deployment. Inspect the downloadable `cpanel-website-update` artifact. It includes `public/index.html`, hashed `assets`, APK and `private/core.php` only.
7. Back up the working site and private folder privately. Configure `CPANEL_DEPLOY_ENABLED` = `true` only when ready. Run the workflow manually for the first deployment. After that each push to `main` builds/tests and updates the website automatically. To pause uploads set this variable to `false`.

## What gets updated

```mermaid
flowchart LR
  PUSH[Push main to GitHub] --> TEST[Node + PHP tests and TypeScript check]
  TEST --> BUILD[Build React for /trk-tracking]
  BUILD --> ART[Downloadable website artifact]
  ART --> ENABLE{Hosting setup enabled?}
  ENABLE -->|yes| SSH[Verified SSH host + deployment key]
  SSH --> ASSETS[Upload hashed assets and APK]
  ASSETS --> CORE[Lint and replace private core.php]
  CORE --> HTML[Replace index.html last]
  HTML --> HEALTH[Public health request]
```

Automatic updates preserve `config.php`, state, sessions, private QR, router, `.htaccess`, CSP and old hashed assets. No `rsync --delete` is used. Source changes to router/CSP are intentionally NOT deployed automatically; review and apply them separately when needed. Pi firmware/services and Android installations are not remotely upgraded by website deployment.

Existing core/HTML are backed up privately under `deployment-backups/TIMESTAMP-PID`. A failed final health check marks the workflow failed but does not auto-restore; inspect logs and restore the matching core + index.html backup if necessary. Old assets remain available. This updates files in order, not a transactional whole-site release.

## Verify after deployment

Sign in, inspect map and camera/network requests, confirm source timestamps advance with the Pi online, and re-pair/start the phone only if its endpoint/key changed. Public health alone does not prove hardware or GPS works. Never post keys/screenshots containing pairing tokens in issues.

## cPanel Git alternative

cPanel Git Version Control can clone GitHub, but fetching GitHub and deploying are separate actions; automatic push deployment applies to pushes into its cPanel-managed repository. This project instead builds in GitHub Actions because the selected PHP-only hosting does not run the Node build. Do not point the complete source repository at the public website root.

Official reference: https://docs.cpanel.net/knowledge-base/web-services/guide-to-git-deployment/

Status on 2 November 2026: workflow prepared; hosting credentials/access were not provided, so no cPanel automatic connection or live deployment was performed by this update.
