import { SignJWT } from 'jose';

export async function getKlingToken() {
  const ak = process.env.KLING_ACCESS_KEY;
  const sk = process.env.KLING_SECRET_KEY;

  if (!ak || !sk) {
    throw new Error('Kling API keys not configured. Please set KLING_ACCESS_KEY and KLING_SECRET_KEY in your environment secrets.');
  }

  const secret = new TextEncoder().encode(sk);
  const alg = 'HS256';

  const jwt = await new SignJWT({ iss: ak })
    .setProtectedHeader({ alg, typ: 'JWT' })
    .setExpirationTime('1h')
    .setNotBefore('-5s')
    .sign(secret);

  return jwt;
}

export async function klingRequest(endpoint: string, method: 'GET' | 'POST', body?: any) {
  const token = await getKlingToken();
  const baseUrl = process.env.KLING_BASE_URL || 'https://api.klingapi.com';

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Kling API Error (${response.status}): ${errorData}`);
  }

  return response.json();
}
