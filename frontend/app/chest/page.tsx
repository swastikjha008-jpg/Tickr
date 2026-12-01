import type { Metadata } from "next";
import { ChestGame } from "@/components/chest/chest-game";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";

export const metadata: Metadata = {
  title: "The Chest",
  description:
    "Deposit test SOL, reset the 24-hour clock and try to be the last depositor. Devnet demo, no real funds.",
};

export default function ChestPage() {
  return (
    <div className="flex min-h-screen flex-col bg-grid">
      <Navbar />
      <main className="flex flex-1 items-center px-5 py-4 sm:px-8 sm:py-6">
        <ChestGame />
      </main>
      <Footer />
    </div>
  );
}
