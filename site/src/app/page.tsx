import { About } from "@/components/About";
import { CityMap } from "@/components/CityMap";
import { EveningHero } from "@/components/EveningHero";
import { Facade } from "@/components/Facade";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Lead } from "@/components/Lead";
import { Lobby } from "@/components/Lobby";
import { Intro } from "@/components/Intro";
import { Plans } from "@/components/Plans";
import { Shot } from "@/components/Shot";
import { SmoothScroll } from "@/components/SmoothScroll";
import { media } from "@/content/media";

export default function Page() {
  return (
    <>
      <Intro />
      <SmoothScroll />
      <Header />
      <main>
        <EveningHero />
        <About />

        <Facade />

        {/* Композиция A, блок 5. Текст и кадр разной высоты: https://tyshahello.win/ */}
        <section id="dvor" className="yard" data-theme="paper">
          <h2>Во двор въезжают через шлагбаум</h2>
          <p>По границе участка идёт забор из реек, его верх поднимается волнами. Внутри детская площадка с горками и лестницами, дорожки обсажены живой изгородью и цветущим кустарником.</p>
          <Shot className="yard-main" src={media.playground} alt="Детская площадка во дворе, за ней два крыла дома" sizes="(max-width: 820px) 100vw, 66vw" drift={-7} />
          <Shot className="yard-second" src={media.street} alt="Въезд со стелой «Реномэ», шлагбаум и волнистый забор" sizes="(max-width: 820px) 100vw, 40vw" drift={7} />
        </section>

        <Lobby />
        <Plans />
        <CityMap />
        <Lead />
      </main>

      <Footer />
    </>
  );
}
