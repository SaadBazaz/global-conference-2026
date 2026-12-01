# PyLadiesCon 2026

This website uses [Astro](https://astro.build) as a framework,
and the theme is a fork from the [Astros](https://github.com/majesticooss/astros)
theme.

## Setup

First install [pnpm](https://pnpm.io/installation) if you don't have it already.

Then, run `pnpm install` and `pnpm dev` for installing dependencies and the
development mode to test locally.

## Updating content

### Schedule, sessions and speakers

The program comes from the [PyLadiesCon portal](https://portal.pyladies.com).
The website copies it from the portal each time it is built, and it is rebuilt
every 15 minutes, so a change on the portal shows up on its own within about 20
minutes.

The site is hosted and built on Netlify. To publish an urgent change right
away, run the
[Rebuild on Netlify](https://github.com/pyladies/global-conference-2026/actions/workflows/deploy.yml)
workflow by hand.

See [docs/program.md](docs/program.md) for the full instructions.
