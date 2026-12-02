import crypto from 'node:crypto';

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
  const redirectUri = `${resolveBaseUrl(request)}/auth/tiktok/callback`;

  if (!isRealSecretValue(clientKey) || !isRealSecretValue(clientSecret)) {
    return Response.json(
      { error: 'TIKTOK_OAUTH_NOT_CONFIGURED', callbackUrl: redirectUri },
      { status: 503 }
    );
  }

  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      cv: codeVerifier,
      ru: redirectUri,
      exp: Date.now() + 10 * 60 * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', clientSecret).update(payload).digest('base64url');
  const state = `${payload}.${sig}`;

  const params = new URLSearchParams({
    client_key: clientKey,
    scope: 'user.info.basic,user.info.profile,user.info.stats,video.list',
    response_type: 'code',
    redirect_uri: redirectUri,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  return Response.json({
    url: `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`,
    callbackUrl: redirectUri,
  });
}
