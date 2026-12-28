-- Adds buyer/seller lead details, staff attribution, and broker review tracking.
-- Existing inquiries are marked approved so the migration does not re-queue old work.

ALTER TABLE public.buyer
    ADD COLUMN IF NOT EXISTS facebook_name character varying(255);

ALTER TABLE public.client_inquiry
    ADD COLUMN IF NOT EXISTS inquiry_kind character varying(20) NOT NULL DEFAULT 'buyer',
    ADD COLUMN IF NOT EXISTS property_owner_type character varying(20),
    ADD COLUMN IF NOT EXISTS property_owner_name character varying(255),
    ADD COLUMN IF NOT EXISTS seller_property_type character varying(100),
    ADD COLUMN IF NOT EXISTS seller_property_location character varying(255),
    ADD COLUMN IF NOT EXISTS seller_asking_price numeric(14, 2),
    ADD COLUMN IF NOT EXISTS created_by_user_id integer,
    ADD COLUMN IF NOT EXISTS approval_status character varying(20),
    ADD COLUMN IF NOT EXISTS reviewed_by_user_id integer,
    ADD COLUMN IF NOT EXISTS reviewed_at timestamp without time zone,
    ADD COLUMN IF NOT EXISTS rejection_reason text;

UPDATE public.client_inquiry
SET approval_status = 'approved'
WHERE approval_status IS NULL;

ALTER TABLE public.client_inquiry
    ALTER COLUMN approval_status SET DEFAULT 'pending_review',
    ALTER COLUMN approval_status SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'client_inquiry_created_by_user_fk'
    ) THEN
        ALTER TABLE public.client_inquiry
            ADD CONSTRAINT client_inquiry_created_by_user_fk
            FOREIGN KEY (created_by_user_id) REFERENCES public.user_account(user_id)
            ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'client_inquiry_reviewed_by_user_fk'
    ) THEN
        ALTER TABLE public.client_inquiry
            ADD CONSTRAINT client_inquiry_reviewed_by_user_fk
            FOREIGN KEY (reviewed_by_user_id) REFERENCES public.user_account(user_id)
            ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'client_inquiry_kind_check'
    ) THEN
        ALTER TABLE public.client_inquiry
            ADD CONSTRAINT client_inquiry_kind_check
            CHECK (inquiry_kind IN ('buyer', 'seller'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'client_inquiry_approval_status_check'
    ) THEN
        ALTER TABLE public.client_inquiry
            ADD CONSTRAINT client_inquiry_approval_status_check
            CHECK (approval_status IN ('pending_review', 'approved', 'rejected'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'client_inquiry_owner_type_check'
    ) THEN
        ALTER TABLE public.client_inquiry
            ADD CONSTRAINT client_inquiry_owner_type_check
            CHECK (property_owner_type IS NULL OR property_owner_type IN ('developer', 'individual'));
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS client_inquiry_approval_date_idx
    ON public.client_inquiry (approval_status, inquiry_date DESC);

CREATE INDEX IF NOT EXISTS client_inquiry_created_by_idx
    ON public.client_inquiry (created_by_user_id);
