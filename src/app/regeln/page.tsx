import type { Metadata } from "next";
import { Rulebook } from "@/components/rulebook";

export const metadata: Metadata = { title: "Regelwerk" };

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Rulebook />
    </div>
  );
}
