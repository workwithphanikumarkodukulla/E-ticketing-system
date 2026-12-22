CREATE TABLE project_submissions (
  registration_id uuid PRIMARY KEY REFERENCES registrations(id) ON DELETE CASCADE,
  github_repo_url text,
  github_submitted_at timestamptz,
  deployment_url text,
  deployment_submitted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (github_repo_url IS NULL OR (length(github_repo_url) <= 500 AND github_repo_url ~ '^https://github\.com/[^/]+/[^/]+/?$')),
  CHECK (deployment_url IS NULL OR (length(deployment_url) <= 1000 AND deployment_url ~ '^https?://'))
);
