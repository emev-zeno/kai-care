
export enum VoiceIdentity {
  GIRL = 'Kore',
  BOY = 'Zephyr'
}

export enum AppState {
  LANDING = 'LANDING',
  VOICE_SELECTION = 'VOICE_SELECTION',
  CHAT_SESSION = 'CHAT_SESSION'
}

export interface TranscriptionEntry {
  role: 'user' | 'agent';
  text: string;
}
