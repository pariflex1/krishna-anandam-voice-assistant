import { NextResponse } from "next/server";
import { sendWelcomeMessage } from "@/services/notifications/WhatsAppClient";
import { normalizeMobile } from "@/services/visit/VisitFlow";

interface WelcomeBody {
  name?: unknown;
  mobile?: unknown;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WelcomeBody;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const mobile =
      typeof body.mobile === "string" ? normalizeMobile(body.mobile) : null;

    if (!name || !mobile) {
      return NextResponse.json(
        { error: "Name and a valid 10-digit mobile number are required." },
        { status: 400 },
      );
    }

    await sendWelcomeMessage(name, mobile);
    return NextResponse.json({ status: "sent" });
  } catch (error) {
    console.error("[api/whatsapp/welcome]", error);
    return NextResponse.json(
      { error: "Unable to send the welcome message right now." },
      { status: 500 },
    );
  }
}
