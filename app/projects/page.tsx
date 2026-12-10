import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Projects", description: "The project catalogue now lives in the Garage.", path: "/garage/", noindex: true });

export default function Page() {
  return <Redirect to="/garage/" label="Garage" />;
}
