// Prévient par e-mail (service Resend) qu'une demande vient d'arriver.
// Sans RESEND_API_KEY ou NOTIFY_EMAIL, rien n'est envoyé : la demande reste visible dans /gestion.
export async function notifyContact(env, d, siteUrl) {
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
        reply_to: d.email,
        subject: `Nouvelle demande : ${d.service} (${d.name})`.replace(/\s+/g, ' '),
        text: `${d.name} vous a écrit depuis votre portfolio.\n\nE-mail : ${d.email}\nBesoin : ${d.service}\n\n${d.message}\n\n---\nRépondez à cet e-mail pour écrire directement à cette personne.\nToutes les demandes : ${siteUrl}/gestion`
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) console.error('Notification e-mail refusée :', r.status);
    return r.ok;
  } catch (e) {
    console.error('Notification e-mail impossible :', e.name);
    return false;
  }
}
