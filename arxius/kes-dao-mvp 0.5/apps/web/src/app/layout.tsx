import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KES DAO · Espai Jove",
  description: "Participació, comunitat i governança de l'Espai Jove"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ca"><body>{children}</body></html>;
}
