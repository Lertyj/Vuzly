// server/src/utils/mailer.ts

const BREVO_API_KEY = process.env.BREVO_API_KEY;
const SENDER_EMAIL = process.env.EMAIL_USER; // Твой email, подтвержденный в Brevo

export const sendVerificationCode = async (to: string, code: string) => {
  console.log(`⏳ Попытка отправить письмо на ${to} через Brevo...`);

  if (!BREVO_API_KEY || !SENDER_EMAIL) {
    console.error("❌ ОШИБКА: BREVO_API_KEY или EMAIL_USER не заданы в .env!");
    throw new Error("Brevo credentials are missing");
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": BREVO_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Vuzly", email: SENDER_EMAIL },
        to: [{ email: to }],
        subject: "Подтверждение почты в Vuzly",
        htmlContent: `
          <div style="font-family: 'Inter', sans-serif; padding: 40px; background: #1C1C1E; color: #fff; border-radius: 16px; text-align: center; max-width: 500px; margin: 0 auto;">
            <h2 style="margin-bottom: 20px;">Привет!</h2>
            <p style="font-size: 16px; color: #A1A1AA;">Твой код подтверждения для входа:</p>
            <h1 style="color: #C4F04D; font-size: 48px; letter-spacing: 8px; margin: 30px 0;">${code}</h1>
            <p style="font-size: 14px; color: #71717A;">Введи его на сайте, чтобы активировать аккаунт.</p>
          </div>
        `,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("❌ ОШИБКА BREVO:", data);
      throw new Error(data.message || "Ошибка отправки через Brevo");
    }

    console.log(
      `✅ ПИСЬМО УСПЕШНО ОТПРАВЛЕНО через Brevo! ID: ${data.messageId}`,
    );
  } catch (error: any) {
    console.error(`❌ ОШИБКА ПРИ ОТПРАВКЕ ПИСЬМА:`, error.message);
    throw error;
  }
};
