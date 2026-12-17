import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import linksValidator from 'starlight-links-validator';

const repository = 'https://github.com/StreamMyReels/streammyreels';
const site = 'https://docs.streammyreels.com';

export default defineConfig({
  site,
  integrations: [
    starlight({
      title: 'StreamMyReels',
      description: 'Your self-hosted video library',
      logo: { src: './src/assets/logo.svg' },
      customCss: ['./src/styles/brand.css'],
      social: [{ icon: 'github', label: 'GitHub', href: repository }],
      editLink: { baseUrl: `${repository}/edit/master/apps/docs/` },
      lastUpdated: true,
      head: [
        {
          tag: 'meta',
          attrs: {
            property: 'og:image',
            content: `${site}/social-preview.png`,
          },
        },
      ],
      // The build fails on a broken link.
      plugins: [linksValidator({ exclude: ['http://localhost:*'] })],
      sidebar: [
        {
          label: 'Getting started',
          items: ['getting-started/installation', 'getting-started/quickstart'],
        },
        {
          label: 'User guide',
          items: [
            'guide/configure',
            'guide/maintenance',
            'guide/troubleshooting',
          ],
        },
        { label: 'Reference', items: ['reference/settings', 'reference/api'] },
        {
          label: 'Project',
          items: [
            'project/design',
            'project/decisions',
            'project/security',
            'project/limitations',
            'project/changelog',
            'project/development',
            'project/license',
          ],
        },
      ],
    }),
  ],
});
