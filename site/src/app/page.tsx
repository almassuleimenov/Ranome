import { Arrival } from "@/components/Arrival";
import { CityMap } from "@/components/CityMap";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { House } from "@/components/House";
import { Lead } from "@/components/Lead";
import { Lobby } from "@/components/Lobby";
import { Plans } from "@/components/Plans";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Yard } from "@/components/Yard";

/** Дорога домой: въезд, фасад, двор, подъезд, дверь квартиры, дальше планировки. */
export default function Page() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main>
        <Arrival />
        <House />
        <Yard />
        <Lobby />
        <Plans />
        <CityMap />
        <Lead />
      </main>

      <Footer />
    </>
  );
}
