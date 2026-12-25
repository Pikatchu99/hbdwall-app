export type ReminderKind = 'j7' | 'j3' | 'j0'

/** « de Paul », « d'Irina » */
const de = (name: string) => (/^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(name) ? `d'${name}` : `de ${name}`)

export function buildReminder({ kind, recipientName, isForSomeoneElse, messageCount }: {
  kind: ReminderKind
  recipientName: string
  isForSomeoneElse: boolean
  messageCount: number
}): { title: string; body: string } {
  const name = recipientName.trim().split(/\s+/)[0]

  if (isForSomeoneElse) {
    if (kind === 'j7') return { title: `L'anniversaire ${de(name)}, c'est dans 7 jours`, body: 'Envoie son mur à ses proches pour préparer la surprise.' }
    if (kind === 'j3') return { title: `Le mur ${de(name)} est encore vide`, body: 'Écris le premier mot, les autres suivront.' }
    if (messageCount > 0) return {
      title: `C'est l'anniversaire ${de(name)} !`,
      body: `Envoie-lui son mur : ${messageCount} message${messageCount > 1 ? 's' : ''} à découvrir.`,
    }
    return { title: `C'est l'anniversaire ${de(name)} !`, body: 'Écris-lui un mot, puis partage son mur à ses proches.' }
  }

  if (kind === 'j7') return { title: 'Plus que 7 jours !', body: 'Envoie ton mur à 3 personnes pour lancer la fête.' }
  if (kind === 'j3') return { title: 'Ton mur attend son premier message', body: "Tu l'envoies à qui ?" }
  if (messageCount > 0) return { title: `Joyeux anniversaire ${name} !`, body: "Tes proches t'ont écrit, viens voir." }
  return { title: `Joyeux anniversaire ${name} !`, body: 'Mets ton mur en story pour garder tous tes messages.' }
}
