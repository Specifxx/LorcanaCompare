// The launch alert as one slim row, where launch readers land (owner, 2027-01-01; DECISIONS.md): the home page, a guide about a coming set and
// that set's page. Until then the only sign-up stood on the pre-order page, which few of them open. Nothing from release day on: the pre-order
// page keeps it then, beside the launch board.
import { LaunchAlert, type LaunchPlace } from "./LaunchAlert";
import { LAUNCH_BOX_MSRP, launchRowSet } from "@/lib/launch";
import { preorderSetList } from "@/lib/hubs";
import { SITE } from "@/site.config";
import type { SetInfo } from "@/lib/site-types";

export function LaunchAlertRow({ set, place }: { set: SetInfo | null | undefined; place: Exclude<LaunchPlace, "preorder"> }) {
  const s = launchRowSet(set, place);
  if (!SITE.priceAlerts || !s || !preorderSetList().some((x) => x.id === s.id)) return null;
  return <LaunchAlert site={SITE.key} setSlug={s.slug} setName={s.name} msrp={LAUNCH_BOX_MSRP[s.slug] ?? {}} released={false} publisher="Ravensburger" place={place} />;
}
