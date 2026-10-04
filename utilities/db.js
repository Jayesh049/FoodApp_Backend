const mongoose = require("mongoose");
const logger = require("./logger");

let lastError = null;
let connecting = null;

function sanitizeDbLink(raw) {
  let value = String(raw || "").trim();
  // Render/UI paste mistakes: "mongodb+srv://..." or 'mongodb+srv://...'
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  // Accidental whitespace / newlines from multi-line Render env paste
  value = value.replace(/\s+/g, "");
  return value;
}

function getDbStatus() {
  return {
    readyState: mongoose.connection.readyState,
    connected: mongoose.connection.readyState === 1,
    lastError,
  };
}

async function resetConnection() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  } catch (_err) {
    /* ignore — next connect will report the real failure */
  }
}

async function connectDb(dbLink) {
  if (mongoose.connection.readyState === 1) {
    lastError = null;
    return mongoose.connection;
  }
  if (connecting) return connecting;

  const uri = sanitizeDbLink(dbLink);
  if (!uri) {
    lastError = "DB_LINK is empty";
    throw new Error(lastError);
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
    lastError = "DB_LINK must start with mongodb:// or mongodb+srv://";
    throw new Error(lastError);
  }

  connecting = (async () => {
    // After a failed attempt mongoose can sit in a bad state; clear it before retry.
    if (mongoose.connection.readyState === 2 || mongoose.connection.readyState === 3) {
      await mongoose.connection.asPromise().catch(() => {});
    }
    if (mongoose.connection.readyState !== 0 && mongoose.connection.readyState !== 1) {
      await resetConnection();
    }

    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 20000,
        family: 4,
      });
      lastError = null;
      logger.info("mongodb connected");
      return conn;
    } catch (err) {
      lastError = err.message || String(err);
      logger.error({ err: lastError }, "mongodb connection failed");
      await resetConnection();
      throw err;
    } finally {
      connecting = null;
    }
  })();

  return connecting;
}

mongoose.connection.on("error", (err) => {
  lastError = err.message || String(err);
});

mongoose.connection.on("disconnected", () => {
  if (mongoose.connection.readyState !== 1 && !lastError) {
    lastError = "mongodb disconnected";
  }
});

module.exports = {
  connectDb,
  getDbStatus,
  sanitizeDbLink,
};
