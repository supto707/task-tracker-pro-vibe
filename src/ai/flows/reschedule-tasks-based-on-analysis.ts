'use server';

/**
 * @fileOverview This file defines a Genkit flow to reschedule tasks based on AI analysis of their content and importance.
 *
 * - rescheduleTasksBasedOnAnalysis - An async function that takes task and commitment details as input and returns a set of rescheduled tasks.
 * - RescheduleTasksBasedOnAnalysisInput - The input type for the rescheduleTasksBasedOnAnalysis function.
 * - RescheduleTasksBasedOnAnalysisOutput - The output type for the rescheduleTasksBasedOnAnalysis function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TaskSchema = z.object({
  id: z.string().describe('Unique identifier for the task'),
  description: z.string().describe('Detailed description of the task'),
  dueDate: z.string().describe('The due date of the task (ISO format)'),
  priority: z.enum(['high', 'medium', 'low']).describe('Priority level of the task'),
});

const CommitmentSchema = z.object({
  id: z.string().describe('Unique identifier for the commitment'),
  description: z.string().describe('Description of the commitment'),
  startTime: z.string().describe('Start time of the commitment (ISO format)'),
  endTime: z.string().describe('End time of the commitment (ISO format)'),
});

const RescheduleTasksBasedOnAnalysisInputSchema = z.object({
  tasks: z.array(TaskSchema).describe('Array of tasks to be analyzed'),
  commitments: z.array(CommitmentSchema).describe('Array of commitments to consider'),
});

export type RescheduleTasksBasedOnAnalysisInput = z.infer<
  typeof RescheduleTasksBasedOnAnalysisInputSchema
>;

const RescheduledTaskSchema = TaskSchema.extend({
  newDueDate: z
    .string()
    .describe('The new due date of the task after rescheduling (ISO format)'),
  reason: z
    .string()
    .describe('The reason for rescheduling the task, provided by the AI.'),
});

const RescheduleTasksBasedOnAnalysisOutputSchema = z.object({
  rescheduledTasks: z.array(RescheduledTaskSchema).describe('Array of rescheduled tasks with updated due dates and reasons'),
});

export type RescheduleTasksBasedOnAnalysisOutput = z.infer<
  typeof RescheduleTasksBasedOnAnalysisOutputSchema
>;

export async function rescheduleTasksBasedOnAnalysis(
  input: RescheduleTasksBasedOnAnalysisInput
): Promise<RescheduleTasksBasedOnAnalysisOutput> {
  return rescheduleTasksBasedOnAnalysisFlow(input);
}

const prompt = ai.definePrompt({
  name: 'rescheduleTasksBasedOnAnalysisPrompt',
  input: {schema: RescheduleTasksBasedOnAnalysisInputSchema},
  output: {schema: RescheduleTasksBasedOnAnalysisOutputSchema},
  prompt: `You are an AI assistant specialized in time management and task scheduling.

  Analyze the following tasks and commitments of a user.

  Tasks:
  {{#each tasks}}
  - ID: {{id}}, Description: {{description}}, Due Date: {{dueDate}}, Priority: {{priority}}
  {{/each}}

  Commitments:
  {{#each commitments}}
  - ID: {{id}}, Description: {{description}}, Start Time: {{startTime}}, End Time: {{endTime}}
  {{/each}}

  Based on the task descriptions, priorities, due dates and the user's commitments, intelligently reschedule the tasks to optimize the user's schedule.
  Consider the content and importance of each task, and the user's existing commitments.
  Provide a new due date and a clear reason for rescheduling each task.
  If a task does not need to be rescheduled, it should still appear in the rescheduledTasks array with the original due date and an appropriate reason (e.g., 'No rescheduling needed').
  Return the rescheduled tasks with the new due dates and reasons in the following JSON format:

  { 
    rescheduledTasks: [
      {
        id: string; // Task ID
        description: string; // Task description
        dueDate: string; // Original due date (ISO format)
        priority: 'high' | 'medium' | 'low'; // Task priority
        newDueDate: string; // New due date after rescheduling (ISO format)
        reason: string; // Reason for rescheduling the task
      }
    ]
  }`,
});

const rescheduleTasksBasedOnAnalysisFlow = ai.defineFlow(
  {
    name: 'rescheduleTasksBasedOnAnalysisFlow',
    inputSchema: RescheduleTasksBasedOnAnalysisInputSchema,
    outputSchema: RescheduleTasksBasedOnAnalysisOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
