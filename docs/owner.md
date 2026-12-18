# Signed-in launcher

GitHub holds the TypeScript, CSS, shared artwork, schema, tests and build scripts. An owner-only Sites project supplies the identity, private inputs and storage. Its source checkout is a deployment copy. Make code changes here through a pull request against `main`.

## What stays private

| Input | Purpose |
| --- | --- |
| `.openai/hosting.json` | Worker project with a `DB` binding and MCP capability |
| `.openai/board.json` | Maps visual roles to stable catalog keys and supplies a wordmark and tagline. [The fixture](../worker/profile.ts) shows the shape. |
| `worker/web/brand/` | PNG files for the route and calendar roles and SVG files for community and trend, named by catalog key |
| `skin_catalog` and `tile_layouts` | Titles, HTTPS links and grid revisions under the same signed-in account |
| `tile_status` | The latest six highlights for the single owner |

The host must enforce owner-only access for the entire deployment, including static assets and services. Verify the audience in Sites separately from the project bindings. A missing account catalog has no fallback. The worker needs an existing catalog and layout for that account. There is no sample-data import into the live database.

## Release an existing launcher

A merge to `main` runs the public checks and Pages workflow. A separate authenticated deployment can listen for merged pull requests and follow these steps. GitHub Actions never needs credentials to the private host.

1. Confirm that the pull request merged into `main`. Pin the latest commit on that branch and verify **Checks**, **CodeQL** and **Pages** for that commit. Review any changes that affect private inputs or data access.
2. Check out the pinned commit and run `npm ci --ignore-scripts` and `npm run check`. The tests package the worker with synthetic inputs. The static build validates the exact Pages file list.
3. Open the existing owner-only project in a separate, fresh Sites checkout. From the GitHub checkout, run the following command.

   ```sh
   node scripts/stage-site.ts "$SITE_CHECKOUT"
   ```

   On the first import only, append the full, independently reviewed private source commit as a second argument. The importer can extract the role keys and display copy from the original launcher. It rejects unknown legacy formats. Check the resulting profile before deploying.
4. In the staged private checkout, run `npm ci --ignore-scripts`, then `npm run check:owner`. Verify the hosting file, account scope and brand files are unchanged. This build emits the worker, hosting metadata and schema under `dist/`. Keep that directory private.
5. Recheck the GitHub head and the active Sites version. If either changed, start again. Package with the Sites workflow, deploy to the same owner-only project and verify the active version, access settings and source commit.

The private release record in `.openai/skinhub-release.json` maps the deployed code to a GitHub commit. The staging command skips an identical release and stops if managed source files drift or an applied migration changes. For a failed build, discard the temporary checkout and keep the last working version. To revert a code change, merge a reviewed revert through the same process.
