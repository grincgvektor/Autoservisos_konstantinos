import React from 'react';
import type { Task } from '../types';

interface TaskCardProps {
  task: Task;
  taskIndex: number;
  onStepToggle: (taskIndex: number, stepIndex: number) => void;
}

const CheckIcon: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
);


export const TaskCard: React.FC<TaskCardProps> = ({ task, taskIndex, onStepToggle }) => {
  return (
    <div className="bg-gray-800 rounded-lg p-4 shadow-lg border border-gray-700">
      <h3 className="text-lg font-bold text-amber-400 mb-3 border-b border-gray-600 pb-2">{task.title}</h3>
      
      {task.diagram && (
        <div className="mb-4 p-2 bg-black/50 rounded-md border border-gray-600">
          <div
            className="w-full h-auto"
            dangerouslySetInnerHTML={{ __html: task.diagram }}
          />
        </div>
      )}

      <ul className="space-y-2">
        {task.steps.map((step, stepIndex) => (
          <li key={stepIndex} className="flex items-center">
            <label className="flex items-center cursor-pointer text-gray-300 hover:text-white transition-colors w-full">
              <input
                type="checkbox"
                checked={step.status === 'done'}
                onChange={() => onStepToggle(taskIndex, stepIndex)}
                className="hidden"
              />
              <div className={`w-6 h-6 mr-3 rounded-md flex-shrink-0 flex items-center justify-center border-2 transition-all duration-200 ${
                  step.status === 'done'
                    ? 'bg-amber-500 border-amber-500'
                    : 'bg-gray-700 border-gray-500'
                }`}>
                {step.status === 'done' && <CheckIcon className="w-4 h-4 text-gray-900" />}
              </div>
              <span className={`flex-1 ${step.status === 'done' ? 'line-through text-gray-500' : ''}`}>
                {step.text}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
};
