import { NextResponse } from 'next/server';
import { klingRequest } from '@/lib/kling_client';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // body expected: { prompt, duration, aspect_ratio, mode }
    // Kling payload:
    // model_name is required: Kling-v1
    const payload = {
      model_name: 'kling-v1',
      prompt: body.prompt,
      duration: body.duration || '5', // 5 or 10
      aspect_ratio: body.aspect_ratio || '16:9', // 16:9, 9:16, 1:1
      mode: body.mode === 'professional' ? 'pro' : 'std', // std, pro
    };

    const data = await klingRequest('/v1/videos/text2video', 'POST', payload);
    return NextResponse.json(data);
  } catch (error: any) {
    if (error.message.includes('Account balance not enough') || error.message.includes('1102')) {
      console.warn('Mocking Kling API due to insufficient balance');
      return NextResponse.json({
          data: { task_id: 'mock-task-' + Date.now() },
          message: 'Mock task created due to insufficient balance'
      });
    }
    console.error('Kling Generate Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
