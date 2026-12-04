import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Projects", description: "The project catalogue now lives on Off Track.", path: "/off-track/", noindex: true });

export default function Page() {
  return <Redirect to="/off-track/" label="Off Track" />;
}
