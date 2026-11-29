-- Retire external tool-connector credentials and unused repository proposal records only.
DROP TABLE IF EXISTS user_tool_connectors;
DROP TABLE IF EXISTS user_github_repo_count;
DROP TABLE IF EXISTS imai_repo_proposals;
