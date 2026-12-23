import { ImageResponse } from "next/og";

export const alt = "Tayari — Your process, handled.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PILLS = [
  "Free to submit",
  "WhatsApp coordination",
  "M-Pesa STK Push",
  "Live tracking",
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "68px 76px",
          background: "linear-gradient(135deg, #0b3a9c 0%, #082a75 62%, #061c52 100%)",
          color: "#ffffff",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "-120px",
            right: "-90px",
            width: "460px",
            height: "460px",
            borderRadius: "9999px",
            background: "rgba(14, 165, 233, 0.24)",
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderRadius: "9999px",
              border: "1px solid rgba(255,255,255,0.28)",
              background: "rgba(255,255,255,0.12)",
              padding: "10px 22px",
              fontSize: "20px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#e0f2fe",
            }}
          >
            TAYARI.TECH · KENYA
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "84px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Your process, handled.
          </div>
          <div
            style={{
              marginTop: "24px",
              fontSize: "30px",
              lineHeight: 1.38,
              color: "rgba(224, 242, 254, 0.92)",
            }}
          >
            Industrial attachments, internships, student project &amp; campus event
            sponsorships, and passport follow-up.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
          {PILLS.map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "14px",
                background: "rgba(14, 165, 233, 0.22)",
                border: "1px solid rgba(125, 211, 252, 0.45)",
                padding: "12px 20px",
                fontSize: "22px",
                fontWeight: 600,
                color: "#f0f9ff",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
