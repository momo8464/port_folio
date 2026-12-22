// Envoie un e-mail au propriétaire du site (NOTIFY_EMAIL) avec le service Resend.
// Sans RESEND_API_KEY ou NOTIFY_EMAIL, rien n'est envoyé. Renvoie true si l'e-mail est parti.
export async function sendEmail(env, { subject, text, replyTo }) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json',
        'User-Agent': 'portfolio-contact/1.0' // obligatoire chez Resend
      },
      body: JSON.stringify({
        from: 'Portfolio <onboarding@resend.dev>',
        to: env.NOTIFY_EMAIL,
        subject: subject.replace(/\s+/g, ' '),
        text,
        ...(replyTo ? { reply_to: replyTo } : {})
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) console.error('E-mail refusé :', r.status);
    return r.ok;
  } catch (e) {
    console.error('E-mail impossible :', e.name);
    return false;
  }
}

// Prévient qu'une demande vient d'arriver (elle reste de toute façon visible dans /gestion)
export const notifyContact = (env, d, siteUrl) => sendEmail(env, {
  replyTo: d.email,
  subject: `Nouvelle demande : ${d.service} (${d.name})`,
  text: `${d.name} vous a écrit depuis votre portfolio.\n\nE-mail : ${d.email}\nBesoin : ${d.service}\n\n${d.message}\n\n---\nRépondez à cet e-mail pour écrire directement à cette personne.\nToutes les demandes : ${siteUrl}/gestion`
});
