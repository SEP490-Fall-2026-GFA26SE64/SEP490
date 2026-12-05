-- FR-01.03: in-app checkout. Keeps the bank-transfer instructions returned when the payOS link is created so the
-- application can render its own QR and transfer details. All columns are absent together (legacy and bypass orders).

ALTER TABLE platform.payment_order
    ADD COLUMN qr_code text,
    ADD COLUMN bank_bin text,
    ADD COLUMN account_number text,
    ADD COLUMN account_name text,
    ADD COLUMN transfer_description text,
    ADD CONSTRAINT payment_order_transfer_instructions_complete CHECK (
        (qr_code IS NULL AND bank_bin IS NULL AND account_number IS NULL AND account_name IS NULL
            AND transfer_description IS NULL)
        OR (qr_code IS NOT NULL AND bank_bin IS NOT NULL AND account_number IS NOT NULL AND account_name IS NOT NULL
            AND transfer_description IS NOT NULL)),
    ADD CONSTRAINT payment_order_transfer_instructions_shape CHECK (
        (qr_code IS NULL OR length(qr_code) BETWEEN 1 AND 1024)
        AND (bank_bin IS NULL OR bank_bin ~ '^[0-9]{6}$')
        AND (account_number IS NULL OR length(account_number) BETWEEN 1 AND 64)
        AND (account_name IS NULL OR length(account_name) BETWEEN 1 AND 255)
        AND (transfer_description IS NULL OR length(transfer_description) BETWEEN 1 AND 255));
