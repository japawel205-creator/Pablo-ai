import { NextResponse } from "next/server";
import { getOpenAI } from "@/lib/openai";
import { getSupabaseAnonClient, getSupabaseServiceClient } from "@/lib/supabase-server";

type IncomingAttachment = {
  name: string;
  type: string;
  dataUrl: string;
};

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(req: Request) {
  try {
    const { model = "gpt-4o-mini", messages = [], attachments = [], conversationId, token } = (await req.json()) as {
      model: string;
      messages: IncomingMessage[];
      attachments: IncomingAttachment[];
      conversationId?: string | null;
      token?: string | null;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Brak wiadomości." }, { status: 400 });
    }

    const openai = getOpenAI();
    const contentParts: any[] = [];
    const latest = messages[messages.length - 1];

    for (const file of attachments) {
      if (file.type.startsWith("image/")) {
        contentParts.push({ type: "input_image", image_url: file.dataUrl });
      } else {
        contentParts.push({ type: "input_text", text: `Załącznik: ${file.name} (${file.type}).` });
      }
    }

    const conversationInput: any[] = [
      {
        role: "system",
        content: "Jesteś PabloAI. Odpowiadasz po polsku, jasno i precyzyjnie.",
      },
      ...messages.map((m, idx) => ({
        role: m.role,
        content:
          idx === messages.length - 1 && contentParts.length > 0
            ? [{ type: "input_text", text: m.content }, ...contentParts]
            : [{ type: "input_text", text: m.content }],
      })),
    ];

    const response = await openai.responses.create({
      model,
      input: conversationInput,
    });

    const answer = response.output_text || "Nie udało się wygenerować odpowiedzi.";

    let persistedConversationId: string | null = null;
    if (token) {
      const anon = getSupabaseAnonClient();
      const service = getSupabaseServiceClient();
      const { data: authData } = await anon.auth.getUser(token);
      const user = authData.user;

      if (user) {
        persistedConversationId = conversationId ?? null;

        if (!persistedConversationId) {
          const { data: created } = await service
            .from("conversations")
            .insert({ user_id: user.id, title: latest?.content?.slice(0, 80) || "Nowa rozmowa" })
            .select("id")
            .single();
          persistedConversationId = created?.id || null;
        }

        if (persistedConversationId) {
          await service.from("messages").insert([
            {
              conversation_id: persistedConversationId,
              role: "user",
              content: latest?.content || "",
            },
            {
              conversation_id: persistedConversationId,
              role: "assistant",
              content: answer,
            },
          ]);
        }
      }
    }

    return NextResponse.json({ answer, conversationId: persistedConversationId });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
