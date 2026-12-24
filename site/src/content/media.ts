import type { StaticImageData } from "next/image";
import corner from "./renders/facade-corner.jpg";
import side from "./renders/facade-side.jpg";
import rear from "./renders/facade-rear.jpg";
import street from "./renders/street.jpg";
import entrance from "./renders/entrance.jpg";
import courtyard from "./renders/courtyard.jpg";
import playground from "./renders/playground.jpg";
import portal from "./renders/p06-X2.jpg";
import cornice from "./renders/p06-X3.jpg";
import mirror from "./renders/p10-X2.jpg";
import lobby from "./renders/p10-X3.jpg";
import corridor from "./renders/p11-X2.jpg";
import stairs from "./renders/p11-X3.jpg";
import placeholder from "./placeholder.png";

/** Рендеры из презентации snp.arch. Чего ещё нет, стоит заглушка: замените импорт, и картинка сменится везде. */
export const media = { corner, side, rear, street, entrance, courtyard, playground, portal, cornice, mirror, lobby, corridor, stairs, placeholder };

export type Plan = { id: string; rooms: 1 | 2 | 3; code: string; title: string; area: number | null; plan: StaticImageData; interior: StaticImageData };

/** Планировок пока нет. Когда придут: впишите площадь и картинки, остальное подхватится само. */
export const plans: Plan[] = ([1, 1, 2, 2, 3, 3] as const).map((rooms, i) => ({
  id: `plan-${i + 1}`,
  rooms,
  code: `${rooms}${"АБ"[i % 2]}`,
  title: ["Однокомнатная", "Двухкомнатная", "Трёхкомнатная"][rooms - 1],
  area: null,
  plan: placeholder,
  interior: placeholder,
}));
