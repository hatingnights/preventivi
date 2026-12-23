import type { NextConfig } from 'next';

// A static export: there is no server, so nothing the visitor types can leave the browser.
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  // Do not let `next dev` write an AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: import.meta.dirname },
};

export default config;
