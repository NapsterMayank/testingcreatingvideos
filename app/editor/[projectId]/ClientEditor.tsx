'use client'

import { useState, useEffect, useRef } from 'react';
import { Project, Clip } from '@/lib/db';
import { Home, Play, Pause, Download, Wand2, Type, Music, Settings, Sparkles, Plus, Loader2, Video, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { addClip, updateClipStatus, deleteClip } from '@/app/actions';

export default function ClientEditor({ project, initialClips }: { project: Project, initialClips: Clip[] }) {
  const [activeTab, setActiveTab] = useState<'generate' | 'timeline' | 'ai'>('generate');
  const [clips, setClips] = useState<Clip[]>(initialClips);
  
  // Generator State
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState('5');
  const [aspectRatio, setAspectRatio] = useState(
    project.platform === 'youtube' ? '16:9' : '9:16'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorStr, setErrorStr] = useState('');

  // Timeline State
  const [timelineClips, setTimelineClips] = useState<Clip[]>(initialClips.filter(c => c.status === 'succeed'));
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  useEffect(() => {
    if (exporting) {
      setTimeout(() => setExportProgress(0), 0);
      const iv = setInterval(() => {
        setExportProgress(p => {
          if (p >= 100) {
            clearInterval(iv);
            return 100;
          }
          return p + 5;
        });
      }, 300);
      return () => clearInterval(iv);
    } else {
      setTimeout(() => setExportProgress(0), 0);
    }
  }, [exporting]);

  // Polling Effect
  useEffect(() => {
    const processingClips = clips.filter(c => 
      c.status === 'processing' || c.status === 'submitted' || (c.status === 'succeed' && !c.url)
    );
    if (processingClips.length === 0) return;

    const interval = setInterval(async () => {
      for (const clip of processingClips) {
        try {
          const res = await fetch(`/api/kling/status/${clip.task_id}`);
          const data = await res.json();
          console.log(`[Status Poll] Data for ${clip.task_id}:`, data);
          const taskStatus = data.data?.task_status || data.data?.status;
          if (taskStatus === 'succeed' || taskStatus === 'failed') {
             let videoUrl = data.data?.task_result?.videos?.[0]?.url 
                         || data.data?.task_result?.works?.[0]?.video?.resource 
                         || data.data?.works?.[0]?.video?.resource
                         || (data.data?.task_result?.works && data.data.task_result.works[0]?._links?.resource);
                         
             console.log(`extracted url for ${clip.task_id}:`, videoUrl);
             if (!videoUrl && taskStatus === 'succeed') {
                 // Try to recursively find any string ending with .mp4
                 const findUrl = (obj: any): string | null => {
                     if (!obj) return null;
                     if (typeof obj === 'string' && obj.startsWith('http')) return obj;
                     if (typeof obj === 'object') {
                         for (const key of Object.keys(obj)) {
                             const found = findUrl(obj[key]);
                             if (found) return found;
                         }
                     }
                     return null;
                 };
                 videoUrl = findUrl(data.data) || undefined;
             }
             
             await updateClipStatus(clip.id, taskStatus, videoUrl);
             setClips(prev => prev.map(c => 
               c.id === clip.id ? { ...c, status: taskStatus, url: videoUrl } : c
             ));
             if (taskStatus === 'succeed') {
                setTimelineClips(prev => [...prev, { ...clip, status: taskStatus, url: videoUrl }]);
             }
          }
        } catch (err) {
          console.error(err);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [clips]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setErrorStr('');
    try {
      const res = await fetch('/api/kling/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, duration, aspect_ratio: aspectRatio, mode: 'standard' })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.data?.task_id) {
        const newClip = {
           id: '', // db generated
           project_id: project.id,
           prompt,
           duration: parseInt(duration),
           task_id: data.data.task_id,
           status: 'processing',
           url: null,
           created_at: new Date().toISOString()
        };
        const dbId = await addClip(project.id, newClip);
        setClips([{ ...newClip, id: dbId }, ...clips]);
        setPrompt('');
      }
    } catch (err: any) {
      setErrorStr(err.message || 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGeminiGen = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/ai/script', {
        method: 'POST',
        body: JSON.stringify({ topic: prompt || project.name })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.prompts && data.prompts.length > 0) {
        setPrompt(data.prompts[0]);
      }
    } catch (err: any) {
      setErrorStr(err.message || 'AI Script failed');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#050505] text-[#e2e8f0] font-sans relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[2px] bg-gradient-to-r from-transparent via-[#8b5cf6] to-transparent shadow-[0_0_15px_#8b5cf6] z-50 pointer-events-none"></div>
      {/* Editor Sidebar */}
      <aside className="w-[72px] border-r border-[#1f2937] bg-[#0a0a0a] flex flex-col items-center py-4 gap-4 shrink-0 z-10">
         <Link href="/" className="p-3 hover:bg-[#8b5cf6]/10 rounded-lg transition-colors text-[#94a3b8] hover:text-[#a78bfa] mb-4" title="Home">
           <Home size={20} />
         </Link>
         <button onClick={() => setActiveTab('generate')} className={`p-3 transition-colors flex items-center justify-center w-full ${activeTab === 'generate' ? 'bg-[#8b5cf6]/10 text-[#a78bfa] border-l-[3px] border-[#8b5cf6]' : 'text-[#94a3b8] hover:bg-[#8b5cf6]/10 hover:text-[#a78bfa] border-l-[3px] border-transparent'}`} title="AI Video Generator">
           <Wand2 size={20} />
         </button>
         <button onClick={() => setActiveTab('timeline')} className={`p-3 transition-colors flex items-center justify-center w-full ${activeTab === 'timeline' ? 'bg-[#8b5cf6]/10 text-[#a78bfa] border-l-[3px] border-[#8b5cf6]' : 'text-[#94a3b8] hover:bg-[#8b5cf6]/10 hover:text-[#a78bfa] border-l-[3px] border-transparent'}`} title="Timeline Editor">
           <Video size={20} />
         </button>
         <button onClick={() => setActiveTab('ai')} className={`p-3 transition-colors flex items-center justify-center w-full ${activeTab === 'ai' ? 'bg-[#8b5cf6]/10 text-[#a78bfa] border-l-[3px] border-[#8b5cf6]' : 'text-[#94a3b8] hover:bg-[#8b5cf6]/10 hover:text-[#a78bfa] border-l-[3px] border-transparent'}`} title="AI Assistant">
           <Sparkles size={20} />
         </button>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Panel - Tools */}
        <div className="w-[320px] border-r border-[#1f2937] bg-[#0a0a0a] flex flex-col shrink-0">
           {activeTab === 'generate' && (
             <div className="p-5 h-full overflow-auto flex flex-col gap-5">
                <div>
                   <h2 className="text-[12px] uppercase tracking-widest text-[#64748b] mb-1 font-semibold">Generate Clip</h2>
                   <p className="text-xs text-[#94a3b8]">Powered by Kling AI</p>
                </div>
                {errorStr && <div className="p-3 bg-red-400/10 text-red-400 text-sm rounded-[6px] border border-red-500/20">{errorStr}</div>}
                <form onSubmit={handleGenerate} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="block text-[11px] uppercase tracking-wide font-semibold text-[#64748b]">Prompt</label>
                    <textarea 
                      value={prompt}
                      onChange={e => setPrompt(e.target.value)}
                      placeholder="Describe your scene..."
                      rows={4}
                      className="w-full bg-[#111] border border-[#334155] rounded-[6px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#8b5cf6] resize-none text-[#e2e8f0]"
                      required
                    />
                    <div className="flex flex-wrap gap-2 mt-1">
                      <button type="button" onClick={() => setPrompt("A cute fluffy golden retriever puppy running in a sunny green field, cinematic 4k, hyper-realistic, vivid colors.")} className="text-[10px] bg-[#1e293b] hover:bg-[#334155] text-[#94a3b8] px-2 py-1 rounded-[4px] transition-colors cursor-pointer border border-[#334155]">Puppy in field</button>
                      <button type="button" onClick={() => setPrompt("Cyberpunk city street at night, neon lights reflecting in puddles, rain pouring, steady panning shot, highly detailed.")} className="text-[10px] bg-[#1e293b] hover:bg-[#334155] text-[#94a3b8] px-2 py-1 rounded-[4px] transition-colors cursor-pointer border border-[#334155]">Cyberpunk City</button>
                      <button type="button" onClick={() => setPrompt("A hyper detailed macro shot of a single water drop falling onto a green leaf in slow motion, sunny lighting, 8k resolution.")} className="text-[10px] bg-[#1e293b] hover:bg-[#334155] text-[#94a3b8] px-2 py-1 rounded-[4px] transition-colors cursor-pointer border border-[#334155]">Macro Water Drop</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-2">
                      <label className="block text-[11px] uppercase tracking-wide font-semibold text-[#64748b]">Duration</label>
                      <select value={duration} onChange={e => setDuration(e.target.value)} className="w-full bg-[#111] border border-[#334155] rounded-[6px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#8b5cf6] text-[#e2e8f0] appearance-none">
                        <option value="5">5 Seconds</option>
                        <option value="10">10 Seconds</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="block text-[11px] uppercase tracking-wide font-semibold text-[#64748b]">Format</label>
                      <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)} className="w-full bg-[#111] border border-[#334155] rounded-[6px] px-3 py-2 text-[13px] focus:outline-none focus:border-[#8b5cf6] text-[#e2e8f0] appearance-none">
                        <option value="16:9">16:9 Landscape</option>
                        <option value="9:16">9:16 Portrait</option>
                        <option value="1:1">1:1 Square</option>
                      </select>
                    </div>
                  </div>
                  <button disabled={isGenerating} type="submit" className="mt-2 w-full flex items-center justify-center gap-2 bg-[#8b5cf6] hover:bg-[#7c3aed] disabled:opacity-50 text-white py-3 rounded-[6px] font-semibold transition-colors cursor-pointer text-sm">
                    {isGenerating ? <><Loader2 size={16} className="animate-spin" /> Generating...</> : <><Sparkles size={16} /> Generate Video</>}
                  </button>
                  
                  <button type="button" onClick={handleGeminiGen} disabled={isGenerating} className="w-full flex items-center justify-center gap-2 bg-[#111] hover:bg-[#1a1a1a] text-[#a78bfa] border border-[#334155] py-2 rounded-[6px] font-medium transition-colors cursor-pointer text-[12px]">
                    Enhance Prompt ✨
                  </button>
                </form>

                <div className="mt-6 border-t border-[#1f2937] pt-5">
                  <h3 className="text-[12px] uppercase tracking-widest text-[#64748b] mb-3 font-semibold">Active & Completed Tasks</h3>
                  <div className="flex flex-col gap-3">
                    {clips.map(clip => (
                      <div key={clip.id} className="bg-[#111] rounded-[8px] p-3 border border-[#334155] relative group overflow-hidden">
                         <div className="flex justify-between items-center mb-2">
                           <span className="text-[10px] font-mono tracking-wider bg-[#1e1b4b] px-2 py-0.5 rounded text-[#a78bfa] uppercase">{clip.status}</span>
                           <span suppressHydrationWarning className="text-[10px] text-[#64748b]">{new Date(clip.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                         </div>
                         <p className="text-[12px] text-[#94a3b8] line-clamp-2 leading-relaxed">{clip.prompt}</p>
                         
                         {clip.status === 'succeed' && clip.url && (
                           <div className="mt-3 relative w-full aspect-video bg-[#000] rounded-[6px] overflow-hidden border border-[#2d2d2d]">
                             <video src={clip.url} className="w-full h-full object-cover" controls preload="metadata" />
                           </div>
                         )}
                         {clip.status === 'processing' && (
                           <div className="mt-3">
                             <div className="h-[4px] bg-[#1e293b] rounded-[2px] overflow-hidden w-full">
                               <div className="h-full bg-[#8b5cf6] w-2/3 animate-pulse"></div>
                             </div>
                             <div className="mt-2 text-[10px] text-[#64748b] flex items-center gap-2">
                               <Loader2 size={12} className="animate-spin text-[#8b5cf6]" /> Generating motion...
                             </div>
                           </div>
                         )}
                      </div>
                    ))}
                  </div>
                </div>
             </div>
           )}
           
           {activeTab === 'timeline' && (
             <div className="p-6 h-full overflow-auto">
                <h2 className="text-[12px] uppercase tracking-widest text-[#64748b] mb-4 font-semibold">Clip Library</h2>
                <div className="grid grid-cols-2 gap-3">
                  {clips.filter(c => c.status === 'succeed').map(clip => (
                    <div key={clip.id} className="bg-[#111] rounded-[8px] overflow-hidden border border-[#334155] group cursor-pointer relative aspect-square" onClick={() => setTimelineClips([...timelineClips, clip])}>
                        <video src={clip.url || ''} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/40 transition-opacity">
                          <Plus size={24} className="text-white drop-shadow-md" />
                        </div>
                    </div>
                  ))}
                  {clips.filter(c => c.status === 'succeed').length === 0 && (
                    <div className="col-span-2 text-center p-8 border border-dashed border-[#334155] rounded-[8px] text-[#64748b]">
                      <p className="text-xs">No clips ready yet.</p>
                      <button onClick={() => setActiveTab('generate')} className="text-[#a78bfa] hover:text-[#8b5cf6] mt-2 text-xs underline cursor-pointer">Generate one now</button>
                    </div>
                  )}
                </div>
             </div>
           )}
        </div>

        {/* Right Panel - Player & Timeline */}
        <div className="flex-1 flex flex-col bg-[#000] relative">
          {/* Internal Player */}
          <div className="flex-1 flex flex-col items-center justify-center relative overflow-hidden p-6 z-0">
             <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#1f2937] via-[#000] to-[#000] opacity-30 pointer-events-none"></div>
             
             {/* Player Wrapper */}
             <div className="flex flex-col items-center justify-center w-full max-w-4xl max-h-full z-10">
               <div className={`relative bg-[#111] rounded-[12px] overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-[#2d2d2d] flex items-center justify-center w-full ${project.platform === 'youtube' ? 'aspect-video' : 'aspect-[9/16] h-[70vh] w-auto'}`}>
                 {timelineClips.length > 0 ? (
                   <video 
                     className="w-full h-full object-cover" 
                     src={timelineClips[0].url || ''} 
                     controls 
                   />
                 ) : (
                   <div className="text-center text-[#64748b] flex flex-col items-center gap-3">
                     <Video size={48} opacity={0.3} />
                     <p className="text-xs">Add clips to timeline to preview</p>
                   </div>
                 )}
               </div>
             </div>
             
             {/* Toolbar */}
             <div className="mt-8 flex items-center justify-between w-full max-w-4xl px-6 py-4 bg-[#0a0a0a]/80 backdrop-blur rounded-[12px] border border-[#1f2937] z-10">
               <div className="flex items-center gap-6 text-white">
                 <button className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white text-white hover:text-black transition-colors cursor-pointer"><Play size={18} fill="currentColor" /></button>
                 <div className="text-sm font-mono text-[#a78bfa]">00:00:00 / 00:00:{(timelineClips.reduce((acc, c) => acc + c.duration, 0).toString().padStart(2, '0'))}</div>
               </div>
               
               <button onClick={() => setExporting(true)} disabled={timelineClips.length === 0} className="flex items-center gap-2 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white px-5 py-2.5 rounded-[6px] font-semibold transition-colors cursor-pointer text-[13px] disabled:opacity-50">
                 Export Video
               </button>
             </div>
          </div>

          {/* Timeline */}
          <div className="h-64 border-t border-[#1f2937] bg-[#0a0a0a] flex flex-col shrink-0">
             <div className="flex items-center justify-between px-6 py-3">
               <span className="text-[12px] font-semibold text-[#e2e8f0]">Timeline Storyboard</span>
               <span className="text-sm font-mono text-[#a78bfa]">{timelineClips.reduce((acc, c) => acc + c.duration, 0)}s</span>
             </div>
             <div className="flex-1 p-4 overflow-x-auto pt-0">
               <div className="flex flex-col gap-2 min-w-max h-full">
                 {/* Video Track */}
                 <div className="flex items-center gap-4 bg-white/5 h-[40px] px-3 rounded-[4px]">
                   <span className="text-[11px] text-[#475569] font-medium w-6 shrink-0">VID</span>
                   {timelineClips.length === 0 && (
                     <div className="flex items-center justify-center text-[10px] text-[#64748b] italic">Timeline is empty</div>
                   )}
                   {timelineClips.map((clip, i) => (
                     <div key={`idx-${i}-${clip.id}`} className="relative h-6 w-32 bg-[#4c1d95] rounded-[4px] overflow-hidden group border border-[#8b5cf6] hover:border-white cursor-pointer transition-colors flex items-center shrink-0">
                       <span className="text-[10px] text-white px-2 truncate block z-10 w-full opacity-90">{clip.prompt.split(' ')[0]}...</span>
                       <video src={clip.url || ''} className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-60" />
                       <button 
                         onClick={(e) => { e.stopPropagation(); setTimelineClips(timelineClips.filter((_, idx) => idx !== i)); }} 
                         className="absolute right-1 px-1 bg-red-500/80 text-white rounded-[2px] opacity-0 group-hover:opacity-100 cursor-pointer z-20 hover:bg-red-500"
                       >
                         <Trash2 size={10} />
                       </button>
                     </div>
                   ))}
                 </div>
                 
                 {/* Empty Tracks for styling */}
                 <div className="flex items-center gap-4 bg-white/5 h-[40px] px-3 rounded-[4px]">
                    <span className="text-[11px] text-[#475569] font-medium w-6 shrink-0">TXT</span>
                 </div>
                 <div className="flex items-center gap-4 bg-white/5 h-[40px] px-3 rounded-[4px]">
                    <span className="text-[11px] text-[#475569] font-medium w-6 shrink-0">AUD</span>
                 </div>
               </div>
             </div>
          </div>
        </div>
      </main>

      {/* Export Modal */}
      {exporting && (
        <div className="fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-[#111] border border-[#334155] rounded-2xl p-8 max-w-sm w-full shadow-[0_0_40px_rgba(0,0,0,0.5)] flex flex-col items-center text-center">
            <h3 className="text-lg font-bold mb-4 text-[#e2e8f0]">Exporting Video</h3>
            {exportProgress < 100 ? (
              <>
                <p className="text-[#94a3b8] text-sm mb-6">Rendering frames and mixing audio...</p>
                <div className="w-full bg-[#1e293b] h-[4px] rounded-[2px] overflow-hidden mb-2">
                  <div className="bg-[#8b5cf6] h-full transition-all duration-300" style={{ width: `${exportProgress}%` }}></div>
                </div>
                <div className="text-sm font-mono text-[#a78bfa]">{exportProgress}%</div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 bg-[#8b5cf6]/20 text-[#a78bfa] rounded-full flex items-center justify-center mb-4">
                  <Download size={32} />
                </div>
                <p className="text-[#e2e8f0] mb-6">Your video is ready!</p>
                <div className="flex gap-3 w-full">
                  <button onClick={() => setExporting(false)} className="flex-1 px-4 py-3 bg-[#111] border border-[#334155] hover:bg-[#1a1a1a] text-white rounded-[6px] transition-colors text-[13px] font-semibold">Close</button>
                  <a href={timelineClips[0]?.url || '#'} download="exported_video.mp4" onClick={() => setExporting(false)} className="flex-1 px-4 py-3 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white rounded-[6px] transition-colors text-[13px] font-semibold flex items-center justify-center">Download</a>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
