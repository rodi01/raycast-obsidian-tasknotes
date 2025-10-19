import { ActionPanel, Action, Icon, Color, showToast, Toast, getPreferenceValues, Form, Alert } from "@raycast/api";
import { Task } from "../models/types";
import { getApiUrl, API_ENDPOINTS } from "../utils/api";
import { useState } from "react";
import { confirmAlert } from "@raycast/api";

interface TaskActionsProps {
  task: Task;
  onTaskUpdated: () => void;
}

interface Preferences {
  port: string;
}

export function TaskActions({ task, onTaskUpdated }: TaskActionsProps) {
  const { port } = getPreferenceValues<Preferences>();
  const [isLoading, setIsLoading] = useState(false);

  const updateTask = async (updates: Partial<Task>) => {
    setIsLoading(true);
    try {
      const res = await fetch(getApiUrl(port, API_ENDPOINTS.updateTask(task.id)), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);

      await showToast({ style: Toast.Style.Success, title: "Task updated" });
      onTaskUpdated();
    } catch (error) {
      console.error("Failed to update task:", error);
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to update task",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleStatus = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(getApiUrl(port, API_ENDPOINTS.toggleStatus(task.id)), {
        method: "POST",
      });

      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);

      await showToast({ style: Toast.Style.Success, title: "Task status updated" });
      onTaskUpdated();
    } catch (error) {
      console.error("Failed to toggle task status:", error);
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to toggle task status",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const deleteTask = async () => {
    const options = {
      title: "Delete Task",
      message: "Are you sure you want to delete this task?",
      primaryAction: {
        title: "Delete",
      },
    };

    if (!(await confirmAlert(options))) return;

    setIsLoading(true);
    try {
      const res = await fetch(getApiUrl(port, API_ENDPOINTS.deleteTask(task.id)), {
        method: "DELETE",
      });

      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);

      await showToast({ style: Toast.Style.Success, title: "Task deleted" });
      onTaskUpdated();
    } catch (error) {
      console.error("Failed to delete task:", error);
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to delete task",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const statusActions = () => {
    switch (task.status) {
      case "none":
      case "open":
        return (
          <>
            <Action
              icon={Icon.CircleProgress}
              title="Mark as In Progress"
              onAction={() => updateTask({ status: "in-progress" })}
            />
            <Action icon={Icon.Checkmark} title="Mark as Done" onAction={toggleStatus} />
          </>
        );
      case "in-progress":
        return <Action icon={Icon.Checkmark} title="Mark as Done" onAction={toggleStatus} />;
      case "done":
        return <Action icon={Icon.Circle} title="Mark as Open" onAction={toggleStatus} />;
      default:
        return null;
    }
  };

  return (
    <ActionPanel>
      <ActionPanel.Section>
        {statusActions()}
        <Action.OpenInBrowser
          title="Open in Obsidian"
          url={`obsidian://open?vault=${encodeURIComponent(task.path)}`}
          icon={Icon.TextDocument}
        />
      </ActionPanel.Section>

      <ActionPanel.Section>
        <Action
          icon={Icon.Pencil}
          title="Edit Task"
          shortcut={{ modifiers: ["cmd"], key: "e" }}
          onAction={() => {
            // TODO: Implement edit form
          }}
        />
        <Action.PickDate
          title="Set Due Date"
          icon={Icon.Calendar}
          onChange={(date) => updateTask({ due: date?.toISOString() })}
        />
        <Action
          icon={Icon.Tag}
          title="Set Tags"
          onAction={() => {
            showToast(Toast.Style.Animated, "Opening tag editor...");
            // Will implement form popup in next iteration
          }}
        />
        <Action
          icon={Icon.Person}
          title="Set Context"
          onAction={() => {
            showToast(Toast.Style.Animated, "Opening context editor...");
            // Will implement form popup in next iteration
          }}
        />
        <Action.Push
          icon={Icon.RotateClockwise}
          title="Set Time Estimate"
          target={
            <Form
              actions={
                <ActionPanel>
                  <Action.SubmitForm
                    onSubmit={({ estimate }) =>
                      updateTask({ timeEstimate: parseInt(estimate as string, 10) || undefined })
                    }
                  />
                </ActionPanel>
              }
            >
              <Form.TextField
                id="estimate"
                title="Time Estimate (minutes)"
                defaultValue={task.timeEstimate?.toString() ?? ""}
              />
            </Form>
          }
        />
      </ActionPanel.Section>

      <ActionPanel.Section>
        <Action.CopyToClipboard
          title="Copy Task Title"
          content={task.title}
          shortcut={{ modifiers: ["cmd"], key: "." }}
        />
      </ActionPanel.Section>

      <ActionPanel.Section>
        <Action
          icon={Icon.Trash}
          title="Delete Task"
          style={Action.Style.Destructive}
          shortcut={{ modifiers: ["cmd"], key: "backspace" }}
          onAction={deleteTask}
        />
      </ActionPanel.Section>
    </ActionPanel>
  );
}
