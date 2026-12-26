// Landing page ("Landing · Desktop · Mobbin style" in the Figma Waitlist page). Exactly one <h1>:
// the hero headline. The design's Patterns, Templates, Brand & emails and FAQ sections are hidden
// layers in Figma, so they are not built.
import { BuiltToHelp } from "../../components/landing/built-to-help";
import { Community } from "../../components/landing/community";
import { Hero } from "../../components/landing/hero";
import { SubmitCard } from "../../components/landing/submit-card";
import { SystemRail } from "../../components/landing/system-rail";
import { Who } from "../../components/landing/who";
import { Why } from "../../components/landing/why";

export default function HomePage() {
  return (
    <main>
      <Hero />
      <BuiltToHelp />
      <SystemRail />
      <Community />
      <Why />
      <Who />
      <SubmitCard />
    </main>
  );
}
