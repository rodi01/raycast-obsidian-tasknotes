import { List, showToast, Toast, getPreferenceValues, Icon } from "@raycast/api";
import { useEffect, useState } from "react";
import { Task, ApiResponse } from "./models/types";
import { TaskListItem } from "./components/TaskListItem";
import { getApiUrl, API_ENDPOINTS } from "./utils/api";
import { isBefore } from "date-fns";
import { isOverdue, isToday, isTomorrow, getTodayInLocalTime } from "./utils/dateUtils";

interface Preferences {
  port: string;
}

export default function Command() {
  const { port } = getPreferenceValues<Preferences>();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error>();

  useEffect(() => {
    let mounted = true;

    async function fetchTasks() {
      try {
        setIsLoading(true);
        const res = await fetch(getApiUrl(port, API_ENDPOINTS.tasks));
        if (!res.ok) {
          throw new Error(`${res.status} ${res.statusText}`);
        }
        const response = (await res.json()) as ApiResponse;
        if (!response.success) {
          throw new Error(response.error?.message || "Operation failed");
        }
        if (!Array.isArray(response.data?.tasks)) {
          throw new Error("Invalid response format: tasks array not found");
        }
        if (mounted) {
          setTasks(response.data.tasks);
        }
      } catch (err) {
        if (mounted) {
          const message = err instanceof Error ? err.message : "An error occurred while fetching tasks";
          setError(new Error(`Failed to load tasks: ${message}`));
          await showToast({
            style: Toast.Style.Failure,
            title: "Failed to load tasks",
            message,
          });
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    fetchTasks();
    return () => {
      mounted = false;
    };
  }, [port]);

  // Group tasks by status and due date
  const groupTasks = (tasks: Task[]) => {
    return {
      overdue: tasks.filter((task) => {
        if (task.status === "done") return false;
        if (!task.due) return false;
        return isOverdue(task.due);
      }),
      today: tasks.filter((task) => {
        if (task.status === "done") return false;
        if (!task.due) return false;
        return isToday(task.due);
      }),
      tomorrow: tasks.filter((task) => {
        if (task.status === "done") return false;
        if (!task.due) return false;
        return isTomorrow(task.due);
      }),
      remaining: tasks.filter((task) => {
        if (task.status === "done") return false;
        if (!task.due) return true;
        return !isToday(task.due) && !isTomorrow(task.due) && isBefore(getTodayInLocalTime(), task.due);
      }),
      completed: tasks.filter((task) => task.status === "done").slice(0, 5), // Show only last 5 completed tasks
    };
  };

  const handleTaskUpdated = async () => {
    try {
      const res = await fetch(getApiUrl(port, API_ENDPOINTS.tasks));
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);

      const response = (await res.json()) as ApiResponse;
      if (!response.success) {
        throw new Error(response.error?.message || "Operation failed");
      }

      setTasks(response.data.tasks);
    } catch (err) {
      const message = err instanceof Error ? err.message : "An error occurred";
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to refresh tasks",
        message,
      });
    }
  };

  const grouped = groupTasks(tasks);

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Filter by title, notes or priority..."
      navigationTitle="My TaskNotes"
    >
      {error ? (
        <List.EmptyView
          title="Failed to load tasks"
          description={error.message}
          icon={{ source: Icon.ExclamationMark }}
        />
      ) : tasks.length === 0 ? (
        <List.EmptyView
          title="No tasks found"
          description="Create a new task to get started"
          icon={{ source: Icon.Checkmark }}
        />
      ) : (
        <>
          {grouped.overdue.length > 0 && (
            <List.Section title="Overdue" subtitle={`${grouped.overdue.length} reminders`}>
              {grouped.overdue.map((task) => (
                <TaskListItem key={task.id} task={task} onTaskUpdated={handleTaskUpdated} />
              ))}
            </List.Section>
          )}

          {grouped.today.length > 0 && (
            <List.Section title="Today" subtitle={`${grouped.today.length} reminders`}>
              {grouped.today.map((task) => (
                <TaskListItem key={task.id} task={task} onTaskUpdated={handleTaskUpdated} />
              ))}
            </List.Section>
          )}

          {grouped.tomorrow.length > 0 && (
            <List.Section title="Tomorrow" subtitle={`${grouped.tomorrow.length} reminders`}>
              {grouped.tomorrow.map((task) => (
                <TaskListItem key={task.id} task={task} onTaskUpdated={handleTaskUpdated} />
              ))}
            </List.Section>
          )}

          {grouped.remaining.length > 0 && (
            <List.Section title="Remaining" subtitle={`${grouped.remaining.length} reminders`}>
              {grouped.remaining.map((task) => (
                <TaskListItem key={task.id} task={task} onTaskUpdated={handleTaskUpdated} />
              ))}
            </List.Section>
          )}

          {grouped.completed.length > 0 && (
            <List.Section title="Completed" subtitle={`${grouped.completed.length} reminders`}>
              {grouped.completed.map((task) => (
                <TaskListItem key={task.id} task={task} onTaskUpdated={handleTaskUpdated} />
              ))}
            </List.Section>
          )}
        </>
      )}
    </List>
  );
}
