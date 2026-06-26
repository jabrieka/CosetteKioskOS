export interface VoiceProvider {
  readonly name: string;
  synthesize(input: { text: string; voiceId: string }): Promise<ReadableStream<Uint8Array>>;
}
