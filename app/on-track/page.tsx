import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Work", description: "Work and experience now live on Work.", path: "/work/", noindex: true });

export default function Page() {
  return <Redirect to="/work/" label="Work" />;
}
