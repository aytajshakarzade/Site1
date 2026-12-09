import Link from "next/link";
import "./globals.css";
export default function RootNotFound() {
  return (
    <html lang="az"><body>
      <div style={{ padding: 64, fontFamily: "system-ui" }}>
        <p style={{ fontSize: 72, fontWeight: 800, color: "#FF385C" }}>404</p>
        <Link href="/az">Ana səhifə · Home · Главная</Link>
      </div>
    </body></html>
  );
}
