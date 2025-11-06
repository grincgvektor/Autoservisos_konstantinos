import React from 'react';

interface ControlsProps {
  isSessionActive: boolean;
  isCameraEnabled: boolean;
  onToggleSession: () => void;
  onToggleCamera: () => void;
  status: 'idle' | 'connecting' | 'active' | 'error';
  onScreenshot: () => void;
}

const MicrophoneIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
        <line x1="12" y1="19" x2="12" y2="23"></line>
        <line x1="8" y1="23" x2="16" y2="23"></line>
    </svg>
);

const CameraIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
        <circle cx="12" cy="13" r="4"></circle>
    </svg>
);

const ScreenshotIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <circle cx="8.5" cy="8.5" r="1.5"></circle>
        <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
);

export const Controls: React.FC<ControlsProps> = ({ 
  isSessionActive, 
  isCameraEnabled, 
  onToggleSession, 
  onToggleCamera, 
  status,
  onScreenshot,
}) => {
  const isSessionButtonDisabled = status === 'connecting';
  const showSpinner = status === 'connecting';

  return (
    <div className="container mx-auto flex justify-center items-center h-20 relative">
      {/* Left Buttons */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-3">
        <button
          onClick={onToggleCamera}
          aria-label="Toggle Camera"
          className={`p-3 rounded-full transition-colors duration-300 focus:outline-none focus:ring-4 ${
            isCameraEnabled
              ? 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500/50'
              : 'bg-gray-700 hover:bg-gray-600 text-gray-300 focus:ring-gray-600/50'
          }`}
        >
          <CameraIcon className="w-6 h-6"/>
        </button>
        <button
          onClick={onScreenshot}
          aria-label="Screenshot"
          disabled={!isCameraEnabled}
          className="p-3 rounded-full transition-colors duration-300 focus:outline-none focus:ring-4 bg-gray-700 hover:bg-gray-600 text-gray-300 focus:ring-gray-600/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-700"
        >
          <ScreenshotIcon className="w-6 h-6"/>
        </button>
      </div>

      {/* Center Button */}
      <button
        onClick={onToggleSession}
        disabled={isSessionButtonDisabled}
        aria-label={isSessionActive ? "Zastavit Asistenta" : "Spustit Asistenta"}
        className={`w-20 h-20 rounded-full font-bold text-lg flex items-center justify-center transition-all duration-300 focus:outline-none focus:ring-4 transform active:scale-95 ${
            isSessionActive 
              ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500/50 text-white'
              : 'bg-amber-500 hover:bg-amber-600 focus:ring-amber-500/50 text-gray-900'
          } ${ isSessionButtonDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {showSpinner ? (
            <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
        ) : (
             <MicrophoneIcon className="w-8 h-8"/>
        )}
      </button>
      
      {/* Right Buttons are removed for simplicity */}
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center w-20">
         {/* Placeholder for symmetry, or future buttons */}
      </div>
    </div>
  );
};