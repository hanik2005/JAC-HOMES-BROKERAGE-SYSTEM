-- Sales agents can request to co-list an approved seller lead.
-- The lead's currently assigned agent controls each request.

CREATE TABLE IF NOT EXISTS public.listing_collaboration (
    collaboration_id serial PRIMARY KEY,
    client_inquiry_id integer NOT NULL
        REFERENCES public.client_inquiry(client_inquiry_id) ON DELETE CASCADE,
    agent_id integer NOT NULL
        REFERENCES public.agent(agent_id) ON DELETE CASCADE,
    status character varying(20) NOT NULL DEFAULT 'pending',
    requested_at timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
    decided_at timestamp without time zone,
    decided_by_user_id integer
        REFERENCES public.user_account(user_id) ON DELETE SET NULL,
    CONSTRAINT listing_collaboration_status_check
        CHECK (status IN ('pending', 'approved', 'rejected')),
    CONSTRAINT listing_collaboration_inquiry_agent_unique
        UNIQUE (client_inquiry_id, agent_id)
);

CREATE INDEX IF NOT EXISTS listing_collaboration_agent_status_idx
    ON public.listing_collaboration (agent_id, status);

CREATE INDEX IF NOT EXISTS listing_collaboration_inquiry_status_idx
    ON public.listing_collaboration (client_inquiry_id, status);
