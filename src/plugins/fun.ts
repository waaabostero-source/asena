
import { sendText } from "../bot/client.ts";
import { config } from "../config.ts";
import { command } from "../core/command.ts";
import { endTicTacToe, getTicTacToe, renderBoard, startQuiz, startTicTacToe } from "../features/games.ts";
import { ANIME_REACTIONS, MATH_LEVELS } from "../lib/constants.ts";
import { personFor } from "../lib/ctx.ts";
import { gifToMp4 } from "../lib/effects.ts";
import { mentionTag } from "../lib/jid.ts";
import { mathQuestion } from "../lib/quiz.ts";
import { animeImage, fact, getBytes, joke } from "../lib/web.ts";

function random(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// TRES EN RAYA
command({
  name: "tictactoe",
  aliases: ["ttt"],
  description: "Jugar al tres en raya",
  category: "tools",
  usage: "@oponente | end",
  run: async (ctx) => {
    if (ctx.args.toLowerCase() === "end") {
      await ctx.reply(endTicTacToe(ctx.chat) ? "Partida terminada." : "No hay ninguna partida activa.");
      return;
    }
    if (getTicTacToe(ctx.chat)) {
      await ctx.replyFail(`Ya hay una partida activa. Terminá con \`${config.prefix}ttt end\`.`);
      return;
    }
    const opponent = personFor(ctx);
    if (!opponent || opponent === ctx.sender) {
      await ctx.replyFail(`Mencioná a tu oponente: \`${config.prefix}ttt @amigo\``);
      return;
    }
    const game = startTicTacToe(ctx.chat, ctx.sender, opponent);
    await ctx.reply(
      `*Tres en raya*\n❌ ${mentionTag(ctx.sender)} vs ⭕ ${mentionTag(opponent)}\n\n${renderBoard(game)}\n\n${mentionTag(ctx.sender)} empieza: mandá un número del 1 al 9.`,
      { mentions: [ctx.sender, opponent] },
    );
  },
});

// PREGUNTAS DE MATEMÁTICA
command({
  name: "math",
  aliases: ["quiz"],
  description: "Pregunta matemática",
  category: "tools",
  usage: `[${Object.keys(MATH_LEVELS).join(" | ")}]`,
  run: async (ctx) => {
    const level = MATH_LEVELS[ctx.args.toLowerCase()] ? ctx.args.toLowerCase() : "easy";
    const { question, answer, seconds } = mathQuestion(level);
    startQuiz(ctx.chat, question, answer, seconds, () => void sendText(ctx.chat, `⏰ ¡Se acabó el tiempo! *${question} = ${answer}*`).catch(() => {}));
    await ctx.reply(`🧮 *${question} = ?*\n_Tienen ${seconds} segundos. Nivel: ${level}_`);
  },
});

// REACCIONES ANIME
for (const kind of ANIME_REACTIONS) {
  command({
    name: kind,
    description: `Enviar GIF de ${kind}`,
    category: "tools",
    usage: "[@usuario | responder mensaje]",
    run: async (ctx) => {
      const target = ctx.target();
      const gif = await ctx.withTyping(async () => gifToMp4((await getBytes(await animeImage(kind))).bytes));
      const caption = target ? `${mentionTag(ctx.sender)} ${kind} a ${mentionTag(target)}` : `${mentionTag(ctx.sender)} ${kind}`;
      await ctx.send({ type: "video", media: gif, mimetype: "video/mp4", gifPlayback: true, caption }, { mentions: [ctx.sender, ...(target ? [target] : [])] });
    },
  });
}

// IMÁGENES ANIME
command({
  name: "neko",
  aliases: ["waifu", "husbando", "kitsune"],
  description: "Imagen anime aleatoria",
  category: "tools",
  run: async (ctx) => {
    const image = await getBytes(await animeImage(ctx.command === "neko" ? "neko" : ctx.command));
    await ctx.send({ type: "image", media: image.bytes, mimetype: image.type || "image/png" });
  },
});

// CHISTE
command({
  name: "joke",
  aliases: ["chiste"],
  description: "Contar un chiste",
  category: "tools",
  run: async (ctx) => {
    await ctx.reply(await joke());
  },
});

// DATO CURIOSO
command({
  name: "fact",
  aliases: ["dato"],
  description: "Dato curioso aleatorio",
  category: "tools",
  run: async (ctx) => {
    await ctx.reply(`💡 ${await fact()}`);
  },
});

// PORCENTAJES
const percentageCommands = [
  { name: "gay", label: "nivel arcoíris", emoji: "🌈" },
  { name: "paja", label: "nivel de vagancia", emoji: "🛌" },
  { name: "simp", label: "nivel de simp", emoji: "🥺" },
  { name: "noob", label: "nivel de noob", emoji: "🎮" },
  { name: "pro", label: "nivel de pro", emoji: "🔥" },
  { name: "iq", label: "coeficiente intelectual", emoji: "🧠" },
];

for (const item of percentageCommands) {
  command({
    name: item.name,
    description: `Medidor de ${item.label}`,
    category: "tools",
    usage: "[@usuario]",
    run: async (ctx) => {
      const target = ctx.target() || ctx.sender;
      await ctx.reply(
        `${item.emoji} ${mentionTag(target)} tiene ${random(0, 100)}% de ${item.label} 😂`,
        { mentions: [target] },
      );
    },
  });
}

// SHIP / COMPATIBILIDAD
command({
  name: "ship",
  description: "Calcular compatibilidad entre dos personas",
  category: "tools",
  usage: "@usuario1 @usuario2",
  run: async (ctx) => {
    const users = ctx.message.mentions || [];
    if (users.length < 2) {
      await ctx.reply("💘 Etiquetá a dos personas para calcular su compatibilidad.");
      return;
    }
    const percentage = random(0, 100);
    await ctx.reply(
      `💘 ${mentionTag(users[0]!)} + ${mentionTag(users[1]!)}\n❤️ Compatibilidad: *${percentage}%*`,
      { mentions: [users[0]!, users[1]!] },
    );
  },
});

// ROAST
command({
  name: "roast",
  description: "Descanso amistoso",
  category: "tools",
  usage: "[@usuario]",
  run: async (ctx) => {
    const target = ctx.target() || ctx.sender;
    const jokes = [
      "sos tan lento que el WiFi te espera 😂",
      "jugás tan mal que hasta el bot te quiere sacar 🤣",
      "tenés menos puntería que una papa 🎯",
      "tu celular tiene más reflejos que vos 📱",
      "cuando jugás solo, hasta perdés contra el tutorial 💀",
      "tenés menos nivel que un bot de práctica 😂",
    ];
    await ctx.reply(
      `🔥 ${mentionTag(target)} ${jokes[random(0, jokes.length - 1)]}`,
      { mentions: [target] },
    );
  },
});

// MONEDA
command({
  name: "coinflip",
  aliases: ["moneda"],
  description: "Lanzar una moneda",
  category: "tools",
  run: async (ctx) => {
    await ctx.reply(`🪙 Salió: *${Math.random() < 0.5 ? "CARA" : "CRUZ"}*`);
  },
});

// DADO
command({
  name: "dado",
  aliases: ["dice"],
  description: "Tirar un dado",
  category: "tools",
  run: async (ctx) => {
    await ctx.reply(`🎲 Salió el número *${random(1, 6)}*`);
  },
});

// BOLA MÁGICA
command({
  name: "8ball",
  aliases: ["pregunta"],
  description: "Responder una pregunta al azar",
  category: "tools",
  usage: "<pregunta>",
  run: async (ctx) => {
    const answers = [
      "Sí, definitivamente. ✅",
      "No cuentes con eso. ❌",
      "Puede ser... 🤔",
      "Todo apunta a que sí. 👀",
      "Ni en pedo. 💀",
      "Preguntá más tarde. ⏳",
      "Es muy probable. 🔥",
      "Las señales dicen que no. 🚫",
    ];
    await ctx.reply(`🎱 ${answers[random(0, answers.length - 1)]}`);
  },
});
