import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Certifications", description: "The certifications now live on Work.", path: "/work/", noindex: true });

export default function Page() {
  return <Redirect to="/work/#certifications" label="Work" />;
}
