import type { MetadataRoute } from 'next';
import { getCanonicalSiteOrigin } from '@/lib/adsense';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  const siteOrigin = getCanonicalSiteOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
    ],
    sitemap: new URL('sitemap.xml', siteOrigin).toString(),
  };
}
