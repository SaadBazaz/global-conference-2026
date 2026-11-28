# Program: schedule, sessions and speakers

The schedule, the list of sessions, the list of speakers, and the page for each
session and speaker are all generated from the
[PyLadiesCon portal](https://portal.pyladies.com). Nobody edits them in this
repository: to change the program, change it on the portal.

## How updates reach the website

The website is static. It does not ask the portal for the program when a
visitor opens a page. Instead, the program is copied from the portal each time
the website is built, and it stays as it was until the next build.

A build happens:

- every 15 minutes, on a schedule (at 7, 22, 37 and 52 minutes past each hour)
- on every push to `main`
- when someone starts the deploy workflow by hand (see below)

So a change made on the portal normally shows on the website within about 20
minutes, with nothing to do on this side. That is up to 15 minutes for the next
scheduled build, plus a few minutes for the build and deploy.

Two things can make it take longer:

- The portal API caches its answers for 5 minutes. A build that starts right
  after an edit on the portal can still receive the old program, and the edit
  then arrives with the build after that.
- GitHub sometimes starts scheduled workflows late when it is busy.

The schedule is set in `.github/workflows/deploy.yml`, under `schedule`. Only
the copy of that file on `main` counts. GitHub also pauses scheduled workflows
in a repository with no activity for 60 days; if that happens, re-enable the
workflow from the Actions tab.

## Publishing an urgent change right away

When a change on the portal cannot wait for the next scheduled build, start a
deploy by hand. You need write access to this repository.

1. Make the change on the portal.
2. Wait 5 minutes, so the portal API is no longer serving its cached copy.
   Skip the wait only if you are willing to run the deploy a second time.
3. Start the deploy, in either of these ways:

   - **On GitHub:** open the
     [Deploy to GitHub Pages](https://github.com/pyladies/global-conference-2026/actions/workflows/deploy.yml)
     workflow, select **Run workflow**, keep the branch on `main`, and select
     **Run workflow** again.
   - **From a terminal**, with the [GitHub CLI](https://cli.github.com):

     ```bash
     gh workflow run deploy.yml --repo pyladies/global-conference-2026 --ref main
     ```

4. Wait for the run to finish. It takes a few minutes. You can watch it on the
   Actions tab, or with:

   ```bash
   gh run watch --repo pyladies/global-conference-2026
   ```

5. Reload the page on the website. If the old content still shows, do a hard
   reload to bypass your browser's cache.

If the change is still missing after a successful run, the build most likely
received the portal's cached copy. Check that the change is visible in the API
(for example https://portal.pyladies.com/api/v1/2026/sessions/), then run the
deploy again.

## When a build fails

If the portal cannot be reached while the website is being built, the build
fails on purpose and the website keeps showing the last version that built
successfully. No program page goes blank. The next scheduled build tries again,
so a short portal outage needs no action.

A failed run shows in the Actions tab with a message such as
`Could not load the program from https://portal.pyladies.com/api/v1/2026/sessions/`.

## What comes from the portal

| Page | Address | Portal data |
|---|---|---|
| Schedule | `/<lang>/schedule` | Every session, grouped by day and room |
| Sessions | `/<lang>/sessions` | Content sessions, in the order they happen |
| One session | `/<lang>/session/<slug>` | A session's details |
| Speakers | `/<lang>/speakers` | Every presenter |
| One speaker | `/<lang>/speaker/<slug>` | A presenter's profile and sessions |

The addresses without the language (`/session/<slug>`, `/speaker/<slug>`,
`/schedule` and so on) redirect to the visitor's language, and are the ones to
share.

The slug is the one the portal gives the session or speaker. Changing a slug on
the portal changes the address on the website, and the old address stops
working after the next build.

The program appears once the portal reports it as published. Until then the
pages show a "coming soon" notice.

On the schedule, every room whose name starts with "Sprint" or "Sprints" shares
a single Sprints column, and a day only shows the rooms in use that day.

## Calendar subscription

The schedule page has a "Subscribe to the whole schedule" box, and every
session page has an "Add to calendar" section. Both show the same four buttons:

- **Google Calendar**, **Apple Calendar or Outlook app** and **Outlook.com**
  subscribe the visitor's calendar to a feed served by the portal.
- **Download .ics file** saves a one-off copy, for calendar apps that cannot
  subscribe. A downloaded copy does not update.

The feed for the whole schedule is:

https://portal.pyladies.com/api/v1/2026/schedule.ics

Each session has its own feed, whose address the portal API gives with the
session.

The feeds are served by the portal, not copied into the website, so a
subscribed calendar follows the portal directly and does not depend on the
website being rebuilt. How often it refreshes is up to the visitor's calendar
app, and some apps only check a few times a day.

The buttons are one component, `src/components/program/addtocalendar.astro`.

## For developers

- `src/data/program.ts` fetches the sessions and presenters from the portal
  API, once per build.
- `src/pages/[lang]/schedule.astro`, `sessions.astro`, `speakers.astro`,
  `session/[...session].astro` and `speaker/[...slug].astro` render them.
- Times are built in UTC and rewritten in the visitor's timezone by
  `src/components/program/when.astro`.
- `pnpm dev` fetches the program when the dev server first needs it and keeps
  that copy. Restart the dev server to pick up a change made on the portal.
