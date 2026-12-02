function resolveBaseUrl(request: Request): string {
  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl && appUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(appUrl)) {
    return appUrl.replace(/\/+$/, '');
  }
  const prodUrl = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
  if (prodUrl) {
    return `https://${prodUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
  }
  const vercelUrl = (process.env.VERCEL_URL || '').trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
  }
  return new URL(request.url).origin;
}

function isRealSecretValue(val: string): boolean {
  const v = val.trim();
  if (v.length < 8) return false;
  const lower = v.toLowerCase();
  return (
    ![
      'skip',
      'none',
      'optional',
      'demo',
      'test',
      'later',
      'placeholder',
      'null',
      'undefined',
    ].includes(lower) && !lower.startsWith('my_')
  );
}

export function GET(request: Request) {
  const clientKey = (process.env.TIKTOK_CLIENT_KEY || '').trim();
  const clientSecret = (process.env.TIKTOK_CLIENT_SECRET || '').trim();
  const appBaseUrl = resolveBaseUrl(request);

  return Response.json({
    configured: isRealSecretValue(clientKey) && isRealSecretValue(clientSecret),
    callbackUrl: `${appBaseUrl}/auth/tiktok/callback`,
    appBaseUrl,
  });
}
