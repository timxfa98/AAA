import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-6xl font-bold text-ice-gradient">404</p>
      <h1 className="mt-4 font-display text-2xl text-gold-100">In den Abgrund gefallen</h1>
      <p className="mt-2 text-ice-300/80">Diese Seite existiert nicht – wie ein Heal-Relikt, das jemand anderes geklaut hat.</p>
      <Link href="/" className={buttonVariants({ variant: "gold", className: "mt-6" })}>
        Zurück zum Regelwerk
      </Link>
    </div>
  );
}
