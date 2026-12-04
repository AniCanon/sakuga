import type { SakugaMessages } from '../../internal/words';

/** MakiComposer's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "stop": "Stop",
  "mentionSomeone": "Mention someone or something",
  "replyCost": "Up to {amount} a reply",
  "makiShort": "A reply can use up to {amount}, and you have {balance}.",
  "getFragments": "Get Fragments",
  "askMakiPlaceholder": "Ask Maki…",
  "messageToMaki": "Message to Maki",
  "attach": "Attach",
  "send": "Send",
  "makiContext": "Asking about",
  "makiAttached": "Attached",
  "fileAdding": "Adding…",
  "filePicture": "Picture",
  "fileVideo": "Video"
} satisfies SakugaMessages);
