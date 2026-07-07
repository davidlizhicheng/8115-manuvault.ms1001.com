import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172018",
        moss: "#5c6f48",
        paper: "#f7f4ea",
        line: "#d8d2c2",
        clay: "#b36a45",
        blue: "#315f8c"
      }
    }
  },
  plugins: []
};
export default config;
