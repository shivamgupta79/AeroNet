const twilio = require("twilio")

let client = null

function getClient() {
  if (!client) {
    if (!process.env.TWILIO_SID || !process.env.TWILIO_TOKEN) {
      throw new Error("Twilio credentials not set in environment variables")
    }
    client = new twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN)
  }
  return client
}

async function sendAlert(msg, toNumber) {
  try {
    const to = toNumber || process.env.ALERT_PHONE
    if (!to) throw new Error("No recipient phone number provided")
    await getClient().messages.create({
      from: "whatsapp:+14155238886",
      to: `whatsapp:${to}`,
      body: `🌫 AeroNet Alert\n${msg}`,
    })
    console.log(`WhatsApp alert sent to ${to}`)
  } catch (err) {
    console.error("WhatsApp send failed:", err.message)
  }
}

module.exports = sendAlert
