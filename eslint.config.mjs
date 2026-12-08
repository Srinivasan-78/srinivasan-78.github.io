import coreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...coreWebVitals,
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
    },
  },
  {
    // .claude/** and the unzipped bundle hold local-only third-party skills (PROMPT.md Phase −1); not site code.
    // .cache/** holds the bundles scripts/render-helmets.ts builds (gitignored).
    ignores: ["out/**", "worker/**", ".next/**", ".cache/**", ".claude/**", "srinidevops-f1-bundle/**", "assets-src/**"],
  },
];

export default eslintConfig;

