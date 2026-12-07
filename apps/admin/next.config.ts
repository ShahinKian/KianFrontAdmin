import type { NextConfig } from "next";
const config: NextConfig = {transpilePackages:["@kian/ui"],poweredByHeader:false,experimental:{serverActions:{bodySizeLimit:"21mb"}}};
export default config;
