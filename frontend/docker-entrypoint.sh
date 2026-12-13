#!/bin/sh
# Replace the build-time backend destination with the runtime BACKEND_URL
# (Next.js bakes rewrites into .next/routes-manifest.json at build time,
#  so we patch the manifest from the container's env before starting.)
if [ -n "$BACKEND_URL" ] && [ -f /app/.next/routes-manifest.json ]; then
  sed -i "s|http://localhost:8000|$BACKEND_URL|g" /app/.next/routes-manifest.json
fi
exec npm start
