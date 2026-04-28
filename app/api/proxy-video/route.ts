import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const videoUrl = searchParams.get('url');

  if (!videoUrl) {
    return new NextResponse('Missing url parameter', { status: 400 });
  }

  try {
    const res = await fetch(videoUrl);
    if (!res.ok) throw new Error(`Fetch failed: ${res.statusText}`);
    
    // Create new headers based on the original response
    const headers = new Headers(res.headers);
    // Add CORS headers so client can read the blob
    headers.set('Access-Control-Allow-Origin', '*');
    
    return new NextResponse(res.body, {
      status: res.status,
      headers
    });
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}
