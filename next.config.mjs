/** @type {import('next').NextConfig} */
const mediaHost = process.env.NEXT_PUBLIC_MEDIA_HOST;

const remotePatterns = [
  {
    protocol: 'https',
    hostname: 'images.unsplash.com',
  },
  // Hostinger Media CDN หลัก (thaimediacdn.com)
  {
    protocol: 'https',
    hostname: 'thaimediacdn.com',
  },
  {
    protocol: 'https',
    hostname: '**.thaimediacdn.com',
  },
  // โฮสต์สำรองเดิมและ CDN อื่นๆ
  {
    protocol: 'https',
    hostname: 'wppluginthai.com',
  },
  {
    protocol: 'https',
    hostname: '**.susercontent.com',
  },
  {
    protocol: 'https',
    hostname: '**.supabase.co',
  },
];

if (
  mediaHost &&
  !['thaimediacdn.com', 'wppluginthai.com', 'images.unsplash.com'].includes(mediaHost)
) {
  remotePatterns.push({
    protocol: 'https',
    hostname: mediaHost,
  });
}

const nextConfig = {
  serverExternalPackages: ['sharp'],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns,
  },
};

export default nextConfig;
