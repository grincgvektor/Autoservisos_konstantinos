import React from 'react';

interface StatusIndicatorProps {
  status: 'idle' | 'connecting' | 'active' | 'error';
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status }) => {
  const getStatusInfo = (): { color: string; text: string; pulse: boolean } => {
    switch (status) {
      case 'idle':
        return { color: 'bg-gray-500', text: 'Neaktivní', pulse: false };
      case 'connecting':
        return { color: 'bg-yellow-500', text: 'Připojování', pulse: true };
      case 'active':
        return { color: 'bg-green-500', text: 'Aktivní', pulse: true };
      case 'error':
        return { color: 'bg-red-500', text: 'Chyba', pulse: false };
      default:
        return { color: 'bg-gray-500', text: 'Neznámý', pulse: false };
    }
  };

  const { color, text, pulse } = getStatusInfo();

  return (
    <div className="flex items-center space-x-2">
      <span className={`relative flex h-3 w-3`}>
        <span className={`${color} rounded-full h-full w-full`}></span>
        {pulse && <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${color} opacity-75`}></span>}
      </span>
      <span className="text-sm text-gray-300">{text}</span>
    </div>
  );
};
