import { ImageResponse } from "next/og";

// Next.js dynamic OG image — generated at build time / on demand.
// Shown in X/Twitter, Open Graph previews, and any social card slot.
//
// Image size follows the social-graph recommendation (1200 × 630).

export const alt = "Coasty Rescue — Prior Auth That Survives the Chaos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background:
            "linear-gradient(135deg, #0d1140 0%, #1b1f58 60%, #3f4a9c 100%)",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          color: "#ffffff",
          padding: "72px",
          position: "relative",
        }}
      >
        {/* Top-left brand mark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 84,
              height: 84,
              borderRadius: 22,
              background: "linear-gradient(135deg, #5e6ad2, #3f4a9c)",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
            }}
          >
            {/* Lightning bolt */}
            <svg
              viewBox="0 0 32 32"
              width="40"
              height="40"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 19 4 L 13 13 L 17 13 L 14 19 L 22 10 L 18 10 Z"
                fill="#ffffff"
                stroke="#262d6c"
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                lineHeight: 1.05,
              }}
            >
              Coasty Rescue
            </div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 500,
                letterSpacing: "0.16em",
                color: "#8b94e6",
                marginTop: 6,
              }}
            >
              PRIOR AUTH THAT SURVIVES THE CHAOS
            </div>
          </div>
        </div>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Headline */}
        <div
          style={{
            fontSize: 86,
            fontWeight: 800,
            letterSpacing: "-0.04em",
            lineHeight: 1.05,
            color: "#ffffff",
            maxWidth: 980,
            display: "flex",
          }}
        >
          An adversarial payer portal.
          <br />
          Coasty reads the screen.
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 32,
          }}
        >
          {/* Heartbeat accent */}
          <svg
            viewBox="0 0 800 60"
            width="640"
            height="60"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M 0 30 L 80 30 L 110 30 L 130 12 L 150 50 L 170 6 L 190 60 L 210 24 L 230 30 L 800 30"
              fill="none"
              stroke="#ff5470"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Tagline + chips */}
        <div
          style={{
            display: "flex",
            marginTop: 28,
            fontSize: 22,
            fontWeight: 500,
            color: "#cfd3f0",
            maxWidth: 920,
            lineHeight: 1.5,
          }}
        >
          Prior authorization · 6 staged chaos events · human approval gate ·
          zero selectors rebuilt
        </div>

        {/* Bottom-right footer */}
        <div
          style={{
            display: "flex",
            position: "absolute",
            right: 72,
            bottom: 56,
            fontSize: 18,
            color: "#8b94e6",
            fontWeight: 500,
            letterSpacing: "0.04em",
          }}
        >
          @coastyai · #coastyworkflowchallenge
        </div>
      </div>
    ),
    { ...size },
  );
}
