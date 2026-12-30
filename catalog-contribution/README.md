# Catalog Contribution Notes

Do **not** open a PR against `kunchenguid/axi` until explicitly requested.

When ready to contribute:

1. Ensure `npm run typecheck`, `npm test`, `npm run skill:check`, and `npm pack --dry-run` all pass.
2. Confirm `amazon-sp-axi` is published on npm and publicly available on GitHub at `https://github.com/brycehamrick/amazon-sp-axi`.
3. Follow the current guidelines in `https://github.com/kunchenguid/axi/blob/main/CONTRIBUTING.md`.
4. Add the entry from `catalog-entry.yaml` to `catalog.yaml` in your fork of `kunchenguid/axi`, regenerate docs (`pnpm run docs:gen`), and commit only the expected catalog/docs files.
