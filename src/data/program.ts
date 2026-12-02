import sharp from "sharp";

/*
 * The conference program, read from the PyLadiesCon portal API while the site
 * is being built.
 *
 * The session and speaker pages are generated from this, so each one has its
 * own URL. They are as fresh as the last build: Netlify rebuilds on a
 * schedule (.github/workflows/deploy.yml) to pick up changes made on the portal.
 *
 * A failed fetch fails the build on purpose. Publishing a site with an empty
 * program would take every session and speaker page down; a failed build
 * leaves the previous deploy in place.
 */
const API = "https://portal.pyladies.com/api/v1/2026/";

/**
 * The whole schedule as a calendar feed. A calendar app that subscribes to it
 * keeps following the portal, so it is linked as it is, not copied at build.
 */
export const SCHEDULE_ICS = `${API}schedule.ics`;

/**
 * Links that subscribe a calendar app to a feed. Apple Calendar and desktop
 * Outlook take a webcal: address; Google Calendar and Outlook.com each have
 * their own "add by URL" page.
 */
export function calendarSubscribeLinks(icsUrl: string, name: string) {
  const webcal = icsUrl.replace(/^https?:/, "webcal:");
  return {
    webcal,
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(icsUrl)}&name=${encodeURIComponent(name)}`,
  };
}

export interface Room {
  name: string;
  url: string | null;
}

export interface SessionPresenter {
  name: string;
  slug: string | null;
  role: string | null;
  headshot_url: string | null;
}

export interface Session {
  slug: string;
  title: string;
  kind: { code: string; name: string };
  is_content: boolean;
  level: string | null;
  summary_html: string;
  outline_html: string;
  prerequisites_html: string;
  audience_html: string;
  youtube_url: string | null;
  slot: { start: string; end: string; room: Room | null };
  presenters: SessionPresenter[];
  urls: { ics?: string };
}

export interface Presenter {
  slug: string;
  name: string;
  pronouns: string | null;
  bio_html: string;
  headshot_url: string | null;
  location: string | null;
  links: Record<string, string | null>;
  sessions: { slug: string; title: string; start: string; end: string; room: Room | null }[];
}

export interface Program {
  sessions: Session[];
  presenters: Presenter[];
}

async function fetchJson(path: string) {
  const url = API + path;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load the program from ${url}: HTTP ${response.status}`);
  }
  return response.json();
}

async function load(): Promise<Program> {
  const [sessionsData, presentersData] = await Promise.all([
    fetchJson("sessions/"),
    fetchJson("presenters/"),
  ]);
  // Until the portal publishes the program there is nothing to show.
  if (sessionsData.program !== "published") {
    return { sessions: [], presenters: [] };
  }
  const sessions: Session[] = [...sessionsData.sessions].sort((a, b) =>
    a.slot.start.localeCompare(b.slot.start),
  );
  const presenters: Presenter[] = presentersData.presenters ?? [];

  // The build downloads every headshot to resize it (components/program/
  // avatar.astro), and one photo it cannot download or read would fail the
  // whole build. Drop those here, so that speaker shows initials instead.
  //
  // This cannot catch a photo that changes or a storage error between this
  // check and the download a few seconds later. That build fails and the next
  // scheduled one recovers.
  const people = [...presenters, ...sessions.flatMap((session) => session.presenters)];
  const urls = [...new Set(people.map((person) => person.headshot_url).filter(Boolean))] as string[];
  const unusable = new Set<string>();
  await Promise.all(
    urls.map(async (url) => {
      const problem = await photoProblem(url);
      if (problem) {
        unusable.add(url);
        console.warn(`Program: showing initials instead of ${url} (${problem})`);
      }
    }),
  );
  for (const person of people) {
    if (person.headshot_url && unusable.has(person.headshot_url)) person.headshot_url = null;
  }

  return { sessions, presenters };
}

/**
 * Why a photo cannot be used, or null when it downloads and reads as an image.
 * It fetches the whole file, not only its headers, because a file can be
 * present and still not be an image the build can resize.
 */
async function photoProblem(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) return `HTTP ${response.status}`;
    const { width, height } = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
    return width && height ? null : "not a readable image";
  } catch (error) {
    return error instanceof Error ? error.message : "could not be loaded";
  }
}

let program: Promise<Program> | undefined;

/** The program, fetched once per build and shared by every page. */
export function getProgram(): Promise<Program> {
  program ??= load();
  return program;
}

const LINK_LABELS: Record<string, string> = {
  website: "Website",
  github: "GitHub",
  mastodon: "Mastodon",
  linkedin: "LinkedIn",
  bluesky: "Bluesky",
};

const HANDLE_PREFIXES: Record<string, string> = {
  github: "https://github.com/",
  bluesky: "https://bsky.app/profile/",
};

/**
 * A presenter's links as label and URL pairs. The portal stores some of them
 * as a full URL and some as a bare handle, with or without a leading "@".
 */
export function presenterLinks(presenter: Presenter): { label: string; href: string }[] {
  return Object.keys(LINK_LABELS).flatMap((key) => {
    const value = presenter.links?.[key]?.trim();
    if (!value) return [];
    let href = value;
    if (!/^https?:\/\//i.test(value)) {
      const prefix = HANDLE_PREFIXES[key];
      href = prefix ? prefix + value.replace(/^@/, "") : `https://${value}`;
    }
    return [{ label: LINK_LABELS[key], href }];
  });
}

export interface ScheduleKind {
  code: string;
  name: string;
  /** The schedule for this kind alone, without the language prefix. */
  path: string;
}

/**
 * The session kinds the schedule can be narrowed to: the kinds of content
 * sessions, in the order they first appear in the program. Each has a page of
 * its own, `/schedule/<code in lowercase>`, so it can be linked to, except the
 * sprints, whose page is `/sprints`.
 */
export function scheduleKinds(sessions: Session[]): ScheduleKind[] {
  const kinds = new Map<string, string>();
  for (const session of sessions) {
    if (session.is_content) kinds.set(session.kind.code, session.kind.name);
  }
  return [...kinds].map(([code, name]) => ({
    code,
    name,
    path: code === "SPRINT" ? "/sprints" : `/schedule/${code.toLowerCase()}`,
  }));
}
