const nodemailer = require('nodemailer');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { fromName, to, subject, body } = req.body || {};

  if (!to || !subject || !body) {
    return res.status(400).json({ error: 'Faltan campos: to, subject o body' });
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_PASS;

  if (!gmailUser || !gmailPass) {
    return res.status(500).json({ error: 'Variables GMAIL_USER o GMAIL_PASS no configuradas en Vercel' });
  }

  try {
    // Crear transporte fresco por cada llamada
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
      tls: {
        rejectUnauthorized: false
      },
      // Cerrar conexión después de cada envío
      pool: false,
    });

    await transporter.sendMail({
      from: `"${fromName || 'Fiera Versatile Club'}" <${gmailUser}>`,
      to: to,
      subject: subject,
      text: body,
    });

    transporter.close();

    return res.status(200).json({ ok: true });

  } catch (error) {
    console.error('SMTP error:', error.message, error.code);
    let errorMsg = error.message;
    if (error.code === 'EAUTH' || error.message.includes('Invalid login') || error.message.includes('535')) {
      errorMsg = 'Credenciales incorrectas (verifica GMAIL_USER y GMAIL_PASS en Vercel)';
    } else if (error.message.includes('ECONNREFUSED') || error.message.includes('ETIMEDOUT')) {
      errorMsg = 'No se pudo conectar con Gmail SMTP';
    }
    return res.status(500).json({ error: errorMsg });
  }
}