ALTER TABLE ticket_attachments
    ADD COLUMN IF NOT EXISTS attachment_kind VARCHAR(30) NOT NULL DEFAULT 'report';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ticket_attachments_kind_check'
    ) THEN
        ALTER TABLE ticket_attachments
            ADD CONSTRAINT ticket_attachments_kind_check
            CHECK (attachment_kind IN ('report', 'resolution_proof'));
    END IF;
END $$;

ALTER TABLE ticket_attachments
    ADD COLUMN IF NOT EXISTS file_data BYTEA NULL;
