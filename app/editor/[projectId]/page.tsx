import { getProjects, getClips } from '@/app/actions';
import { notFound } from 'next/navigation';
import ClientEditor from './ClientEditor';

export default async function EditorPage({ params }: { params: Promise<{ projectId: string }> }) {
  const p = await params;
  const projectId = p.projectId;
  const projects = await getProjects();
  const project = projects.find(p => p.id === projectId);
  
  if (!project) notFound();
  
  const clips = await getClips(projectId);
  
  return <ClientEditor project={project} initialClips={clips} />;
}
