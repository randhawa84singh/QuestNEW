
import { User, Quest, MistakeRecord, AccessKey, StudyPlan } from "../types";
import { AI } from "./aiHandler";

class SyncCoordinator {
  private currentUser: User | null = null;

  constructor() {
    const session = localStorage.getItem('quest_ai_session');
    if (session) {
      try { this.currentUser = JSON.parse(session); } catch { this.currentUser = null; }
    }
  }

  async login(email: string, password?: string) {
    const hash = password ? await this.hashPassword(password) : "";
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passwordHash: hash })
      });
      const data = await res.json();
      if (data.success) {
        this.currentUser = data.user;
        localStorage.setItem('quest_ai_session', JSON.stringify(data.user));
      }
      return data;
    } catch { return { success: false, message: "Server Offline." }; }
  }

  async register(username: string, email: string, grade: string, keyCode: string, password: string) {
    const hash = await this.hashPassword(password);
    
    // Check for Admin Override Key
    const isAdmin = keyCode === 'GODMODE';

    const user: User = {
      id: Math.random().toString(36).substr(2, 9), username, email, grade, 
      isAdmin: isAdmin,
      passwordHash: hash, joinedDate: new Date().toISOString(),
      stats: { level: 1, xp: 0, xpToNextLevel: 1000, questsCompleted: 0, streak: 1, rank: 'Novice', cognitiveLoad: 0 },
      learningProfile: { mistakes: [], learningStyle: 'Balanced', struggleTopics: [], successTopics: [], averageAccuracy: 0, totalAttempts: 0 },
      questHistory: [], achievements: []
    };
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user, keyCode })
      });
      const data = await res.json();
      if (data.success) {
        this.currentUser = user;
        localStorage.setItem('quest_ai_session', JSON.stringify(user));
      }
      return data;
    } catch { return { success: false, message: "Registration Error." }; }
  }

  async pushUpdate(userOverride?: User) {
    const userToSync = userOverride || this.currentUser;
    if (!userToSync) return;
    
    // Update local reference
    this.currentUser = userToSync;
    localStorage.setItem('quest_ai_session', JSON.stringify(userToSync));
    
    try {
      await fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userToSync)
      });
    } catch (e) {
      console.error("Sync failed", e);
    }
  }

  async createQuest(topic: string, difficulty: string): Promise<Quest> {
    return await AI.generateQuest(topic, difficulty, this.currentUser?.grade || "10", this.currentUser?.learningProfile);
  }

  async getStudyPlan(): Promise<StudyPlan> {
    if (!this.currentUser) throw new Error("Auth required");
    return await AI.generateStudyPlan(this.currentUser);
  }

  async getFeedback(prompt: string): Promise<string> {
    return await AI.getFeedback(prompt);
  }

  async playSageVoice(text: string) {
    await AI.synthesizeVoice(text);
  }

  async completeQuest(quest: Quest, xpGained: number, accuracy: number) {
    if (!this.currentUser) return;
    this.currentUser.questHistory.unshift({
      id: Math.random().toString(36).substr(2, 9), topic: quest.topic, difficulty: quest.difficulty,
      xpEarned: xpGained, accuracy, completedAt: new Date().toISOString(),
      icon: quest.icon, pedagogyUsed: quest.pedagogyMode
    });
    this.currentUser.stats.xp += xpGained;
    while (this.currentUser.stats.xp >= this.currentUser.stats.xpToNextLevel) {
      this.currentUser.stats.xp -= this.currentUser.stats.xpToNextLevel;
      this.currentUser.stats.level++;
    }
    await this.pushUpdate();
    return this.currentUser;
  }

  async logMistake(mistake: Omit<MistakeRecord, 'timestamp'>) {
    if (!this.currentUser) return;
    this.currentUser.learningProfile.mistakes.push({ ...mistake, timestamp: new Date().toISOString() });
    await this.pushUpdate();
  }

  async hashPassword(password: string): Promise<string> {
    const msg = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest('SHA-256', msg);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  logout() { this.currentUser = null; localStorage.removeItem('quest_ai_session'); }
  getCurrentUser() { return this.currentUser; }
  async checkAILink() { return await AI.checkConnection(); }

  // Admin Actions for Raspberry Pi Registry
  async getAllUsers(): Promise<User[]> { return await (await fetch('/api/admin/users')).json(); }
  async getAllKeys(): Promise<AccessKey[]> { return await (await fetch('/api/admin/keys')).json(); }
  async generateKey(maxUses: number): Promise<AccessKey> {
    const nk: AccessKey = { id: Math.random().toString(36).substr(2, 9), code: `Q-${Math.random().toString(36).substring(2, 8).toUpperCase()}`, maxUses, currentUses: 0, createdAt: new Date().toISOString(), isActive: true };
    await fetch('/api/admin/keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nk) });
    return nk;
  }
  async deleteKey(id: string) { await fetch(`/api/admin/keys?id=${id}`, { method: 'DELETE' }); }
  async deleteUser(id: string) { await fetch(`/api/admin/users/${id}`, { method: 'DELETE' }); }
  async boostXP(id: string, amount: number) {
    const users = await this.getAllUsers();
    const u = users.find(x => x.id === id);
    if (u) { 
      u.stats.xp += amount; 
      while (u.stats.xp >= u.stats.xpToNextLevel) { 
        u.stats.xp -= u.stats.xpToNextLevel; 
        u.stats.level++; 
      } 
      await fetch('/api/user/sync', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(u) 
      }); 
      if(this.currentUser?.id === id) this.currentUser = u; 
    }
  }
  async resetLearningProfile(id: string) {
    const users = await this.getAllUsers();
    const u = users.find(x => x.id === id);
    if (u) { 
      u.learningProfile = { mistakes: [], learningStyle: 'Balanced', struggleTopics: [], successTopics: [], averageAccuracy: 0, totalAttempts: 0 }; 
      await fetch('/api/user/sync', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(u) 
      }); 
      if(this.currentUser?.id === id) this.currentUser = u; 
    }
  }
  async changePassword(p: string) { 
    if(this.currentUser) { 
      this.currentUser.passwordHash = await this.hashPassword(p); 
      this.currentUser.mustChangePassword = false; 
      await this.pushUpdate(); 
      return true; 
    } 
    return false; 
  }
}

export const Server = new SyncCoordinator();
