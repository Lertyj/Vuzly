import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  authMethod: "PLAIN",
});

export const sendVerificationCode = async (to: string, code: string) => {
  await transporter.sendMail({
    from: `"Vuzly" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Подтверждение почты в Vuzly",
    html: `
      <div style="font-family: 'Inter', sans-serif; padding: 40px; background: #1C1C1E; color: #fff; border-radius: 16px; text-align: center; max-width: 500px; margin: 0 auto;">
        <h2 style="margin-bottom: 20px;">Привет!</h2>
        <p style="font-size: 16px; color: #A1A1AA;">Твой код подтверждения для входа:</p>
        <h1 style="color: #C4F04D; font-size: 48px; letter-spacing: 8px; margin: 30px 0;">${code}</h1>
        <p style="font-size: 14px; color: #71717A;">Введи его на сайте, чтобы активировать аккаунт. Код действует 15 минут.</p>
      </div>
    `,
  });
};
