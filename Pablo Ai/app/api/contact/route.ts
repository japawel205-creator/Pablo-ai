import { NextResponse } from "next/server";
import { Resend } from "resend";

export async function POST(req: Request) {
  try {
    const { name, email, message } = (await req.json()) as { name: string; email: string; message: string };
    if (!name || !email || !message) {
      return NextResponse.json({ error: "Uzupełnij wszystkie pola." }, { status: 400 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Brak RESEND_API_KEY." }, { status: 500 });
    }

    const resend = new Resend(apiKey);
    await resend.emails.send({
      from: "PabloAI <no-reply@pabloai.pl>",
      to: "japawelkontakt@gmail.com",
      subject: `Kontakt PabloAI: ${name}`,
      replyTo: email,
      html: `<h2>Nowa wiadomość kontaktowa</h2><p><b>Nadawca:</b> ${name}</p><p><b>Email:</b> ${email}</p><p>${message.replace(/\n/g, "<br/>")}</p>`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
