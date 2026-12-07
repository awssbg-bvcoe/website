import { TileWipe } from "@/components/builder/TileWipe";
import { About } from "@/components/sections/About";
import { Advisor } from "@/components/sections/Advisor";
import { Footer } from "@/components/sections/Footer";
import { Heads } from "@/components/sections/Heads";
import { Hero } from "@/components/sections/Hero";
import { Join } from "@/components/sections/Join";
import { Nav } from "@/components/sections/Nav";
import { Partner } from "@/components/sections/Partner";
import { Programs } from "@/components/sections/Programs";
import { Team } from "@/components/sections/Team";
import { homeJsonLd, jsonLdScript } from "@/lib/seo";

export default function Home() {
  return (
    <>
      {/* Structured data: lets Google show the group as an organisation (logo, socials, people) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(homeJsonLd()) }} />
      <Nav />
      <main id="main">
        <Hero />
        <TileWipe seed={41} />
        <About />
        <TileWipe seed={7} from="end" />
        <Programs />
        <Team />
        <Heads />
        <TileWipe seed={19} />
        <Advisor />
        <Join />
        <TileWipe seed={53} from="end" />
        <Partner />
      </main>
      <Footer />
    </>
  );
}
