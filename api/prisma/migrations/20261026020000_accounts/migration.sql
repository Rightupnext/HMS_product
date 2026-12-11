CREATE TABLE accounts (
 id CHAR(36) NOT NULL PRIMARY KEY, email VARCHAR(160) NOT NULL UNIQUE,
 name VARCHAR(120) NOT NULL, role VARCHAR(20) NOT NULL,
 password_hash VARCHAR(200) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE account_sessions (
 id CHAR(36) NOT NULL PRIMARY KEY, token_hash CHAR(64) NOT NULL UNIQUE,
 account_id CHAR(36) NOT NULL, expires_at DATETIME(3) NOT NULL,
 INDEX account_sessions_expires_at_idx(expires_at),
 CONSTRAINT account_sessions_account_fk FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
