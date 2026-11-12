"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/track";
import { chatbotKgCoreService } from "@/services/chatbot-kg-core/v1/service";

export function GapToFaqDialog({
  graphId,
  gap,
  onClose,
}: {
  graphId: string;
  gap: { question_key: string; sample_question: string };
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [question, setQuestion] = useState(gap.sample_question);
  const [answer, setAnswer] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      await chatbotKgCoreService.createFaq(graphId, {
        question: question.trim(),
        answer: answer.trim(),
      });
      await chatbotKgCoreService.resolveKnowledgeGap(graphId, gap.question_key);
    },
    onSuccess: () => {
      track("gap_to_faq");
      toast.success("Đã thêm FAQ, bot sẽ dùng câu trả lời này");
      void queryClient.invalidateQueries({ queryKey: ["chatbot-kg-core"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "ai"] });
      onClose();
    },
    onError: () => toast.error("Chưa thêm được FAQ. Bạn thử lại nhé."),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thêm FAQ từ câu hỏi của khách</DialogTitle>
          <DialogDescription>
            Bot sẽ trả lời câu này bằng nội dung bạn nhập.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="gap-question">Câu hỏi</Label>
            <Input
              id="gap-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gap-answer">Câu trả lời</Label>
            <Textarea
              id="gap-answer"
              rows={5}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="button"
            disabled={!question.trim() || !answer.trim() || save.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Đang lưu..." : "Thêm FAQ"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
