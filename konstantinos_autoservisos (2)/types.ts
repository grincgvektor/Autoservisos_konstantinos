export interface TranscriptEntry {
  user: string;
  assistant: string;
}

export interface Step {
  text: string;
  status: 'pending' | 'done';
}

export interface Task {
  title: string;
  steps: Step[];
  diagram?: string; // This will hold the SVG string for the diagram
}
