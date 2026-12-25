import { media } from "@/content/media";
import { Shot } from "./Shot";

export function Yard() {
  return (
    // Дорога домой, блок 3. Заголовок, короткий текст и один кадр во всю ширину: https://pda.archi/en
    <section id="dvor" className="yard" data-theme="paper">
      <h2>Детская площадка прямо у подъезда</h2>
      <p>На площадке горки и лестницы, дорожки обсажены живой изгородью и цветущим кустарником. Во двор въезжают через шлагбаум, по границе участка идёт забор из реек с волнистым верхом.</p>
      <Shot src={media.yard} alt="Двор: детский городок, вход в дом и цветущий кустарник" sizes="(max-width: 820px) 280vw, 100vw" drift={-4} focus="14% 70%" />
    </section>
  );
}
