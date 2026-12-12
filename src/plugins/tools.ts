import { mkdir, readFile, rm, stat } from "node:fs/promises";
import { EdgeTTS } from "@andresaya/edge-tts";
import path from "node:path";
import sharp from "sharp";
import { config } from "../config.ts";
import { command } from "../core/command.ts";
import { escapeXml, wrapText } from "../lib/format.ts";
import { userPart } from "../lib/jid.ts";
import { assertAudioSize, convertToMp3, detectMime, runFfmpeg, tempPath, withTempFiles } from "../lib/media.ts";
import { svgToWebp } from "../lib/sticker.ts";
import { styleText, textStickerSvg } from "../lib/text.ts";
import { FANCY_STYLES } from "../lib/constants.ts";


command({
  name: "tts",
  description: "Text to speech with natural neural voice",
  category: "media",
  usage: "[lang:] <text>",
  flag: "media",
  run: async (ctx) => {
    let text = (ctx.args || ctx.message.quoted?.text || "").trim();
    let lang = "es";

    const withLang = text.match(/^([a-z]{2}(?:-[a-z]{2})?)\s*[:|]\s*([\s\S]+)$/i);

    if (withLang) {
      lang = withLang[1]!.toLowerCase();
      text = withLang[2]!;
    }

    if (!text) {
      await ctx.replyFail(`Uso: \`${config.prefix}tts hola amigos\``);
      return;
    }

    const tts = new EdgeTTS();
    let voice = "es-AR-TomasNeural";

    if (lang !== "es" && lang !== "es-ar") {
      const voices = await tts.getVoicesByLanguage(lang);
      const maleVoice = voices.find((v) => v.Gender === "Male");

      if (!maleVoice) {
        await ctx.replyFail("No encontré una voz masculina para ese idioma.");
        return;
      }

      voice = maleVoice.ShortName;
    }

    const result = await tts.generate(
      text.slice(0, 2000),
      voice,
      {
        rate: "-5%",
        pitch: "-5Hz",
      }
    );

    await ctx.send({
      type: "audio",
      media: new Uint8Array(result.audio),
      mimetype: "audio/mpeg",
      ptt: false,
    });
  },
});
