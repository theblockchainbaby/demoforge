import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface VoiceConfig {
  text: string;
  voiceId?: string;
  style?: "calm_operator" | "founder_walkthrough" | "enterprise_narrator";
  outputPath: string;
  /** Speaking speed multiplier (0.5-2.0, default 1.0) */
  speed?: number;
}

export interface VoiceResult {
  audioPath: string;
  durationSec: number;
  /** Whether real TTS was used or it was skipped */
  generated: boolean;
}

// ElevenLabs voice IDs by style preset
const VOICE_PRESETS: Record<string, string> = {
  calm_operator: "21m00Tcm4TlvDq8ikWAM",       // Rachel — smooth, professional
  founder_walkthrough: "EXAVITQu4vr4xnSDxMaL",  // Bella — warm, conversational
  enterprise_narrator: "ErXwobaYiN019PkySvjV",   // Antoni — authoritative, clear
};

/**
 * Generate voiceover audio via ElevenLabs TTS API.
 *
 * If ELEVENLABS_API_KEY is not set, returns a placeholder result with generated=false.
 * If the narration text is empty, also returns a placeholder.
 */
export async function generateVoiceover(
  config: VoiceConfig
): Promise<VoiceResult> {
  // Skip if no text
  if (!config.text || config.text.trim().length === 0) {
    return { audioPath: config.outputPath, durationSec: 0, generated: false };
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    console.warn("  ⚠ ELEVENLABS_API_KEY not set — skipping TTS");
    // Estimate what the duration would be (~150 words/min)
    const wordCount = config.text.split(/\s+/).length;
    const estimatedDuration = (wordCount / 150) * 60;
    return {
      audioPath: config.outputPath,
      durationSec: estimatedDuration,
      generated: false,
    };
  }

  const voiceId =
    config.voiceId || VOICE_PRESETS[config.style || "calm_operator"];

  // Ensure output directory exists
  await mkdir(dirname(config.outputPath), { recursive: true });

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: config.text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.6,
          similarity_boost: 0.75,
          style: 0.0,
          use_speaker_boost: true,
        },
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `ElevenLabs API error ${response.status}: ${errorBody.slice(0, 200)}`
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  await writeFile(config.outputPath, buffer);

  // Estimate duration from file size (~128kbps mp3 = 16KB/sec)
  const estimatedDuration = buffer.byteLength / (128 * 125);

  console.log(
    `  ✓ TTS: ${config.outputPath} (${estimatedDuration.toFixed(1)}s, ${(buffer.byteLength / 1024).toFixed(0)}KB)`
  );

  return {
    audioPath: config.outputPath,
    durationSec: estimatedDuration,
    generated: true,
  };
}

/**
 * Generate voiceover for all scenes in batch.
 * Returns an array of results matching the input order.
 */
export async function generateAllVoiceovers(
  scenes: { narration: string; sceneId: string }[],
  options: {
    outputDir: string;
    style?: VoiceConfig["style"];
    voiceId?: string;
  }
): Promise<VoiceResult[]> {
  const results: VoiceResult[] = [];

  for (const scene of scenes) {
    const outputPath = `${options.outputDir}/${scene.sceneId}.mp3`;
    const result = await generateVoiceover({
      text: scene.narration,
      style: options.style,
      voiceId: options.voiceId,
      outputPath,
    });
    results.push(result);
  }

  return results;
}
