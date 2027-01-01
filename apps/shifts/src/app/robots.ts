import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/public-pages';

export default function robots(): MetadataRoute.Robots {
  return {
    // Sürücü sayfaları "noindex" taşır; Google bunu görebilsin diye burada engellenmez.
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
