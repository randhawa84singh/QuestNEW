
import React, { useState, useEffect } from 'react';
import { Quest } from '../types';
import { Server } from '../services/server';
import RichText from './RichText';

interface QuestPlayerProps {
  quest: Quest;
  onComplete: (earnedXP: number, accuracy: number) => void;
  onExit: () => void;
}

const QuestPlayer: React.FC<QuestPlayerProps> = ({ quest, onComplete, onExit }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [totalEarnedXP, setTotalEarnedXP] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [aiMessage, setAiMessage] = useState<string>(`Sage Protocol: Local neural inference mode active.`);
  const [isThinking, setIsThinking] = useState(false);

  const currentStep = quest.steps[currentStepIndex];

  useEffect(() => {
    Server.playSageVoice(aiMessage);
  }, []);

  const checkAnswer = async () => {
    if (!selectedOption) return;
    const correct = selectedOption === currentStep.correctAnswer;
    setIsCorrect(correct);
    setIsAnswered(true);

    if (correct) {
      setTotalEarnedXP(prev => prev + currentStep.xpReward);
      setCorrectAnswers(prev => prev + 1);
      setAiMessage(`Positive sync: ${currentStep.explanation}`);
      Server.playSageVoice(`Sync success. ${currentStep.explanation}`);
    } else {
      setIsThinking(true);
      await Server.logMistake({ topic: quest.topic, question: currentStep.question, userAnswer: selectedOption, correctAnswer: currentStep.correctAnswer });
      const feedback = await Server.getFeedback(`Hint for: ${currentStep.question}. User picked: ${selectedOption}.`);
      setAiMessage(feedback);
      Server.playSageVoice(feedback);
      setIsThinking(false);
    }
  };

  const nextStep = () => {
    if (currentStepIndex < quest.steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      onComplete(totalEarnedXP, (correctAnswers / quest.steps.length) * 100);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20 animate-in fade-in">
      <div className="flex items-center justify-between bg-slate-900/60 border border-indigo-500/20 p-5 rounded-3xl">
        <button onClick={onExit} className="text-slate-500 hover:text-red-400">
          <i className="fas fa-times-circle text-2xl"></i>
        </button>
        <h2 className="text-lg font-orbitron font-black text-white uppercase">{quest.topic}</h2>
        <div className="text-sm font-orbitron font-black text-indigo-400">+{totalEarnedXP} XP</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-[3rem] p-8 md:p-14">
          <RichText content={currentStep.content} className="text-lg mb-8" />
          <RichText content={currentStep.question} className="text-xl font-bold mb-8 text-indigo-200" />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentStep.options.map((opt, i) => (
              <button key={i} disabled={isAnswered} onClick={() => setSelectedOption(opt)}
                className={`p-6 rounded-2xl border-2 text-left transition-all ${
                  selectedOption === opt 
                  ? (isAnswered ? (isCorrect ? 'border-emerald-500 bg-emerald-500/10' : 'border-red-500 bg-red-500/10') : 'border-indigo-500 bg-indigo-500/20')
                  : 'border-slate-800 bg-slate-950/40'
                }`}>
                <RichText content={opt} />
              </button>
            ))}
          </div>

          <div className="mt-8 flex justify-end">
            {!isAnswered ? (
              <button onClick={checkAnswer} disabled={!selectedOption} className="bg-indigo-600 px-12 py-4 rounded-full font-black text-xs uppercase tracking-widest">Confirm</button>
            ) : (
              <button onClick={nextStep} className="bg-emerald-600 px-12 py-4 rounded-full font-black text-xs uppercase tracking-widest">Next</button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8">
           <div className="flex justify-center mb-6">
              <i className="fas fa-robot text-indigo-400 text-4xl animate-pulse"></i>
           </div>
           <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 min-h-[150px]">
              {isThinking ? <span className="text-slate-500 text-xs animate-pulse">Running Local Inference...</span> : <RichText content={aiMessage} className="text-xs italic" />}
           </div>
        </div>
      </div>
    </div>
  );
};

export default QuestPlayer;
