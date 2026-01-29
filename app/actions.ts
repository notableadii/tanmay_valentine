"use server";

export async function sendDiscordMessage(message: string) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  
  if (!webhookUrl) {
    return { success: false, error: "Webhook URL not configured" };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: `💌 **New Valentine Message**\n\n"${message}"`,
      }),
    });

    if (!response.ok) {
      return { success: false, error: "Failed to send message" };
    }

    return { success: true };
  } catch (error) {
    console.error("Discord Error:", error);
    return { success: false, error: "Internal Error" };
  }
}
