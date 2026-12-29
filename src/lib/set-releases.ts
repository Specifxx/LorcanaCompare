// SETS WHOSE PUBLISHER GIVES ANOTHER RELEASE DAY THAN TCGPLAYER (2026-12-29; DECISIONS.md).
//
// A set's day comes from TCGplayer's listing. TCGplayer files Into the Inkdark under 5 February 2027, its prerelease day; Ravensburger's own page says everywhere on 12 February. The pre-order
// page then read "releases 5 February" above its own facts saying 12 February.
//
// Facts only: a day goes in when the publisher itself gives it, with the source beside it. Keyed by TCGplayer group id. The import applies it, so
// every page, feed and date label agrees. `note` finishes the sentence "<day>, ..." in the pre-order page's answer.
export const SET_RELEASES: Record<number, { name: string; releasedOn: string; note: string; source: string }> = {
  24890: {
    name: "Into the Inkdark",
    releasedOn: "2027-02-12",
    note: "the date it is out everywhere, by the official Disney Lorcana product page, with prerelease from 5 February",
    source: "https://disneylorcana.com/en/product/into-the-inkdark/",
  },
};

/** The set's release day: the publisher's where it is listed above, else TCGplayer's (an ISO day or timestamp), else null. */
export const setReleaseDay = (id: number, tcgplayerDay: string | null | undefined): string | null =>
  SET_RELEASES[id]?.releasedOn ?? (tcgplayerDay ? tcgplayerDay.slice(0, 10) : null);

/** Where the day comes from, to finish "<day>, ...". */
export const releaseNote = (id: number): string => SET_RELEASES[id]?.note ?? "the date TCGplayer lists for the set";
