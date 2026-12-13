/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // The app serves no images, so keep the image optimizer endpoint switched off.
  images: { unoptimized: true },
  // The separate login pages were merged into one.
  async redirects() {
    return [{ source: '/:role(student|faculty|hod)/login', destination: '/login', permanent: false }]
  },
}

module.exports = nextConfig
