module.exports = {
  name: "btn",
  usePrefix: true,
  execute: async ({ api, event, args }) => {
    try {
      // Hardcoded CTA ID - replace with your actual CTA ID
      const cta_id = "YimjASeE.df$ogcAsmZdmlivt3Qw2YYKm4";

      // Join all arguments as the message text
      const messageText = args.join(" ");

      if (!messageText.trim()) {
        return api.sendMessageMqtt(
          "❌ Usage: /btn <Text here>",
          event.threadID,
          event.messageID
        );
      }

      // Send the button message
      api.sendButtons(
        cta_id,
        messageText,
        event.threadID,
        event.messageID
      );

    } catch (error) {
      console.error("Error in btn command:", error);
      api.sendMessageMqtt(
        "❌ An error occurred while sending the button message.",
        event.threadID,
        event.messageID
      );
    }
  }
};
