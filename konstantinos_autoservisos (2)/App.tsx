import React, { useState, useCallback, useRef } from 'react';
import { useKostourMechanik } from './hooks/useKostourMechanik';
import type { Task } from './types';
import { Header } from './components/Header';
import { Controls } from './components/Controls';
import { CameraView } from './components/CameraView';
import type { CameraViewRef } from './components/CameraView';
import { TaskCard } from './components/TaskCard';

const IdleState: React.FC<{ status: 'idle' | 'connecting' | 'active' | 'error' }> = ({ status }) => {
  const getStatusInfo = () => {
    switch (status) {
      case 'idle':
        return { icon: 'M13.35 8.65a2.5 2.5 0 1 1-5-2.5 2.5 2.5 0 0 1 5 2.5Z', text: 'Stiskni tlačítko a řekni mi, co jsi zase podělal.', pulse: false };
      case 'connecting':
        return { icon: 'M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83', text: 'Moment... nahazuju vercajk...', pulse: true };
      case 'active':
        return { icon: 'M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z', text: 'Poslouchám... tak povídej.', pulse: true };
      case 'error':
        return { icon: 'M18 6 6 18M6 6l12 12', text: 'Něco se posralo. Zkus to znova.', pulse: false };
      default:
        return { icon: 'M13.35 8.65a2.5 2.5 0 1 1-5-2.5 2.5 2.5 0 0 1 5 2.5Z', text: 'Čekám...', pulse: false };
    }
  };

  const { icon, text, pulse } = getStatusInfo();
  
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 p-4">
      <div className={`relative w-24 h-24 mb-4 flex items-center justify-center`}>
        {pulse && <div className="absolute w-full h-full rounded-full bg-amber-500/20 animate-ping" style={{ animationDuration: '1.5s' }}></div>}
        <svg xmlns="http://www.w3.org/2000/svg" className="w-20 h-20 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {status === 'connecting' ? (
                <path d={icon} className="animate-spin" style={{transformOrigin: 'center'}} />
            ) : (
                <path d={icon} />
            )}
            
        </svg>
      </div>
      <p className="max-w-xs">{text}</p>
    </div>
  );
};


const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isAssistantSpeaking, setIsAssistantSpeaking] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'active' | 'error'>('idle');
  const lastError = useRef<string | null>(null);
  const cameraViewRef = useRef<CameraViewRef>(null);

  const onTurnComplete = useCallback(() => {
    // This can be used for any logic needed when a conversational turn completes,
    // e.g., logging or state updates that don't involve transcripts.
  }, []);
  
  const onTaskReceived = useCallback((taskData: Omit<Task, 'steps'> & { steps: string[] }) => {
    const newTask: Task = {
      ...taskData,
      steps: taskData.steps.map(text => ({ text, status: 'pending' })),
    };
    setTasks(prevTasks => [...prevTasks, newTask]);
  }, []);

  const handleStepToggle = (taskIndex: number, stepIndex: number) => {
    setTasks(prevTasks => {
      const newTasks = [...prevTasks];
      const task = newTasks[taskIndex];
      const step = task.steps[stepIndex];
      step.status = step.status === 'pending' ? 'done' : 'pending';
      return newTasks;
    });
  };

  const onStatusChange = useCallback((newStatus: 'idle' | 'connecting' | 'active' | 'error', error?: string) => {
    setStatus(newStatus);
    if(error) lastError.current = error;
    if (newStatus === 'active') {
      setIsSessionActive(true);
    } else {
      setIsSessionActive(false);
    }
  }, []);

  const onAssistantSpeakingChange = useCallback((isSpeaking: boolean) => {
    setIsAssistantSpeaking(isSpeaking);
  }, []);

  const { startSession, closeSession, sendImage } = useKostourMechanik({ onTurnComplete, onStatusChange, onTaskReceived, onAssistantSpeakingChange });

  const handleToggleSession = () => {
    if (isSessionActive) {
      closeSession();
    } else {
      setTasks([]); 
      startSession();
    }
  };
  
  const handleToggleCamera = () => {
    setShowCamera((prev) => !prev);
  };

  const handleScreenshot = () => {
    if (showCamera) {
      cameraViewRef.current?.triggerScreenshot();
    }
  };

  return (
    <div className="w-full max-w-lg h-screen sm:h-[95vh] sm:max-h-[900px] mx-auto bg-black sm:shadow-2xl sm:rounded-3xl flex flex-col overflow-hidden relative border-4 border-gray-800">
      <Header />
      <main className="flex-1 flex flex-col overflow-y-auto p-4 gap-4">
        <CameraView ref={cameraViewRef} isVisible={showCamera} isSessionActive={isSessionActive} sendImage={sendImage} />
        
        {tasks.length > 0 ? (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-4">
            {tasks.map((task, index) => (
              <TaskCard key={index} task={task} taskIndex={index} onStepToggle={handleStepToggle} />
            ))}
          </div>
        ) : (
           <IdleState status={status} />
        )}

      </main>
      <footer className="p-4 bg-black/30 backdrop-blur-sm border-t border-gray-700">
        <Controls
          isSessionActive={isSessionActive}
          isCameraEnabled={showCamera}
          onToggleSession={handleToggleSession}
          onToggleCamera={handleToggleCamera}
          status={status}
          onScreenshot={handleScreenshot}
        />
      </footer>
    </div>
  );
};

export default App;