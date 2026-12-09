import Redirect from "@/components/pages/Redirect";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Garage", description: "Side projects and hobbies now live in the Garage.", path: "/garage/", noindex: true });

export default function Page() {
  return <Redirect to="/garage/" label="Garage" />;
}
