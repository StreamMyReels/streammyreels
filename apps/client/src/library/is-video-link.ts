/** Links that surely lead to one video need no look at the site first. */
export function isVideoLink(link: string): boolean {
  const { hostname, pathname, searchParams } = new URL(link);
  const site = hostname.replace(/^(www|m|music)\./, '');
  if (site === 'youtu.be') return true;
  if (site !== 'youtube.com') return false;
  return pathname === '/watch'
    ? searchParams.has('v')
    : pathname.startsWith('/shorts/');
}
