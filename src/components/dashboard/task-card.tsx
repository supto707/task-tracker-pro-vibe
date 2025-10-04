"use client";

import type { Task } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  ChevronUp,
  Minus,
  MoreVertical,
  Calendar as CalendarIcon,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface TaskCardProps {
  task: Task;
}

const priorityIcons = {
  high: <ChevronUp className="h-4 w-4 text-red-500" />,
  medium: <Minus className="h-4 w-4 text-yellow-500" />,
  low: <ChevronDown className="h-4 w-4 text-green-500" />,
};

const statusColors = {
  "To Do": "bg-gray-500/20 text-gray-400 border-gray-500/30",
  "In Progress": "bg-blue-500/20 text-blue-400 border-blue-500/30",
  Completed: "bg-green-500/20 text-green-400 border-green-500/30",
};

export function TaskCard({ task }: TaskCardProps) {
  const dueDate = new Date(task.dueDate);
  const isOverdue = new Date() > dueDate && task.status !== "Completed";

  return (
    <Card className="group transition-all hover:shadow-md hover:shadow-primary/20 hover:-translate-y-1">
      <CardHeader className="flex flex-row items-center justify-between p-4">
        <div className="flex items-center gap-2">
          {priorityIcons[task.priority]}
          <CardTitle className="text-base font-medium leading-none font-headline">
            {task.title}
          </CardTitle>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2">
              <MoreVertical className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuItem>Change Status</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive">
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <p className="text-sm text-muted-foreground mb-4">
          {task.description}
        </p>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                "rounded-md border text-xs font-normal",
                statusColors[task.status]
              )}
            >
              {task.status}
            </Badge>
            <div className="flex items-center gap-1">
              <CalendarIcon className="h-3.5 w-3.5" />
              <span
                className={cn(
                  isOverdue ? "text-red-400 font-medium" : ""
                )}
              >
                {format(dueDate, "MMM d")}
                {isOverdue && ` (${formatDistanceToNow(dueDate)} ago)`}
              </span>
            </div>
          </div>
          {task.assignee && (
            <Avatar className="h-7 w-7">
              <AvatarImage
                src={task.assignee.avatar}
                alt={task.assignee.name}
              />
              <AvatarFallback>
                {task.assignee.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
