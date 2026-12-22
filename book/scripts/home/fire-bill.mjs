// @ts-check
/** The three digits of a copy name the payer, recipient and payment.
 * Links carry turns, never text, so another reader can retrace the joke. */
const payers = [
  ['Starlock', 'Starlock turned the paper over. There was room on the back for eight thousand signatures.', '“Which Starlock?” “Both. That’s how they get you.”', 'Play Starlock. How do you sign for a town without signing for yourself?'],
  ['The clerk', 'The clerk put the hammer down. It was the first time a bill had caught up with him before he’d finished reading it.', '“The clerk’s gone into hiding. Have you looked behind the notice?”', 'Play the clerk. Your wages arrive on Friday. What can you put down tonight?'],
  ['The mayor', 'The mayor offered to pay out of pocket. The clerk felt obliged to point out that the pocket was also municipal.', '“The mayor’s paying out of pocket. They’re passing the pocket round.”', 'Play the mayor. The public purse has a hole in it. Who do you ask to mend it?']
];
const recipients = [
  ['the dragon', 'The dragon signed with a hot claw. The signature went through the next six copies.', 'The dragon', 'audacity'],
  ['the baker', 'The baker stamped the bill with the heel of a loaf. It came out backwards on the bread.', 'The baker', 'assignment'],
  ['the luckwright', 'The luckwright signed in pencil, just in case. The pencil promptly won the raffle.', 'The luckwright', 'plot_twist']
];
const payments = [
  ['one pie', 'cut the pie into one slice for every lit window and kept the tin for cold feet.', '“And I heard it’s a pie the size of the town. They’re greasing the city walls.”'],
  ['one wish', 'wished for an extra pair of hands and spent the next hour looking for two more gloves.', '“One wish apiece, I heard. Best get yours in before the fountain freezes.”'],
  ['one Thursday', 'held Thursday up to the light. Somebody had already taken a bite out of the afternoon.', '“They’re taking it out of next week. My aunt’s already gone straight to Friday.”']
];
export const ORIGINAL = '000';
export const MAX_COPIES = 64;

/** @param {string | null} raw */
export function readCopies(raw) {
  if (!raw || raw.length > MAX_COPIES * 4 - 1 || !/^000(?:-[012]{3})*$/.test(raw)) return [ORIGINAL];
  const copies = raw.split('-');
  for (let i = 1; i < copies.length; i++) {
    if ([...copies[i]].filter((n, slot) => n !== copies[i - 1][slot]).length !== 1) return [ORIGINAL];
  }
  return copies;
}

/** @param {string} code @param {number} slot */
export function turnPhrase(code, slot) {
  const next = [...code];
  next[slot] = String((Number(next[slot]) + 1) % 3);
  return next.join('');
}

/** @param {string} code */
export function telling(code) {
  const [payer, reckoning, embellishment, question] = payers[Number(code[0])];
  const [recipient, receipt, who, bias] = recipients[Number(code[1])];
  const [price, action, exaggeration] = payments[Number(code[2])];
  const bill = `${payer} owes ${recipient} ${price}.`;
  return {
    bill, phrases: [payer, recipient, price], bias,
    lines: { reckoning, payment: who + ' ' + action, receipt, hearsay: '“' + bill + '”', embellishment, exaggeration, question }
  };
}
