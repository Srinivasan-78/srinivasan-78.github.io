import LegalPage from "@/components/pages/LegalPage";
import { PRIVACY_COPY } from "@/lib/data/profile";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: PRIVACY_COPY.metaTitle, description: PRIVACY_COPY.metaDescription, path: "/privacy/" });

export default function Privacy() {
  return <LegalPage title={PRIVACY_COPY.heading} lead={PRIVACY_COPY.lead} updated={PRIVACY_COPY.updated} sections={PRIVACY_COPY.sections} cross={PRIVACY_COPY.crossLink} />;
}
