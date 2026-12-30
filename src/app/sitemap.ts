import type { MetadataRoute } from 'next';
import { getCanonicalSiteOrigin } from '@/lib/adsense';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteOrigin = getCanonicalSiteOrigin();
  const lastModified = new Date('2026-12-30');

  return [
    {
      url: new URL('', siteOrigin).toString(),
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: new URL('about/', siteOrigin).toString(),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: new URL('privacy/', siteOrigin).toString(),
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];
}
