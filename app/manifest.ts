import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cosette Kiosk OS",
    short_name: "Cosette Kiosk",
    description: "Multi-tenant self-service retail and AI assistance.",
    start_url: "/launch/thee-herbal-blessing/jackson-farish-st",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#202622",
    orientation: "any"
  };
}
