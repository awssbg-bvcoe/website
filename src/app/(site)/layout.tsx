import { BuilderCursor } from "@/components/motion/BuilderCursor";
import { SiteBling } from "@/components/motion/SiteBling";
import { PixelTrail } from "@/components/motion/PixelTrail";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { SoundFx } from "@/components/motion/SoundFx";
import { ThemePicker } from "@/components/motion/ThemePicker";
import { accentBootScript } from "@/lib/accent";

/** The public site: smooth scroll, the cursor trail, the sound and colour controls and interface sounds. /admin and the 404 page skip these. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* Applies the visitor's saved site colour before first paint */}
      <script dangerouslySetInnerHTML={{ __html: accentBootScript }} />
      <SmoothScroll />
      {children}
      <PixelTrail />
      <BuilderCursor />
      <SiteBling />
      <ThemePicker />
      <SoundFx />
    </>
  );
}
