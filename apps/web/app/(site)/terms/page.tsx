import { LegalPage } from "../../../components/legal/legal-page";
import { TERMS } from "../../../lib/pages/legal-docs";
import { ROUTES } from "../../../lib/routes";
import { pageMeta } from "../../../lib/site";

export const metadata = pageMeta({
  title: "Terms of Service | Matr Studio",
  description: TERMS.description,
  path: ROUTES.terms,
});

export default function TermsPage() {
  return <LegalPage doc={TERMS} />;
}
