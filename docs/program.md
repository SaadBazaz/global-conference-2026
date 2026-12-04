# Program: schedule, sessions and speakers

The schedule, the list of sessions, the list of speakers, and the page for each
session and speaker are all generated from the
[PyLadiesCon portal](https://portal.pyladies.com). Nobody edits them in this
repository: to change the program, change it on the portal.

## How updates reach the website

The website is static. It does not ask the portal for the program when a
visitor opens a page. Instead, the program is copied from the portal each time
the website is built, and it stays as it was until the next build.

The website is hosted and built on [Netlify](https://www.netlify.com). A build
happens:

- every 15 minutes, on a schedule (at 7, 22, 37 and 52 minutes past each hour)
- on every push to `main`
- when someone starts the rebuild workflow by hand (see below)

Netlify builds on a push by itself. For the scheduled and manual builds, the
[Rebuild on Netlify](https://github.com/pyladies/global-conference-2026/actions/workflows/deploy.yml)
workflow calls a Netlify build hook. The hook's URL is stored in the repository
secret `NETLIFY_BUILD_HOOK`; if the hook is replaced on Netlify, update the
secret too.

So a change made on the portal normally shows on the website within about 20
minutes, with nothing to do on this side. That is up to 15 minutes for the next
scheduled build, plus a few minutes for the build and deploy.

GitHub sometimes starts scheduled workflows late when it is busy, so allow a
little longer at peak times.

Each build asks the portal for the program afresh, and the portal answers with
its current data as soon as a change is saved there.

The schedule is set in `.github/workflows/deploy.yml`, under `schedule`. Only
the copy of that file on `main` counts. GitHub also pauses scheduled workflows
in a repository with no activity for 60 days; if that happens, re-enable the
workflow from the Actions tab.

## Publishing an urgent change right away

When a change on the portal cannot wait for the next scheduled build, start a
build by hand. You need write access to this repository to start it, and a
login to the Netlify team that owns the site to follow it or see why it
failed.

1. Make the change on the portal and save it.
2. Start the build, in either of these ways:

   - **On GitHub:** open the
     [Rebuild on Netlify](https://github.com/pyladies/global-conference-2026/actions/workflows/deploy.yml)
     workflow, select **Run workflow**, keep the branch on `main`, and select
     **Run workflow** again.
   - **From a terminal**, with the [GitHub CLI](https://cli.github.com):

     ```bash
     gh workflow run deploy.yml --repo pyladies/global-conference-2026 --ref main
     ```

   You can also select **Trigger deploy** on the site's Deploys page on
   Netlify.

3. Wait for the build to finish on Netlify. The workflow run only starts the
   build and finishes within seconds, so a green run only means the build was
   requested. The build itself takes a few minutes and shows on the site's
   Deploys page on Netlify.

4. Reload the page on the website. If the old content still shows, do a hard
   reload to bypass your browser's cache.

If the change is still missing after a successful build, check that it is
visible in the API (for example
https://portal.pyladies.com/api/v1/2026/sessions/). If it is missing there too,
the change has not been saved or published on the portal. Your browser may show
an API answer up to 5 minutes old, so reload that page as well.

## When a build fails

If the portal cannot be reached while the website is being built, the build
fails on purpose and the website keeps showing the last version that built
successfully. No program page goes blank. The next scheduled build tries again,
so a short portal outage needs no action.

A failed build shows on the site's Deploys page on Netlify, not in the Actions
tab, with a message such as
`Could not load the program from https://portal.pyladies.com/api/v1/2026/sessions/`.

## What comes from the portal

| Page | Address | Portal data |
|---|---|---|
| Schedule | `/<lang>/schedule` | Every session, by day, with a column per room (the workshops and the sprints each share one) |
| Schedule of one kind | `/<lang>/schedule/<kind>` | The sessions of one kind, such as `workshop` or `panel` |
| Sprints | `/<lang>/sprints` | The sprint projects |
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

On the schedule, a day only shows the rooms in use that day. All the
workshops share one column, headed by the name the portal gives the Workshop
kind, whatever room each is in on the portal, so giving every workshop a room
and a Discord channel of its own does not widen the schedule. Each workshop's
card names its room, unless the room is called what the column is. A session
of another kind held in a room with the column's name joins the column too,
so the heading never appears twice. Workshops
that run at the same time sit side by side within that column. All the sprints
share one Sprints column, on the day they run, holding a single card that
spans from the first sprint's start to the last one's end and links to a
Sprints section further down the page. That section lists every sprint project
as a card, so the schedule stays the same width however many projects there
are. The portal's combined entry for all the sprints lends its title to that
card and is not shown itself. It is recognised as a program item (not a
sprint, and not a content session such as a talk or a workshop) in a room
named "Sprint" or "Sprints", alone or followed by a space or punctuation,
such as "Sprints-General" (but not "Sprinting" or "Sprint_General"). Any
other program item put in such a room, a break for example, is left out the
same way. Until the portal has any sprints, the combined entry shows as a card
of its own instead, to hold their place.

Above the schedule, a row of links leads to the schedule of each kind of
session: `/<lang>/schedule/workshop`, `/<lang>/schedule/panel` and so on, one
per kind of content session on the portal. Each is a page of its own, so it can
be shared, and links back to the full schedule. A kind added on the portal gets
its page at the next build.

The sprints' link leads to the Sprints page, `/<lang>/sprints`, rather than to
a schedule page: it has the same list of sprint projects, with an explanation
of what a sprint is above it. To add or change a sprint, add or change a
session of kind Sprint on the portal. The page shows a "coming soon" notice
until the portal has one.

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
- Speaker photos are downloaded from the portal during the build and resized
  by `src/components/program/avatar.astro`. The portal's image host is allowed
  under `image.domains` in `astro.config.mjs`; if the portal moves its media to
  another host, add that host there.
- `pnpm dev` fetches the program when the dev server first needs it and keeps
  that copy. Restart the dev server to pick up a change made on the portal.
