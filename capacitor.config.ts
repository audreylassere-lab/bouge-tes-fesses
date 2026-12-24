import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.bougetesfesses.app",
  appName: "Bouge tes fesses",
  webDir: "out",
  server: {
    androidScheme: "https",
  },
};

export default config;
