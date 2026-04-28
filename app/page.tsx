import { getProjects, createProject, deleteProject, createDemoProject } from '@/app/actions';
import { redirect } from 'next/navigation';
import { Plus, Video, Trash2, Home, Film, Sparkles, Settings, PlayCircle } from 'lucide-react';
import Link from 'next/link';

export default async function Dashboard() {
  const projects = await getProjects();

  async function handleCreate(formData: FormData) {
    'use server'
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const platform = formData.get('platform') as string;
    
    if (name) {
      const id = await createProject({ name, description, platform });
      redirect(`/editor/${id}`);
    }
  }

  async function handleCreateDemo() {
    'use server'
    const id = await createDemoProject();
    redirect(`/editor/${id}`);
  }

  async function handleDelete(id: string) {
    'use server'
    await deleteProject(id);
  }

  return (
    <div className="flex h-screen bg-[#050505] text-[#e2e8f0] font-sans relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[2px] bg-gradient-to-r from-transparent via-[#8b5cf6] to-transparent shadow-[0_0_15px_#8b5cf6] z-50 pointer-events-none"></div>
      <aside className="w-[240px] border-r border-[#1f2937] bg-[#0a0a0a] p-5 shrink-0 flex flex-col z-10">
        <div className="flex items-center gap-2 mb-8 py-2">
          <span className="font-extrabold text-2xl tracking-tight">Kling<span className="text-[#8b5cf6]">Studio</span></span>
        </div>
        
        <nav className="flex flex-col gap-2 flex-grow">
          <Link href="/" className="flex items-center gap-3 px-4 py-3 bg-[#8b5cf6]/10 text-[#a78bfa] rounded-lg border-l-[3px] border-[#8b5cf6] text-sm">
            <Home size={18} /> Dashboard
          </Link>
        </nav>
      </aside>

      <main className="flex-1 overflow-auto p-8 relative bg-[#000]">
        <header className="mb-8 mt-4 flex justify-between items-end border-b border-[#1f2937] pb-6">
          <div>
            <h1 className="text-2xl font-bold">Projects</h1>
            <p className="text-[#94a3b8] text-sm mt-1">Manage your AI-generated video projects</p>
          </div>
          <form action={handleCreateDemo}>
            <button type="submit" className="flex items-center gap-2 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white px-4 py-2 rounded-[6px] font-semibold transition-colors cursor-pointer text-sm">
               <PlayCircle size={16} /> Load Demo Project
            </button>
          </form>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <div className="bg-[#0a0a0a] border border-[#1f2937] rounded-xl p-6 shadow-sm flex flex-col items-center justify-center text-center">
            <h2 className="text-lg font-semibold mb-2 text-[#e2e8f0]">New Project</h2>
            <p className="text-xs text-[#64748b] mb-6">Start a new video for YouTube Shorts, TikTok, or Reels</p>
            
            <form action={handleCreate} className="w-full flex flex-col gap-3">
              <input 
                name="name" 
                placeholder="Project Name" 
                required 
                className="w-full bg-[#111] border border-[#334155] rounded-[6px] px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[#8b5cf6]"
              />
              <input 
                name="description" 
                placeholder="Description" 
                className="w-full bg-[#111] border border-[#334155] rounded-[6px] px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[#8b5cf6]"
              />
              <select name="platform" className="w-full bg-[#111] border border-[#334155] rounded-[6px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#8b5cf6] text-white">
                <option value="youtube">YouTube Shorts</option>
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram Reels</option>
              </select>
              <button type="submit" className="mt-2 w-full flex items-center justify-center gap-2 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white py-3 rounded-[6px] font-semibold transition-colors cursor-pointer text-sm">
                <Plus size={16} /> Create Project
              </button>
            </form>
          </div>

          {projects.map((project) => (
            <div key={project.id} className="bg-[#0a0a0a] border border-[#1f2937] rounded-xl overflow-hidden shadow-sm flex flex-col group relative">
               <div className="h-36 bg-[#111] border-b border-[#1f2937] flex items-center justify-center text-[#334155]">
                  <Video size={48} />
               </div>
               <div className="p-5 flex-1 flex flex-col">
                 <div className="flex justify-between items-start mb-1">
                   <Link href={`/editor/${project.id}`} className="hover:text-[#a78bfa] transition-colors">
                     <h3 className="font-semibold text-[15px] line-clamp-1 text-[#e2e8f0]">{project.name}</h3>
                   </Link>
                 </div>
                 {project.description && (
                   <p className="text-[#64748b] text-xs mb-4 line-clamp-2 mt-1">{project.description}</p>
                 )}
                 <div className="mt-auto flex items-center justify-between text-[10px] uppercase tracking-wider text-[#94a3b8] font-medium pt-4">
                   <span className="bg-[#1e1b4b] text-[#a78bfa] px-2 py-1 rounded-[4px]">{project.platform}</span>
                   <span suppressHydrationWarning>{new Date(project.created_at).toLocaleDateString()}</span>
                 </div>
               </div>
               
               <form action={handleDelete.bind(null, project.id)} className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button type="submit" className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-colors cursor-pointer" title="Delete Project">
                   <Trash2 size={14} />
                 </button>
               </form>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
