import React from 'react';

export const Header: React.FC = () => (
  <header className="bg-gray-900 p-3 border-b border-gray-700 shadow-md flex-shrink-0">
    <div className="container mx-auto flex justify-between items-center">
      <div>
        <h1 className="text-xl font-bold tracking-wider text-white">
          Konstantinos
        </h1>
        <p className="text-xs text-gray-400 -mt-1">Autoservisos</p>
      </div>
      <div className="text-right">
        <p className="text-md text-amber-400 font-semibold">Kosťour Mechanik</p>
        <p className="text-xs text-gray-500">Váš AI asistent</p>
      </div>
    </div>
  </header>
);
