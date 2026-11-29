-- Result of the notification email for each lead (1 = sent, 0 = failed; NULL = no mail binding).
ALTER TABLE leads ADD COLUMN mail_ok INTEGER;
ALTER TABLE leads ADD COLUMN mail_error TEXT;
