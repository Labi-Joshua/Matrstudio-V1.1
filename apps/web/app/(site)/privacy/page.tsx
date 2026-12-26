import { LegalPage } from "../../../components/legal/legal-page";
import { PRIVACY } from "../../../lib/pages/legal-docs";
import { ROUTES } from "../../../lib/routes";
import { pageMeta } from "../../../lib/site";

export const metadata = pageMeta({
  title: "Privacy Policy | Matr Studio",
  description: PRIVACY.description,
  path: ROUTES.privacy,
});

// Figma "Waitlist" page: Privacy Policy · Desktop 976:32445, Tablet 978:32477, Mobile 978:32750.
export default function PrivacyPage() {
  return <LegalPage doc={PRIVACY} />;
}
