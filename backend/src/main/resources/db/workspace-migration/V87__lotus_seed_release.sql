-- Tracks bootstrap of the exact Lotus demo tenant across database and catalog writes.
CREATE TABLE platform.lotus_seed_release (
    organization_id uuid PRIMARY KEY REFERENCES platform.organization(organization_id),
    version integer NOT NULL CHECK (version > 0),
    completed boolean NOT NULL DEFAULT false,
    replaces_legacy boolean NOT NULL DEFAULT false,
    CHECK (organization_id = '5eed0000-0000-4000-8000-000000000001')
);
