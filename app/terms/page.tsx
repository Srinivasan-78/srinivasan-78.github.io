import LegalPage from "@/components/pages/LegalPage";
import { TERMS_COPY } from "@/lib/data/profile";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: TERMS_COPY.metaTitle, description: TERMS_COPY.metaDescription, path: "/terms/" });

export default function Terms() {
  return <LegalPage title={TERMS_COPY.heading} lead={TERMS_COPY.lead} updated={TERMS_COPY.updated} sections={TERMS_COPY.sections} cross={TERMS_COPY.crossLink} />;
}
