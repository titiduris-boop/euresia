import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/config/app-config";

export const alt = APP_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", height: "100%", padding: 80, background: "#070B17", color: "#F8FAFC" }}>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 700 }}>{APP_NAME}</div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 40 }}>Fais monter ton niveau de culture générale comme dans un jeu.</div>
      </div>
    ),
    size,
  );
}
