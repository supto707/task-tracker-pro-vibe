export type User = {
  id: string;
  name: string;
  avatar: string;
  role: 'Designer' | 'Developer' | 'Product Manager' | 'QA';
};

export type TaskStatus = 'To Do' | 'In Progress' | 'Completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // ISO string
  assignee: User | null;
};

export type Commitment = {
  id: string;
  description: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
};
