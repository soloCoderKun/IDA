-- 试用申请的通知邮件是否发出（send_email）。发送失败不影响提交，只记下来。
ALTER TABLE applications ADD COLUMN mail_ok INTEGER;
ALTER TABLE applications ADD COLUMN mail_error TEXT;
