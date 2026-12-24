import type { Metadata, Viewport } from "next";
import { Golos_Text, Oranienbaum } from "next/font/google";
import "./tokens.css";
import "./globals.css";

const display = Oranienbaum({ weight: "400", subsets: ["cyrillic", "latin"], variable: "--face-display", display: "swap" });
const body = Golos_Text({ weight: ["400", "500"], subsets: ["cyrillic", "latin"], variable: "--face-body", display: "swap" });

export const metadata: Metadata = {
  title: "ЖК «Реномэ» в Тольятти, улица Голосова",
  description: "Жилой комплекс «Реномэ» на улице Голосова в Центральном районе Тольятти. Фасады, двор, лобби, планировки и 3D-карта района.",
  openGraph: { title: "ЖК «Реномэ» в Тольятти", locale: "ru_RU", type: "website" },
};
export const viewport: Viewport = { themeColor: "#1b1510" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ru" suppressHydrationWarning className={`${display.variable} ${body.variable}`}><body>
    <script dangerouslySetInnerHTML={{ __html: "if(location.hash.length>1)document.documentElement.dataset.intro='off'" }} />
    <noscript><style>{".intro{display:none}.shot-frame{clip-path:none!important}"}</style></noscript>
    {children}
  </body></html>;
}
