-- RQ2 Benchmark Ontology Schema (8 level tables + indexed relationship edge table)
-- Isolated from production business tables for fair Neo4j vs PostgreSQL latency benchmarking (1k & 10k).

CREATE TABLE IF NOT EXISTS rq2_department (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_job_position (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_target_role (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_level (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    rank INT NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_competency (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_micro_skill (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    tier VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_learning_module (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    duration_minutes INT NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_certificate (
    id VARCHAR(64) PRIMARY KEY,
    dataset VARCHAR(16) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS rq2_benchmark_edge (
    dataset VARCHAR(16) NOT NULL,
    source_id VARCHAR(64) NOT NULL,
    target_id VARCHAR(64) NOT NULL,
    rel_type VARCHAR(48) NOT NULL,
    PRIMARY KEY (dataset, source_id, target_id, rel_type)
);

CREATE INDEX IF NOT EXISTS idx_rq2_edge_dataset_source ON rq2_benchmark_edge (dataset, source_id);
CREATE INDEX IF NOT EXISTS idx_rq2_edge_dataset_target ON rq2_benchmark_edge (dataset, target_id);
CREATE INDEX IF NOT EXISTS idx_rq2_department_dataset ON rq2_department (dataset);
CREATE INDEX IF NOT EXISTS idx_rq2_job_position_dataset ON rq2_job_position (dataset);
CREATE INDEX IF NOT EXISTS idx_rq2_target_role_dataset ON rq2_target_role (dataset);
CREATE INDEX IF NOT EXISTS idx_rq2_level_dataset ON rq2_level (dataset);
CREATE INDEX IF NOT EXISTS idx_rq2_competency_dataset ON rq2_competency (dataset);
CREATE INDEX IF NOT EXISTS idx_rq2_micro_skill_dataset ON rq2_micro_skill (dataset);
CREATE INDEX IF NOT EXISTS idx_rq2_learning_module_dataset ON rq2_learning_module (dataset);
CREATE INDEX IF NOT EXISTS idx_rq2_certificate_dataset ON rq2_certificate (dataset);
