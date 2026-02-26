export type Role = "user" | "assistant";

export type Attachment = {
  name: string;
  type: string;
  dataUrl: string;
};

export type ChatMessage = {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  attachments?: Attachment[];
};

export type SectionKey = "chat" | "imagine" | "funkcje" | "cennik" | "faq" | "kontakt";
