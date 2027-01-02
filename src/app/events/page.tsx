import { fitDescription } from "@/lib/seo-title";
import type { Metadata } from "next";
import eventsFile from "../../../data/events.json";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { TitleAds } from "@/components/TitleAds";
import { EventsBody, eventsIntro } from "@/components/events/EventsSections";
import { MAJOR_EVENTS } from "@/content/major-events";
import { dayOf, majorsJsonLd, upcomingMajors, type EventsFile } from "@/lib/events/kit";
import { fitTitle } from "@/lib/seo-title";
import { canon } from "@/lib/site";

// Local events (owner, 2027-01-02: "showing events ... happening like locally within the region"): the shops' own ticket pages, read
// every morning, and the big events. DECISIONS.md, 2027-01-02.
export const revalidate = 21600;

const FILE = eventsFile as unknown as EventsFile;
const GAME = "Lorcana";

export const metadata: Metadata = {
  title: fitTitle(["Lorcana Events Near You: Prereleases, Championships, Locals", `${GAME} Events Near You`]),
  description: fitDescription(`${GAME} events at local shops in the US, Canada, UK, Europe, Australia and Singapore, with dates, prices and ticket links. Updated every day.`),
  ...canon("/events"),
};

export default function EventsPage() {
  const ld = majorsJsonLd(upcomingMajors(MAJOR_EVENTS, dayOf(new Date())), GAME);
  return (
    <div className="mx-auto max-w-4xl">
      <Breadcrumbs items={[{ name: "Events" }]} />
      {ld.length > 0 && <JsonLd data={ld} />}
      <h1 className="font-display text-3xl font-black md:text-4xl">{GAME} events near you</h1>
      <p className="mt-2 text-sm text-muted">{eventsIntro(FILE, "Prereleases, Set Championships and weekly play")}</p>
      <TitleAds />
      <EventsBody
        file={FILE}
        majors={MAJOR_EVENTS}
        text={{ game: GAME, prerelease: "Prereleases", majorsTitle: "Disney Lorcana Challenges and big qualifiers", finder: { label: "Ravensburger Play Hub", href: "https://tcg.ravensburgerplay.com/" }, listHref: "/list-your-store" }}
      />
    </div>
  );
}
