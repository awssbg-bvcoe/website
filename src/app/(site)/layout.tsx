import { PixelTrail } from "@/components/motion/PixelTrail";
import { Preloader } from "@/components/motion/Preloader";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { ThemePicker } from "@/components/motion/ThemePicker";
import { accentBootScript } from "@/lib/accent";

/** The public site: intro screen, smooth scroll, the cursor trail and the site colour palette. /admin and the 404 page skip these. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* Applies the visitor's saved site colour before first paint */}
      <script dangerouslySetInnerHTML={{ __html: accentBootScript }} />
      <Preloader />
      <SmoothScroll />
      {children}
      <PixelTrail />
      <ThemePicker />
    </>
  );
}
