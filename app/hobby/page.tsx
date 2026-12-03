import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Hobbies", description: "The hobbies now live on Off Track.", path: "/off-track/", noindex: true });

export default function Page() {
  return <Redirect to="/off-track/#hobbies" label="Off Track" />;
}
