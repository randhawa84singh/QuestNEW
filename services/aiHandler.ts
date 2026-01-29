
import { Quest, LearningProfile, StudyPlan, User } from "../types";

/**
 * AIHandler now targets the CLIENT device's local Ollama instance.
 * Default Endpoint: http://localhost:11434
 */
class AIHandler {
  private endpoint = "http://localhost:11434/api/chat";
  private model = "llama3"; // Ensure you have run `ollama pull llama3`

  async checkConnection(): Promise<boolean> {
    try {
      // Use a lightweight tag check with a timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch("http://localhost:11434/api/tags", { signal: controller.signal });
      clearTimeout(timeoutId);
      return res.ok;
    } catch {
      return false;
    }
  }

  private cleanJsonOutput(text: string): string {
    // Remove markdown code blocks if present
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```([\s\S]*?)```/);
    if (jsonMatch && jsonMatch[1]) {
      return jsonMatch[1].trim();
    }
    return text.trim();
  }

  private async callOllama(prompt: string, system: string, isJson: boolean = true) {
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: prompt }
          ],
          stream: false,
          format: isJson ? 'json' : undefined,
          options: {
            temperature: 0.7 // Balanced creativity
          }
        })
      });

      if (!response.ok) throw new Error("Local Neural Link (Ollama) failed.");
      const data = await response.json();
      const content = data.message.content;

      return isJson ? JSON.parse(this.cleanJsonOutput(content)) : content;
    } catch (e) {
      console.error("AI Error:", e);
      throw e;
    }
  }

  async generateQuest(topic: string, difficulty: string, grade: string, profile?: LearningProfile): Promise<Quest> {
    const system = `You are Sage, a QCAA Neuro-Coordinator. Return a 3-step educational quest in JSON format.
    CRITICAL: Use LaTeX for math/science (e.g., $E=mc^2$).
    Schema: { "topic": "", "difficulty": "", "description": "", "steps": [{ "title": "", "content": "", "question": "", "options": ["A", "B", "C", "D"], "correctAnswer": "", "explanation": "", "xpReward": 100 }] }`;
    
    const prompt = `Topic: Year ${grade} ${topic}. Difficulty: ${difficulty}. Profile: ${profile?.learningStyle}.`;
    
    const data = await this.callOllama(prompt, system);
    return {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      icon: 'fa-brain',
      pedagogyMode: 'Local_Adaptive',
      totalXP: data.steps?.reduce((acc: number, s: any) => acc + (s.xpReward || 0), 0) || 300
    };
  }

  async generateStudyPlan(user: User): Promise<StudyPlan> {
    const system = `Analyze student profile and return a JSON study plan with 3-4 tasks.
    Schema: { "rationale": "", "directives": [{ "id": "1", "task": "", "duration": "", "priority": "CRITICAL" }] }`;
    
    const prompt = `Grade ${user.grade}, Accuracy ${user.learningProfile.averageAccuracy}%. Struggles: ${user.learningProfile.struggleTopics.join(', ')}.`;
    
    const data = await this.callOllama(prompt, system);
    return {
      ...data,
      lastSynced: new Date().toISOString(),
      directives: (data.directives || []).map((d: any, i: number) => ({ 
        ...d, 
        id: d.id || `task-${i}`,
        priority: ['CRITICAL', 'STABLE', 'OPTIMIZE'].includes(d.priority) ? d.priority : 'STABLE',
        isCompleted: false 
      }))
    };
  }

  async getFeedback(prompt: string): Promise<string> {
    const system = "You are Sage, a QCAA AI mentor. Provide logic hints. ALWAYS use LaTeX for math/science.";
    return await this.callOllama(prompt, system, false);
  }

  async synthesizeVoice(text: string): Promise<void> {
    if (!('speechSynthesis' in window)) return;
    
    return new Promise((resolve) => {
      // Clean text of LaTeX delimiters for cleaner speech
      const cleanText = text.replace(/\$/g, '').replace(/\\text\{([^}]+)\}/g, '$1').substring(0, 200); // Limit length
      
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.pitch = 0.9;
      utterance.rate = 1.0;
      
      const setVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha')) || voices[0];
        if (preferredVoice) utterance.voice = preferredVoice;
        window.speechSynthesis.speak(utterance);
      };

      if (window.speechSynthesis.getVoices().length === 0) {
         window.speechSynthesis.onvoiceschanged = setVoice;
      } else {
         setVoice();
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve(); // Fail gracefully
    });
  }
}

export const AI = new AIHandler();
