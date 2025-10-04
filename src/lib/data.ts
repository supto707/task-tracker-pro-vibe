import type { User, Task, Commitment } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { addDays, formatISO } from 'date-fns';

const findImage = (id: string) => PlaceHolderImages.find(img => img.id === id)?.imageUrl || '';

export const initialUsers: User[] = [
  { id: 'user-1', name: 'Sarah Lee', avatar: findImage('user-1'), role: 'Designer' },
  { id: 'user-2', name: 'Mike Johnson', avatar: findImage('user-2'), role: 'Developer' },
  { id: 'user-3', name: 'Emily Chen', avatar: findImage('user-3'), role: 'Product Manager' },
  { id: 'user-4', name: 'David Rodriguez', avatar: findImage('user-4'), role: 'QA' },
];

const now = new Date();

export const initialTasks: Task[] = [
  {
    id: 'task-1',
    title: 'Design landing page hero section',
    description: 'Create a visually appealing hero section with a clear call-to-action.',
    status: 'Completed',
    priority: 'high',
    dueDate: formatISO(addDays(now, -5)),
    assignee: initialUsers[0],
  },
  {
    id: 'task-2',
    title: 'Develop user authentication API',
    description: 'Implement JWT-based authentication for user login and registration.',
    status: 'In Progress',
    priority: 'high',
    dueDate: formatISO(addDays(now, 2)),
    assignee: initialUsers[1],
  },
  {
    id: 'task-3',
    title: 'Define Q3 product roadmap',
    description: 'Outline key features and initiatives for the next quarter.',
    status: 'In Progress',
    priority: 'medium',
    dueDate: formatISO(addDays(now, 7)),
    assignee: initialUsers[2],
  },
  {
    id: 'task-4',
    title: 'Test payment gateway integration',
    description: 'Write end-to-end tests for the Stripe payment flow.',
    status: 'To Do',
    priority: 'high',
    dueDate: formatISO(addDays(now, 4)),
    assignee: initialUsers[3],
  },
  {
    id: 'task-5',
    title: 'Create component library documentation',
    description: 'Document all shared React components with usage examples.',
    status: 'To Do',
    priority: 'medium',
    dueDate: formatISO(addDays(now, 10)),
    assignee: initialUsers[0],
  },
  {
    id: 'task-6',
    title: 'Refactor database schema',
    description: 'Optimize table structures and add necessary indexes for performance.',
    status: 'To Do',
    priority: 'low',
    dueDate: formatISO(addDays(now, 20)),
    assignee: initialUsers[1],
  },
   {
    id: 'task-7',
    title: 'User interview for new feature',
    description: 'Conduct user interviews to gather feedback on the proposed analytics dashboard.',
    status: 'To Do',
    priority: 'medium',
    dueDate: formatISO(addDays(now, 1)),
    assignee: initialUsers[2],
  },
  {
    id: 'task-8',
    title: 'Fix mobile responsiveness bugs',
    description: 'Address layout issues on smaller screen sizes, particularly on the dashboard.',
    status: 'To Do',
    priority: 'high',
    dueDate: formatISO(addDays(now, 3)),
    assignee: initialUsers[3],
  },
];

export const initialCommitments: Commitment[] = [
    {
        id: 'commit-1',
        description: 'Team-wide sync meeting',
        startTime: formatISO(addDays(now, 1), { representation: 'complete' }).replace(/T.*/, 'T09:00:00.000Z'),
        endTime: formatISO(addDays(now, 1), { representation: 'complete' }).replace(/T.*/, 'T10:00:00.000Z'),
    },
    {
        id: 'commit-2',
        description: 'Design review session',
        startTime: formatISO(addDays(now, 3), { representation: 'complete' }).replace(/T.*/, 'T14:00:00.000Z'),
        endTime: formatISO(addDays(now, 3), { representation: 'complete' }).replace(/T.*/, 'T15:30:00.000Z'),
    },
    {
        id: 'commit-3',
        description: 'Doctor\'s Appointment',
        startTime: formatISO(addDays(now, 6), { representation: 'complete' }).replace(/T.*/, 'T11:00:00.000Z'),
        endTime: formatISO(addDays(now, 6), { representation: 'complete' }).replace(/T.*/, 'T12:00:00.000Z'),
    }
]
