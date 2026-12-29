-- SQLite schema for confession-web (Rev 2)

CREATE TABLE IF NOT EXISTS confession_cards (
    id TEXT PRIMARY KEY,
    recipient_name TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    headline TEXT NOT NULL,
    main_message TEXT NOT NULL,
    theme_key TEXT NOT NULL DEFAULT 'pastel-pink-sky',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS confession_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id TEXT NOT NULL,
    answer TEXT NOT NULL CHECK (answer IN ('yes', 'maybe')),
    reply_note TEXT NOT NULL DEFAULT '' CHECK (length(reply_note) <= 280),
    responded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (card_id) REFERENCES confession_cards(id) ON DELETE CASCADE
);
