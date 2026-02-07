require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

const VERIFY_ID = "verify_button_nexo";

// Slash Command: /setup-verify (nur Admins)
const commands = [
  new SlashCommandBuilder()
    .setName("setup-verify")
    .setDescription("Sendet die Verify-Nachricht mit Button")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .toJSON(),
];

client.once("ready", async () => {
  try {
    console.log(`✅ Bot online als ${client.user.tag}`);

    // Slash-Command im Server registrieren
    const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );

    console.log("✅ Slash-Befehl registriert (/setup-verify)");
  } catch (err) {
    console.error("❌ Fehler beim Registrieren der Slash-Befehle:", err);
  }
});

client.on("interactionCreate", async (interaction) => {
  try {
    // /setup-verify
    if (interaction.isChatInputCommand() && interaction.commandName === "setup-verify") {
      const embed = new EmbedBuilder()
        .setTitle("Du musst dich verifizieren")
        .setDescription(
          "⬇️ Klicke auf den Button unten, um dich zu verifizieren.\n\n🛡️ Bitte beachte, das du ohne Verifizierung keinen Zugriff auf **Nexo CL** hast."
        )
        .setColor(0x2b2d31);

      // Logo optional
      if (process.env.LOGO_URL && process.env.LOGO_URL.trim() !== "") {
        embed.setThumbnail(process.env.LOGO_URL.trim());
      }

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(VERIFY_ID)
          .setLabel("Verify now")
          .setStyle(ButtonStyle.Success)
      );

      // Postet im Kanal, wo du den Slash-Befehl ausführst
      await interaction.channel.send({ embeds: [embed], components: [row] });

      return interaction.reply({
        content: "✅ Verify-Nachricht wurde gesendet.",
        ephemeral: true,
      });
    }

    // Button Klick
    if (interaction.isButton() && interaction.customId === VERIFY_ID) {
      const roleId = process.env.MEMBER_ROLE_ID;
      const role = interaction.guild.roles.cache.get(roleId);

      if (!role) {
        return interaction.reply({
          content: "❌ Member-Rolle nicht gefunden. Prüfe MEMBER_ROLE_ID in .env",
          ephemeral: true,
        });
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);

      // schon verifiziert?
      if (member.roles.cache.has(roleId)) {
        return interaction.reply({
          content: "✅ Du bist bereits verifiziert!",
          ephemeral: true,
        });
      }

      await member.roles.add(roleId);

      return interaction.reply({
        content: "✅ Erfolgreich verifiziert! Du hast jetzt die Rolle **Member**.",
        ephemeral: true,
      });
    }
  } catch (err) {
    console.error("❌ Interaction Fehler:", err);
    if (interaction.isRepliable()) {
      interaction.reply({ content: "❌ Es ist ein Fehler passiert.", ephemeral: true }).catch(() => {});
    }
  }
});

// Login
client
  .login(process.env.TOKEN)
  .then(() => console.log("✅ Login erfolgreich"))
  .catch((err) => console.error("❌ Login FEHLER:", err));
