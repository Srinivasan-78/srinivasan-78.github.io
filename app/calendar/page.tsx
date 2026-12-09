import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Season", description: "The race calendar now lives on Season.", path: "/season/", noindex: true });

export default function Page() {
  return <Redirect to="/season/" label="Season" />;
}
