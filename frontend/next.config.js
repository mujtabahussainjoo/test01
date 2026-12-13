/** @type {import('next').NextConfig} */
// BACKEND_URL is read at server start (per environment) via `docker run -e BACKEND_URL=...`
// The browser always calls the same origin (/api/...) so the image is environment-agnostic.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000";

module.exports = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/:path*`,
      },
    ];
  },
};
