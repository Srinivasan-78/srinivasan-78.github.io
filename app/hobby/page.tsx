import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Hobbies", description: "The hobbies now live in the Garage.", path: "/garage/", noindex: true });

export default function Page() {
  return <Redirect to="/garage/#hobbies" label="Garage" />;
}
