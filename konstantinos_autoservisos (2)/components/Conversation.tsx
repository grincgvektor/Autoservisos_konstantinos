import React, { useEffect, useRef } from 'react';
import type { TranscriptEntry } from '../types';

interface ConversationProps {
  transcripts: TranscriptEntry[];
  isAssistantSpeaking: boolean;
}

const BlinkingCursor: React.FC = () => (
  <span className="inline-block w-2 h-5 bg-amber-400 ml-1 animate-pulse" style={{ animationDuration: '1.5s' }} />
);

export const Conversation: React.FC<ConversationProps> = ({ transcripts, isAssistantSpeaking }) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  return (
    <div className="flex-1 overflow-y-auto pr-2 space-y-4 -mr-2">
      {transcripts.map((entry, index) => {
        const isLastEntry = index === transcripts.length - 1;
        
        return (
        <div key={index}>
          {entry.user && (
            <div className="flex justify-end mb-2">
              <div className="bg-blue-600 rounded-2xl rounded-br-lg p-3 max-w-[85%]">
                <p className="text-white">{entry.user}</p>
              </div>
            </div>
          )}
          {entry.assistant && (
            <div className="flex justify-start">
              <div className="bg-gray-700 rounded-2xl rounded-bl-lg p-3 max-w-[85%]">
                 <p className="text-gray-200 inline">{entry.assistant}</p>
                 {isLastEntry && isAssistantSpeaking && <BlinkingCursor />}
              </div>
            </div>
          )}
        </div>
        );
      })}
      <div ref={endOfMessagesRef} />
    </div>
  );
};