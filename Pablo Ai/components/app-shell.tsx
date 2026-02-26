"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  CircleDollarSign,
  HelpCircle,
  ImageIcon,
  LogIn,
  Mail,
  Menu,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import Image from "next/image";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import type { Attachment, ChatMessage, SectionKey } from "@/lib/types";

declare global {
  interface Window {
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

type Conversation = {
  id: string;
  title: string;
  created_at: string;
};

const menuItems: { key: SectionKey; label: string; icon: React.ReactNode }[] = [
  { key: "imagine", label: "Imagine", icon: <ImageIcon size={18} /> },
  { key: "funkcje", label: "Funkcje", icon: <Sparkles size={18} /> },
  { key: "cennik", label: "Cennik", icon: <CircleDollarSign size={18} /> },
  { key: "faq", label: "FAQ", icon: <HelpCircle size={18} /> },
  { key: "kontakt", label: "Kontakt", icon: <Mail size={18} /> },
];

const models = ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1"];

function uid() {
  return Math.random().toString(36).slice(2);
}

function MessageView({ message }: { message: ChatMessage }) {
  return (
    <div className={`msg ${message.role}`}>
      <div className="msg-bubble">
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
          {message.content}
        </ReactMarkdown>
      </div>
      {!!message.attachments?.length && (
        <div className="attachment-row">
          {message.attachments.map((a) => (
            <span key={`${message.id}-${a.name}`} className="attachment-chip">
              {a.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function AuthSection({
  user,
  session,
  onAuth,
  onSignOut,
}: {
  user: User | null;
  session: Session | null;
  onAuth: () => void;
  onSignOut: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : "Zalogowano.");
    if (!error) onAuth();
  }

  async function signUp() {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    setMessage(error ? error.message : "Wysłano mail potwierdzający.");
  }

  async function oauth(provider: "google" | "facebook" | "apple" | "azure") {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) setMessage(error.message);
  }

  if (user && session) {
    return (
      <div className="auth-card">
        <div className="auth-user">{user.email}</div>
        <button className="btn subtle" onClick={onSignOut}>
          Wyloguj
        </button>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <div className="auth-title">
        <LogIn size={14} /> Logowanie
      </div>
      <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" />
      <input className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Hasło" type="password" />
      <div className="auth-actions">
        <button className="btn" onClick={signIn}>
          Zaloguj
        </button>
        <button className="btn subtle" onClick={signUp}>
          Zarejestruj
        </button>
      </div>
      <div className="oauth-grid">
        <button className="btn subtle" onClick={() => oauth("google")}>
          Google
        </button>
        <button className="btn subtle" onClick={() => oauth("facebook")}>
          Facebook
        </button>
        <button className="btn subtle" onClick={() => oauth("apple")}>
          Apple
        </button>
        <button className="btn subtle" onClick={() => oauth("azure")}>
          Microsoft
        </button>
      </div>
      {message && <div className="status">{message}</div>}
    </div>
  );
}

export function AppShell() {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [showSplash, setShowSplash] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [section, setSection] = useState<SectionKey>("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState(models[0]);
  const [thinking, setThinking] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [imaginePrompt, setImaginePrompt] = useState("");
  const [imagineResult, setImagineResult] = useState("");
  const [contactStatus, setContactStatus] = useState("");
  const [contactData, setContactData] = useState({ name: "", email: "", message: "" });
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [priceStatus, setPriceStatus] = useState("");

  const splashVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("pablo-sidebar-collapsed");
    if (raw) setCollapsed(raw === "1");

    const timer = setTimeout(() => setShowSplash(false), 7000);
    const handleEnded = () => setShowSplash(false);
    const currentVideo = splashVideoRef.current;
    currentVideo?.addEventListener("ended", handleEnded);

    return () => {
      clearTimeout(timer);
      currentVideo?.removeEventListener("ended", handleEnded);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("pablo-sidebar-collapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;
    if (thinking) {
      interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [thinking]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (user) {
      void loadConversations(user.id);
    } else {
      setConversations([]);
      setConversationId(null);
    }
  }, [user]);

  useEffect(() => {
    if (!cameraOpen) {
      stopCamera();
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((stream) => {
        mediaStreamRef.current = stream;
        if (cameraRef.current) cameraRef.current.srcObject = stream;
      })
      .catch(() => setCameraOpen(false));
  }, [cameraOpen]);

  async function loadConversations(userId: string) {
    const { data } = await supabase
      .from("conversations")
      .select("id,title,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    setConversations((data as Conversation[]) ?? []);
  }

  async function loadMessages(convId: string) {
    const { data } = await supabase
      .from("messages")
      .select("id,role,content,created_at")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });

    const loaded = (data ?? []).map((m: any) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: new Date(m.created_at).getTime(),
    })) as ChatMessage[];

    setMessages(loaded);
    setConversationId(convId);
    setSection("chat");
  }

  function stopCamera() {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  }

  function formatTimer(v: number) {
    const mm = String(Math.floor(v / 60)).padStart(2, "0");
    const ss = String(v % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function newConversation() {
    setMessages([]);
    setConversationId(null);
    setSection("chat");
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const transformed = await Promise.all(
      files.map(
        (file) =>
          new Promise<Attachment>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, type: file.type || "application/octet-stream", dataUrl: String(reader.result) });
            reader.onerror = reject;
            reader.readAsDataURL(file);
          }),
      ),
    );

    if (user) {
      await Promise.all(
        files.map(async (file) => {
          const path = `${user.id}/${Date.now()}-${file.name}`;
          await supabase.storage.from("uploads").upload(path, file, { upsert: false });
        }),
      );
    }

    setAttachments((prev) => [...prev, ...transformed]);
    setUploadOpen(false);
    e.target.value = "";
  }

  function capturePhoto() {
    const video = cameraRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setAttachments((prev) => [...prev, { name: `camera-${Date.now()}.jpg`, type: "image/jpeg", dataUrl }]);
    setCameraOpen(false);
  }

  function toggleSpeech() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;

    if (recording) {
      setRecording(false);
      return;
    }

    const rec = new Recognition();
    rec.lang = "pl-PL";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev: any) => {
      const text = ev.results?.[0]?.[0]?.transcript;
      if (text) setInput((prev) => (prev ? `${prev} ${text}` : text));
    };
    rec.onend = () => setRecording(false);
    rec.start();
    setRecording(true);
  }

  async function sendChat(e?: FormEvent) {
    e?.preventDefault();
    const content = input.trim();
    if (!content && attachments.length === 0) return;

    const userMessage: ChatMessage = {
      id: uid(),
      role: "user",
      content: content || "Przesłano załącznik do analizy.",
      createdAt: Date.now(),
      attachments,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setAttachments([]);
    setThinking(true);
    setSeconds(0);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          attachments: userMessage.attachments,
          conversationId,
          token: session?.access_token ?? null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Błąd odpowiedzi modelu.");

      const assistantMessage: ChatMessage = {
        id: uid(),
        role: "assistant",
        content: data.answer,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      if (data.conversationId) setConversationId(data.conversationId);
      if (user) await loadConversations(user.id);
    } catch (error) {
      const fail: ChatMessage = {
        id: uid(),
        role: "assistant",
        content: `Wystąpił błąd: ${(error as Error).message}`,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, fail]);
    } finally {
      setThinking(false);
    }
  }

  async function handleImagine() {
    if (!imaginePrompt.trim()) return;
    setImagineResult("");
    const res = await fetch("/api/image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: imaginePrompt }),
    });
    const data = await res.json();
    if (!res.ok) {
      setImagineResult(data.error || "Nie udało się wygenerować obrazu.");
      return;
    }
    setImagineResult(data.url);
  }

  async function submitContact(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contactData),
    });
    const data = await res.json();
    setContactStatus(res.ok ? "Wiadomość została wysłana." : data.error || "Błąd wysyłki.");
  }

  async function checkout(plan: "pro" | "business") {
    setPriceStatus("");
    const res = await fetch("/api/stripe-checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPriceStatus(data.error || "Błąd płatności.");
      return;
    }
    window.location.href = data.url;
  }

  async function signOut() {
    await supabase.auth.signOut();
    newConversation();
  }

  return (
    <>
      <video className="app-bg-video" src="/tlo.mp4" autoPlay loop muted playsInline />
      <div className="app-bg-overlay" />

      <AnimatePresence>
        {showSplash && (
          <motion.div className="splash" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.9 } }}>
            <video ref={splashVideoRef} src="/splash.mp4" autoPlay muted playsInline className="splash-video" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="app-shell">
        <motion.aside animate={{ width: collapsed ? 78 : 280 }} className="sidebar">
          <button className="icon-btn" onClick={() => setCollapsed((v) => !v)}>
            <Menu size={20} />
          </button>

          <div className="logo-wrap">
            <Image src="/Pablo ai.png" alt="PabloAI" width={collapsed ? 42 : 170} height={collapsed ? 42 : 56} className="logo" priority />
          </div>

          <button className="new-chat" onClick={newConversation}>
            <Plus size={18} /> {!collapsed && "Nowa rozmowa"}
          </button>

          <div className="menu-block">
            {menuItems.map((item) => (
              <button key={item.key} className={`menu-item ${section === item.key ? "active" : ""}`} onClick={() => setSection(item.key)}>
                {item.icon}
                {!collapsed && item.label}
              </button>
            ))}
          </div>

          <div className="history">
            {!collapsed &&
              user &&
              conversations.map((c) => (
                <button key={c.id} className="history-item" onClick={() => loadMessages(c.id)}>
                  {c.title || "Rozmowa"}
                </button>
              ))}
          </div>

          <div className="sidebar-bottom">
            <AuthSection user={user} session={session} onAuth={() => {}} onSignOut={signOut} />
          </div>
        </motion.aside>

        <main className="main-content">
          {section === "chat" && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h1>PabloAI</h1>
                  <p>Polski inteligentny asystent AI w trybie premium.</p>
                </div>
                <select className="input model" value={model} onChange={(e) => setModel(e.target.value)}>
                  {models.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="messages">
                {messages.length === 0 && <div className="empty">Napisz pierwszą wiadomość lub dodaj plik/zdjęcie do analizy Vision.</div>}
                {messages.map((m) => (
                  <MessageView key={m.id} message={m} />
                ))}
                {thinking && <div className="thinking">PabloAI myśli... {formatTimer(seconds)}</div>}
              </div>

              <form className="composer" onSubmit={sendChat}>
                <textarea
                  className="textarea"
                  placeholder="Napisz wiadomość po polsku..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={3}
                />
                <div className="composer-row">
                  <div className="left-tools">
                    <button type="button" className="icon-btn" onClick={toggleSpeech}>
                      {recording ? <MicOff size={18} /> : <Mic size={18} />}
                    </button>
                    <button type="button" className="icon-btn" onClick={() => setUploadOpen((v) => !v)}>
                      <Paperclip size={18} />
                    </button>
                    {uploadOpen && (
                      <div className="upload-menu">
                        <label className="upload-item">
                          Wybierz plik
                          <input type="file" multiple onChange={handleUpload} hidden />
                        </label>
                        <button type="button" className="upload-item" onClick={() => setCameraOpen(true)}>
                          Zrób zdjęcie na żywo
                        </button>
                      </div>
                    )}
                  </div>

                  <button className="send-btn" type="submit">
                    <Send size={18} /> Wyślij
                  </button>
                </div>
                {!!attachments.length && (
                  <div className="attachment-row">
                    {attachments.map((a) => (
                      <span key={a.name + a.dataUrl.slice(-10)} className="attachment-chip">
                        {a.name}
                      </span>
                    ))}
                  </div>
                )}
              </form>
            </section>
          )}

          {section === "imagine" && (
            <section className="panel section-panel">
              <h2>
                <ImageIcon size={20} /> Imagine
              </h2>
              <p>Generowanie obrazów przez DALL·E 3.</p>
              <textarea
                className="textarea"
                rows={4}
                value={imaginePrompt}
                onChange={(e) => setImaginePrompt(e.target.value)}
                placeholder="Opisz obraz premium, kosmiczny, hiperrealistyczny..."
              />
              <button className="btn glow" onClick={handleImagine}>
                Generuj obraz
              </button>
              {imagineResult && imagineResult.startsWith("http") && (
                <div className="image-result">
                  <img src={imagineResult} alt="Wygenerowany obraz" />
                </div>
              )}
              {imagineResult && !imagineResult.startsWith("http") && <div className="status">{imagineResult}</div>}
            </section>
          )}

          {section === "funkcje" && (
            <section className="panel section-panel">
              <h2>
                <Sparkles size={20} /> Funkcje
              </h2>
              <div className="grid cards-3">
                {[
                  "Ultra szybki chat PL",
                  "Vision: analiza zdjęć",
                  "Obsługa dokumentów",
                  "Asystent biznesowy",
                  "Tryb kreatywny",
                  "Zaawansowana matematyka LaTeX",
                ].map((f) => (
                  <motion.div key={f} className="card" whileHover={{ y: -6, boxShadow: "0 18px 46px rgba(34,211,238,0.22)" }}>
                    <Star size={18} />
                    <h3>{f}</h3>
                    <p>Płynne działanie i najwyższa jakość odpowiedzi w estetyce premium.</p>
                  </motion.div>
                ))}
              </div>
            </section>
          )}

          {section === "cennik" && (
            <section className="panel section-panel">
              <h2>
                <CircleDollarSign size={20} /> Cennik
              </h2>
              <div className="grid cards-4">
                <div className="price-card">
                  <h3>Free</h3>
                  <p>1000 msg/dzień</p>
                  <button className="btn subtle">Aktualny</button>
                </div>
                <div className="price-card">
                  <h3>Pro</h3>
                  <p>30 zł / mies.</p>
                  <button className="btn glow" onClick={() => checkout("pro")}>
                    Kup Pro
                  </button>
                </div>
                <div className="price-card">
                  <h3>Business</h3>
                  <p>100 zł / mies.</p>
                  <button className="btn glow" onClick={() => checkout("business")}>
                    Kup Business
                  </button>
                </div>
                <div className="price-card">
                  <h3>Enterprise</h3>
                  <p>Kontakt indywidualny</p>
                  <button className="btn subtle" onClick={() => setSection("kontakt")}>
                    Skontaktuj się
                  </button>
                </div>
              </div>
              {priceStatus && <div className="status">{priceStatus}</div>}
            </section>
          )}

          {section === "faq" && (
            <section className="panel section-panel">
              <h2>
                <HelpCircle size={20} /> FAQ
              </h2>
              <div className="faq-list">
                {[
                  ["Czy mogę korzystać bez logowania?", "Tak, domyślnie działa tryb gościa z tymczasową historią."],
                  ["Czy wspieracie język polski?", "Tak, PabloAI jest zoptymalizowany pod język polski."],
                  ["Czy mogę analizować obrazy i pliki?", "Tak, Vision analizuje obrazy i załączone dokumenty."],
                  ["Czy odpowiedzi są streamowane?", "Nie. W tej wersji odpowiedź pojawia się jednorazowo po zakończeniu generacji."],
                  ["Jak działa logowanie społecznościowe?", "Przez Supabase OAuth: Google, Facebook, Apple, Microsoft."],
                  ["Czy rozmowy są prywatne?", "Tak. Po zalogowaniu widzisz wyłącznie swoje rozmowy powiązane z user_id."],
                  ["Czy mogę zmienić model AI?", "Tak, w górnym prawym rogu sekcji czatu."],
                  ["Jak skontaktować się z zespołem?", "Przez formularz kontaktowy w sekcji Kontakt."],
                ].map(([q, a]) => (
                  <div key={q} className="faq-item">
                    <h3>{q}</h3>
                    <p>{a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {section === "kontakt" && (
            <section className="panel section-panel">
              <h2>
                <Mail size={20} /> Kontakt
              </h2>
              <form className="contact-form" onSubmit={submitContact}>
                <input
                  className="input"
                  value={contactData.name}
                  onChange={(e) => setContactData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Imię i nazwisko"
                  required
                />
                <input
                  className="input"
                  value={contactData.email}
                  onChange={(e) => setContactData((p) => ({ ...p, email: e.target.value }))}
                  placeholder="Email"
                  type="email"
                  required
                />
                <textarea
                  className="textarea"
                  value={contactData.message}
                  onChange={(e) => setContactData((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Wiadomość"
                  rows={6}
                  required
                />
                <button className="btn glow" type="submit">
                  Wyślij wiadomość
                </button>
              </form>
              {contactStatus && <div className="status">{contactStatus}</div>}
            </section>
          )}
        </main>
      </div>

      <AnimatePresence>
        {cameraOpen && (
          <motion.div className="camera-modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="camera-card" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
              <button className="icon-btn close" onClick={() => setCameraOpen(false)}>
                <X size={16} />
              </button>
              <video ref={cameraRef} autoPlay playsInline className="camera-preview" />
              <button className="btn glow" onClick={capturePhoto}>
                <Camera size={16} /> Zrób zdjęcie
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .splash {
          position: fixed;
          inset: 0;
          z-index: 70;
          background: #000;
        }
        .splash-video {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .app-shell {
          display: flex;
          min-height: 100vh;
        }
        .sidebar {
          border-right: 1px solid var(--stroke);
          background: linear-gradient(180deg, rgba(10, 14, 26, 0.92), rgba(8, 11, 22, 0.78));
          backdrop-filter: blur(14px);
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          position: sticky;
          top: 0;
          max-height: 100vh;
        }
        .icon-btn {
          border: 1px solid var(--stroke);
          background: rgba(255, 255, 255, 0.03);
          color: var(--text);
          border-radius: 12px;
          height: 38px;
          width: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .logo-wrap {
          display: grid;
          place-items: center;
          min-height: 62px;
        }
        .logo {
          object-fit: contain;
          width: auto;
          height: auto;
          max-width: 100%;
        }
        .new-chat {
          border: 1px solid rgba(34, 211, 238, 0.6);
          background: linear-gradient(120deg, rgba(34, 211, 238, 0.22), rgba(34, 211, 238, 0.06));
          color: var(--text);
          border-radius: 14px;
          padding: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          cursor: pointer;
          box-shadow: 0 0 30px rgba(34, 211, 238, 0.22);
        }
        .menu-block {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .menu-item {
          border: 1px solid transparent;
          background: transparent;
          color: var(--text);
          border-radius: 12px;
          height: 42px;
          padding: 0 12px;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
        }
        .menu-item.active,
        .menu-item:hover {
          border-color: rgba(34, 211, 238, 0.48);
          background: rgba(34, 211, 238, 0.08);
        }
        .history {
          flex: 1;
          overflow: auto;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .history-item {
          border: 1px solid var(--stroke);
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
          color: var(--text);
          text-align: left;
          padding: 8px;
          cursor: pointer;
        }
        .sidebar-bottom {
          margin-top: auto;
        }
        .auth-card {
          border: 1px solid var(--stroke);
          border-radius: 14px;
          padding: 10px;
          background: rgba(255, 255, 255, 0.02);
          display: grid;
          gap: 8px;
        }
        .auth-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: var(--muted);
        }
        .auth-user {
          font-size: 12px;
          color: var(--text);
          word-break: break-all;
        }
        .auth-actions,
        .oauth-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
        }
        .main-content {
          flex: 1;
          padding: 22px;
          display: grid;
        }
        .panel {
          width: min(1160px, 100%);
          justify-self: center;
          border: 1px solid var(--stroke);
          border-radius: 22px;
          background: var(--panel);
          backdrop-filter: blur(10px);
          padding: 22px;
          box-shadow: 0 28px 70px rgba(0, 0, 0, 0.36);
        }
        .panel-head {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          align-items: center;
          margin-bottom: 12px;
        }
        h1 {
          margin: 0;
          font-size: 34px;
          letter-spacing: 0.02em;
        }
        h2 {
          margin-top: 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        p {
          color: var(--muted);
        }
        .model {
          width: 190px;
        }
        .messages {
          min-height: 44vh;
          max-height: 60vh;
          overflow: auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 8px 0;
        }
        .msg {
          display: grid;
          gap: 6px;
        }
        .msg.user {
          justify-items: end;
        }
        .msg-bubble {
          border: 1px solid var(--stroke);
          background: rgba(255, 255, 255, 0.03);
          border-radius: 14px;
          padding: 12px;
          max-width: min(90%, 900px);
        }
        .msg.user .msg-bubble {
          background: rgba(34, 211, 238, 0.12);
          border-color: rgba(34, 211, 238, 0.5);
        }
        .thinking {
          color: #9fefff;
          font-size: 14px;
        }
        .composer {
          border-top: 1px solid var(--stroke);
          padding-top: 12px;
          position: relative;
        }
        .composer-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 8px;
        }
        .left-tools {
          display: flex;
          gap: 6px;
          position: relative;
        }
        .upload-menu {
          position: absolute;
          top: 44px;
          left: 0;
          width: 200px;
          border: 1px solid var(--stroke);
          background: var(--panel-strong);
          border-radius: 12px;
          overflow: hidden;
          z-index: 12;
        }
        .upload-item {
          width: 100%;
          text-align: left;
          padding: 10px 12px;
          border: none;
          background: transparent;
          color: var(--text);
          cursor: pointer;
          display: block;
        }
        .upload-item:hover {
          background: rgba(34, 211, 238, 0.1);
        }
        .input,
        .textarea {
          width: 100%;
          border: 1px solid var(--stroke);
          background: rgba(255, 255, 255, 0.03);
          color: var(--text);
          border-radius: 12px;
          padding: 10px 12px;
        }
        .textarea {
          resize: vertical;
          min-height: 98px;
        }
        .btn {
          border: 1px solid var(--stroke);
          background: rgba(255, 255, 255, 0.05);
          color: var(--text);
          border-radius: 12px;
          padding: 10px 14px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .btn:hover {
          border-color: rgba(34, 211, 238, 0.45);
        }
        .btn.subtle {
          background: rgba(255, 255, 255, 0.02);
        }
        .btn.glow,
        .send-btn {
          border: 1px solid rgba(34, 211, 238, 0.68);
          background: linear-gradient(120deg, rgba(34, 211, 238, 0.25), rgba(34, 211, 238, 0.08));
          box-shadow: 0 0 22px rgba(34, 211, 238, 0.28);
          color: #dcfbff;
        }
        .send-btn {
          border-radius: 12px;
          padding: 10px 14px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .attachment-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .attachment-chip {
          border: 1px solid rgba(34, 211, 238, 0.44);
          background: rgba(34, 211, 238, 0.14);
          border-radius: 999px;
          padding: 4px 10px;
          font-size: 12px;
        }
        .empty {
          color: var(--muted);
        }
        .section-panel {
          display: grid;
          gap: 12px;
        }
        .grid {
          display: grid;
          gap: 12px;
        }
        .cards-3 {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .cards-4 {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
        .card,
        .price-card,
        .faq-item {
          border: 1px solid var(--stroke);
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.03);
          padding: 14px;
        }
        .price-card {
          transition: 180ms ease;
        }
        .price-card:hover {
          border-color: rgba(34, 211, 238, 0.75);
          box-shadow: 0 18px 42px rgba(34, 211, 238, 0.22);
        }
        .faq-list {
          display: grid;
          gap: 10px;
        }
        .contact-form {
          display: grid;
          gap: 10px;
        }
        .status {
          color: #9fefff;
          font-size: 13px;
        }
        .image-result :global(img) {
          width: 100%;
          height: auto;
          border-radius: 14px;
          border: 1px solid var(--stroke);
        }
        .camera-modal {
          position: fixed;
          inset: 0;
          background: rgba(3, 5, 12, 0.72);
          display: grid;
          place-items: center;
          z-index: 60;
        }
        .camera-card {
          position: relative;
          width: min(820px, calc(100vw - 24px));
          border: 1px solid var(--stroke);
          border-radius: 18px;
          background: #060911;
          padding: 12px;
          display: grid;
          gap: 10px;
        }
        .camera-preview {
          width: 100%;
          border-radius: 12px;
          max-height: 70vh;
          object-fit: cover;
        }
        .close {
          position: absolute;
          top: 10px;
          right: 10px;
        }

        @media (max-width: 1080px) {
          .cards-3 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .cards-4 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 800px) {
          .app-shell {
            display: block;
          }
          .sidebar {
            width: 100% !important;
            max-height: none;
            position: static;
          }
          .main-content {
            padding: 12px;
          }
          .panel {
            padding: 14px;
          }
          .panel-head {
            flex-direction: column;
            align-items: stretch;
          }
          .cards-3,
          .cards-4 {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}
