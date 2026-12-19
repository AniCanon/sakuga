# Releasing

A version is published from one lasting checkout of this repository, never from a temporary copy.

1. **Pull.** `git fetch --tags`, then `git switch --detach v<version>` once the release pull request has merged and its tag is pushed.
2. **Put the design version in place.** Copy the reference files of the version `design.json` pins into `reference/v<version>/` (git-ignored, never committed), then run `npm run design:fetch`, which copies them into `.design/` and checks them against their hashes.
3. **Build and check.** Run `npm ci`, then `npm run prepublishOnly`: the public check, typecheck, unit tests, layers, reference, build, CSS and tree-shaking checks, the same ones `npm publish` runs first.
4. **Publish.** Run `npm publish` from the same checkout. Then check that `npm view @anicanon/sakuga version` shows the new version.

`SAKUGA_DESIGN_DIR` still names another folder for the reference files when it is set; unset, `reference/` is used.
