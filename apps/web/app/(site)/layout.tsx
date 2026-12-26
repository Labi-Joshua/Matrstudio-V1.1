import type { ReactNode } from "react";
import { Footer } from "../../components/landing/footer";
import { Nav } from "../../components/landing/nav";
import { SmoothScroll } from "../../components/smooth-scroll";

/** Every marketing page shares the same nav and footer. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <Nav />
      {children}
      <Footer />
    </>
  );
}
