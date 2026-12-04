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
    // .claude/** holds local-only third-party skills (PROMPT.md Phase −1); not site code.
    ignores: ["out/**", "worker/**", ".next/**", ".claude/**"],
  },
];

export default eslintConfig;

