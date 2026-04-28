'use server'

import { db, Project, Clip } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { revalidatePath } from 'next/cache';

export async function getProjects(): Promise<Project[]> {
  return db.getProjects();
}

export async function createProject(data: { name: string; description: string; platform: string }) {
  const id = uuidv4();
  db.addProject({
    id,
    name: data.name,
    description: data.description,
    platform: data.platform,
    created_at: new Date().toISOString()
  });
  revalidatePath('/');
  return id;
}

export async function createDemoProject() {
  const projectId = uuidv4();
  db.addProject({
    id: projectId,
    name: 'Demo: Cyberpunk Story',
    description: 'An example project with mock generated clips',
    platform: 'youtube',
    created_at: new Date().toISOString()
  });
  
  db.addClip({
    id: uuidv4(),
    project_id: projectId,
    url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    prompt: 'A cyberpunk city night view',
    duration: 5,
    task_id: 'demo-task-1',
    status: 'succeed',
    created_at: new Date().toISOString()
  });

  db.addClip({
    id: uuidv4(),
    project_id: projectId,
    url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    prompt: 'Neon signs flickering in the rain',
    duration: 5,
    task_id: 'demo-task-2',
    status: 'succeed',
    created_at: new Date(Date.now() + 1000).toISOString() // 1 second later
  });
  
  revalidatePath('/');
  return projectId;
}

export async function deleteProject(id: string) {
  db.deleteProject(id);
  revalidatePath('/');
}

export async function getClips(projectId: string): Promise<Clip[]> {
  return db.getClips(projectId);
}

export async function addClip(projectId: string, data: { prompt: string, duration: number, task_id: string, status: string }) {
  const id = uuidv4();
  db.addClip({
    id,
    project_id: projectId,
    url: null,
    prompt: data.prompt,
    duration: data.duration,
    task_id: data.task_id,
    status: data.status,
    created_at: new Date().toISOString()
  });
  revalidatePath(`/editor/${projectId}`);
  return id;
}

export async function updateClipStatus(id: string, status: string, url?: string) {
  db.updateClip(id, { status, ...(url ? { url } : {}) });
}

export async function deleteClip(id: string) {
  db.deleteClip(id);
}
