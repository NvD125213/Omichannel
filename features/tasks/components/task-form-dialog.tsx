"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TASK_PRIORITIES, TASK_TYPES } from "@/features/crm/catalog";
import {
  useCreateWorkTask,
  useTaskAssignees,
  useUpdateWorkTask,
} from "@/hooks/work-task/use-work-tasks";
import type {
  TaskPriority,
  TaskType,
  WorkTask,
} from "@/services/work-task/service";

const UNASSIGNED = "__none";

/** Mặc định khớp backend (DEFAULT_REMIND_MINUTES) */
export const DEFAULT_REMIND_MINUTES = 30;
const REMIND_PRESETS = [0, 5, 10, 15, 30, 60, 120, 1440];

/** 0 → "Không nhắc"; 90 → "90 phút"; 120 → "2 giờ"; 1440 → "1 ngày" */
export function remindLabel(minutes: number) {
  if (minutes <= 0) return "Không nhắc";
  if (minutes % 1440 === 0) return `${minutes / 1440} ngày`;
  if (minutes >= 120 && minutes % 60 === 0) return `${minutes / 60} giờ`;
  return `${minutes} phút`;
}

function formatMoment(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** Câu báo trước cho người dùng biết lúc nào sẽ có thông báo, và khi nào sẽ không kịp nhắc */
function remindHint(due: string, remind: number, now: number) {
  if (!due) return "Đặt hạn để được nhắc trước.";
  if (remind <= 0) return "Chỉ báo khi việc quá hạn.";
  const dueAt = new Date(due).getTime();
  if (Number.isNaN(dueAt)) return null;
  const left = Math.round((dueAt - now) / 60_000);
  if (left < 0) return "Hạn đã qua nên sẽ không có thông báo nhắc trước.";
  if (left <= 1)
    return "Hạn quá gần nên không kịp nhắc trước, bạn sẽ nhận thông báo khi việc quá hạn.";
  if (left <= remind)
    return `Chỉ còn ${left} phút tới hạn nên thông báo nhắc sẽ gửi ngay.`;
  return `Thông báo nhắc lúc ${formatMoment(new Date(dueAt - remind * 60_000))}.`;
}

/** ISO → giá trị của ô datetime-local theo giờ máy người dùng */
function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}

export interface TaskPrefill {
  title?: string;
  task_type?: TaskType;
  lead_id?: string;
  customer_id?: string;
  conversation_id?: number;
  note?: string;
  /** Hạn điền sẵn (ISO), ví dụ khi bấm vào một ô trên lịch */
  due_at?: string;
  /** Hiện trong mô tả hộp thoại, ví dụ tên và SĐT của lead */
  context?: string;
}

export function TaskFormDialog({
  task,
  prefill,
  onClose,
}: {
  /** Có thì là sửa việc; không có thì tạo mới */
  task?: WorkTask;
  prefill?: TaskPrefill;
  onClose: () => void;
}) {
  const { data: people = [] } = useTaskAssignees();
  const create = useCreateWorkTask();
  const update = useUpdateWorkTask();
  const [title, setTitle] = useState(task?.title ?? prefill?.title ?? "");
  const [type, setType] = useState<TaskType>(
    task?.task_type ?? prefill?.task_type ?? "callback",
  );
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "normal",
  );
  const [due, setDue] = useState(toLocalInput(task?.due_at ?? prefill?.due_at));
  const [remind, setRemind] = useState(
    task?.remind_before_minutes ?? DEFAULT_REMIND_MINUTES,
  );
  const [now] = useState(() => Date.now());
  const remindOptions = REMIND_PRESETS.includes(remind)
    ? REMIND_PRESETS
    : [...REMIND_PRESETS, remind].sort((a, b) => a - b);
  const [assignee, setAssignee] = useState(task?.assignee?.id ?? UNASSIGNED);
  const [note, setNote] = useState(task?.note ?? prefill?.note ?? "");
  const pending = create.isPending || update.isPending;

  const submit = async () => {
    const body = {
      title: title.trim(),
      task_type: type,
      priority,
      due_at: fromLocalInput(due),
      remind_before_minutes: remind,
      note: note.trim() || null,
      assigned_to: assignee === UNASSIGNED ? null : assignee,
    };
    if (task) {
      await update.mutateAsync({ id: task.id, payload: body });
    } else {
      await create.mutateAsync({
        ...body,
        lead_id: prefill?.lead_id ?? null,
        customer_id: prefill?.customer_id ?? null,
        conversation_id: prefill?.conversation_id ?? null,
      });
    }
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{task ? "Sửa công việc" : "Tạo công việc"}</DialogTitle>
          <DialogDescription>
            {prefill?.context ??
              task?.lead?.name ??
              "Việc cần làm sau với khách: gọi lại, gửi báo giá, hẹn lịch..."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (title.trim()) void submit().catch(() => undefined);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="task-title">Việc cần làm</Label>
            <Input
              id="task-title"
              value={title}
              maxLength={255}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ví dụ: Gọi lại anh Nam về tổng đài ảo"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Loại</Label>
              <Select
                value={type}
                onValueChange={(value) => setType(value as TaskType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TASK_TYPES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Mức độ</Label>
              <Select
                value={priority}
                onValueChange={(value) => setPriority(value as TaskPriority)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TASK_PRIORITIES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-due">Hạn</Label>
              <Input
                id="task-due"
                type="datetime-local"
                value={due}
                onChange={(event) => setDue(event.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="task-remind">Nhắc trước hạn</Label>
              <Select
                value={String(remind)}
                onValueChange={(value) => setRemind(Number(value))}
                disabled={!due}
              >
                <SelectTrigger id="task-remind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {remindOptions.map((minutes) => (
                    <SelectItem key={minutes} value={String(minutes)}>
                      {minutes === 0
                        ? "Không nhắc trước"
                        : `Trước ${remindLabel(minutes)}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-muted-foreground text-xs">
                {remindHint(due, remind, now)}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Người phụ trách</Label>
              <Select value={assignee} onValueChange={setAssignee}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNASSIGNED}>Chưa giao</SelectItem>
                  {people.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-note">Ghi chú</Label>
            <Textarea
              id="task-note"
              rows={3}
              maxLength={4000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Khách cần gì, lưu ý khi gọi"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={!title.trim() || pending}>
              {pending ? "Đang lưu..." : task ? "Lưu" : "Tạo công việc"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
