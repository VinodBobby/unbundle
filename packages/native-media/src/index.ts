export interface AudioRecordingOptions {
  sampleRate: number;
  channels: 1 | 2;
  format: "wav" | "aac" | "m4a";
}

export interface AudioRecordingResult {
  uri: string;
  durationMs: number;
  format: string;
}

export interface NativeMediaModule {
  startAudioRecording(options: AudioRecordingOptions): Promise<void>;
  stopAudioRecording(): Promise<AudioRecordingResult>;
  getAudioLevel(): Promise<number>;
}

export const DEFAULT_RECORDING_OPTIONS: AudioRecordingOptions = {
  sampleRate: 44100,
  channels: 1,
  format: "wav",
};

export class MockNativeMediaModule implements NativeMediaModule {
  private _recording = false;
  private _startTime = 0;

  async startAudioRecording(_options: AudioRecordingOptions): Promise<void> {
    this._recording = true;
    this._startTime = Date.now();
  }

  async stopAudioRecording(): Promise<AudioRecordingResult> {
    const duration = Date.now() - this._startTime;
    this._recording = false;
    return {
      uri: `file:///tmp/mock-recording-${Date.now()}.wav`,
      durationMs: duration,
      format: "wav",
    };
  }

  async getAudioLevel(): Promise<number> {
    if (!this._recording) return 0;
    return Math.random() * 0.8 + 0.1;
  }
}
