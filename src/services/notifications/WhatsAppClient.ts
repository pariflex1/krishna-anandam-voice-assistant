import { projectInfo } from "@/data/project";
import {
  formatDisplayDate,
  formatDisplayTime,
  normalizeMobile,
} from "@/services/visit/VisitFlow";
import type { VisitFlow } from "@/types";

interface WhatsAppConfig {
  token: string;
  phoneNumberId: string;
  recipients: string[];
  templateName: string;
  templateLanguage: string;
}

interface WhatsAppResult {
  recipients: string[];
  failed: string[];
}

function configValue(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function getConfig(): WhatsAppConfig | null {
  const token = configValue("WHATSAPP_ACCESS_TOKEN");
  const phoneNumberId = configValue("WHATSAPP_PHONE_NUMBER_ID");
  const recipients = configValue("WHATSAPP_RECIPIENTS")
    .split(",")
    .map((value) => value.replace(/\D/g, ""))
    .filter(Boolean);
  const templateName = configValue("WHATSAPP_TEMPLATE_NAME");
  const templateLanguage = configValue("WHATSAPP_TEMPLATE_LANGUAGE") || "en_US";

  if (!token || !phoneNumberId || recipients.length === 0 || !templateName) {
    return null;
  }

  return { token, phoneNumberId, recipients, templateName, templateLanguage };
}

function templateParameters(flow: VisitFlow): string[] {
  const { name, mobile, interest, date, time, place } = flow.details;
  return [
    name,
    mobile ? `+91 ${mobile}` : "",
    projectInfo.name,
    `${formatDisplayDate(date)}, ${formatDisplayTime(time)} IST`,
    place,
    interest || "Residential",
  ];
}

export async function sendVisitNotification(
  flow: VisitFlow,
): Promise<WhatsAppResult> {
  const config = getConfig();
  if (!config) {
    throw new Error("WhatsApp Cloud API is not configured.");
  }

  const parameters = templateParameters(flow).map((text) => ({
    type: "text" as const,
    text,
  }));

  const results = await Promise.allSettled(
    config.recipients.map(async (recipient) => {
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${config.phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: recipient,
            type: "template",
            template: {
              name: config.templateName,
              language: { code: config.templateLanguage },
              components: [{ type: "body", parameters }],
            },
          }),
          cache: "no-store",
        },
      );

      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        console.error(
          "[whatsapp] template send failed",
          response.status,
          detail.slice(0, 500),
        );
        throw new Error("WHATSAPP_SEND_FAILED");
      }
    }),
  );

  const failed = config.recipients.filter(
    (_, index) => results[index]?.status === "rejected",
  );

  return { recipients: config.recipients, failed };
}

export async function sendWelcomeMessage(
  name: string,
  mobile: string,
): Promise<WhatsAppResult> {
  const token = configValue("WHATSAPP_ACCESS_TOKEN");
  const phoneNumberId = configValue("WHATSAPP_PHONE_NUMBER_ID");
  const templateName =
    configValue("WHATSAPP_WELCOME_TEMPLATE_NAME") || "krishna_welcome";
  const templateLanguage =
    configValue("WHATSAPP_WELCOME_TEMPLATE_LANGUAGE") || "en_US";
  const normalizedMobile = normalizeMobile(mobile);

  if (!token || !phoneNumberId || !normalizedMobile || !name.trim()) {
    throw new Error("WhatsApp welcome message is not configured.");
  }

  const recipient = `91${normalizedMobile}`;
  const response = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "template",
        template: {
          name: templateName,
          language: { code: templateLanguage },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: name.trim() }],
            },
          ],
        },
      }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      "[whatsapp] welcome template send failed",
      response.status,
      detail.slice(0, 500),
    );
    throw new Error("WHATSAPP_WELCOME_SEND_FAILED");
  }

  return { recipients: [recipient], failed: [] };
}
