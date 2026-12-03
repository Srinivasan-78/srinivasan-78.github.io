import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Contact", description: "The contact form is now at the foot of every page.", path: "", noindex: true });

export default function Page() {
  return <Redirect to="/#contact" label="the home page" />;
}
