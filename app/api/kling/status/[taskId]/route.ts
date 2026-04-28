import { NextResponse } from 'next/server';
import { klingRequest } from '@/lib/kling_client';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const p = await params;
    const { taskId } = p;
    
    if (taskId.startsWith('mock-task-')) {
      const timestamp = parseInt(taskId.split('-')[2] || '0', 10);
      const isDone = Date.now() - timestamp > 4000;
        
      if (!isDone) {
         return NextResponse.json({
             data: { 
                 task_status: 'processing', 
                 status: 'processing', 
                 task_id: taskId 
             }
         });
      }
        
      return NextResponse.json({
          data: { 
              task_status: 'succeed',
              status: 'succeed', 
              task_id: taskId,
              task_result: {
                videos: [
                    {
                        url: 'https://www.w3schools.com/html/mov_bbb.mp4'
                    }
                ]
              },
              works: [
                  {
                      video: {
                          resource: 'https://www.w3schools.com/html/mov_bbb.mp4'
                      }
                  }
              ]
          }
      });
    }

    const data = await klingRequest(`/v1/videos/text2video/${taskId}`, 'GET');
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Kling Status Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
