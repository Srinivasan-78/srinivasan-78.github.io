import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Certifications", description: "The certifications now live on On Track.", path: "/on-track/", noindex: true });

export default function Page() {
  return <Redirect to="/on-track/#certifications" label="On Track" />;
}
