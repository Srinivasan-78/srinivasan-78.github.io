import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Crew", description: "Teams and upstream now live on Crew.", path: "/crew/", noindex: true });

export default function Page() {
  return <Redirect to="/crew/" label="Crew" />;
}
