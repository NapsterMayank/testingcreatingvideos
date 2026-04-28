import fs from 'fs';
import { join } from 'path';

const dbPath = join(process.cwd(), 'projects.json');

export interface Project {
  id: string;
  name: string;
  description: string;
  platform: string;
  created_at: string;
}

export interface Clip {
  id: string;
  project_id: string;
  url: string | null;
  prompt: string;
  duration: number;
  task_id: string;
  status: string;
  created_at: string;
}

export interface Export {
  id: string;
  project_id: string;
  url: string;
  created_at: string;
}

interface Database {
  projects: Project[];
  clips: Clip[];
  exports: Export[];
}

function initDb(): Database {
  if (!fs.existsSync(dbPath)) {
    const defaultDb: Database = { projects: [], clips: [], exports: [] };
    fs.writeFileSync(dbPath, JSON.stringify(defaultDb, null, 2), 'utf-8');
    return defaultDb;
  }
  try {
    return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  } catch (e) {
    const defaultDb: Database = { projects: [], clips: [], exports: [] };
    return defaultDb;
  }
}

function writeDb(data: Database) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
}

export const db = {
  get info() {
    return initDb();
  },
  
  // Projects
  getProjects() {
    const data = initDb();
    return data.projects.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
  addProject(project: Project) {
    const data = initDb();
    data.projects.push(project);
    writeDb(data);
  },
  deleteProject(id: string) {
    const data = initDb();
    data.projects = data.projects.filter(p => p.id !== id);
    data.clips = data.clips.filter(c => c.project_id !== id);
    writeDb(data);
  },

  // Clips
  getClips(projectId: string) {
    const data = initDb();
    return data.clips
      .filter(c => c.project_id === projectId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
  addClip(clip: Clip) {
    const data = initDb();
    data.clips.push(clip);
    writeDb(data);
  },
  updateClip(id: string, updates: Partial<Clip>) {
    const data = initDb();
    const clipIndex = data.clips.findIndex(c => c.id === id);
    if (clipIndex !== -1) {
      data.clips[clipIndex] = { ...data.clips[clipIndex], ...updates };
      writeDb(data);
    }
  },
  deleteClip(id: string) {
    const data = initDb();
    data.clips = data.clips.filter(c => c.id !== id);
    writeDb(data);
  }
};
