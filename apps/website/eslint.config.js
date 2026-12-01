import { nextJsConfig } from "@growexa/eslint-config/next";

export default [
  { ignores: ["scripts/**"] },
  ...nextJsConfig,
];
